import { getStoredApiBaseUrl } from '../config';
import { isApiEnvelope, unwrapEnvelope } from './adapters';

export class ApiError extends Error {
  status: number;
  code?: string;
  isNetworkError: boolean;
  fieldErrors?: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    code?: string,
    isNetworkError = false,
    fieldErrors?: Record<string, string[]>
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.isNetworkError = isNetworkError;
    this.fieldErrors = fieldErrors;
  }
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipAuth?: boolean;
  signal?: AbortSignal;
}

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;
let inMemoryCsrfToken: string | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

export function setCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token ? token.trim() : null;
}

function getCsrfToken(): string | null {
  if (inMemoryCsrfToken) return inMemoryCsrfToken;
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/(?:^|;\s*)(?:csrf_token|XSRF-TOKEN)=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

function isMutatingMethod(method?: string): boolean {
  const m = (method || 'GET').toUpperCase();
  return m === 'POST' || m === 'PUT' || m === 'PATCH' || m === 'DELETE';
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const baseUrl = getStoredApiBaseUrl();
  const url = baseUrl ? `${baseUrl}${path}` : path;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (options.body !== undefined && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (isMutatingMethod(options.method)) {
    const csrf = getCsrfToken();
    if (csrf && !headers['X-CSRF-Token']) {
      headers['X-CSRF-Token'] = csrf;
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      credentials: options.credentials ?? 'include',
      headers,
      body:
        options.body === undefined
          ? undefined
          : options.body instanceof FormData
            ? options.body
            : JSON.stringify(options.body),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new ApiError(
      'Unable to reach the TicketDesk API. Check your network connection or API base URL.',
      0,
      'NETWORK_ERROR',
      true
    );
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    let code: string | undefined;
    let fieldErrors: Record<string, string[]> | undefined;
    try {
      const text = await response.text();
      if (text) {
        const data = JSON.parse(text) as {
          message?: string;
          detail?: string;
          code?: string;
          errors?: Record<string, string[]>;
        };
        message = data.message || data.detail || message;
        code = data.code;
        fieldErrors = data.errors;
        if (fieldErrors) {
          const firstFieldMsg = Object.values(fieldErrors).flat()[0];
          if (firstFieldMsg) message = firstFieldMsg;
        }
      }
    } catch {
      // response body was not valid JSON
    }
    if (response.status === 401 && !options.skipAuth && unauthorizedHandler) {
      inMemoryCsrfToken = null;
      unauthorizedHandler();
    }
    throw new ApiError(message, response.status, code, false, fieldErrors);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const rawText = await response.text();
  if (!rawText) {
    return undefined as T;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new ApiError(
      'The server returned an invalid JSON response.',
      response.status,
      'INVALID_JSON'
    );
  }

  if (isApiEnvelope(parsed) && !parsed.success) {
    throw new ApiError(
      parsed.message || 'Request failed.',
      response.status,
      undefined,
      false,
      parsed.errors
    );
  }

  return unwrapEnvelope<T>(parsed);
}

/**
 * Direct browser-to-S3 presigned upload helper.
 * The backend API never receives the raw file bytes.
 */
export async function uploadFileToPresignedUrl(
  uploadUrl: string,
  file: File,
  contentType: string,
  onProgress?: (percent: number) => void
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', contentType || 'application/octet-stream');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new ApiError(`Direct upload failed (${xhr.status})`, xhr.status));
      }
    };

    xhr.onerror = () => {
      reject(new ApiError('Network error during direct upload', 0, 'UPLOAD_NETWORK_ERROR', true));
    };

    xhr.send(file);
  });
}
