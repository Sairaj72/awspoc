import type { DataMode } from './types';

const STORAGE_KEYS = {
  MODE: 'ticketdesk_mode',
  API_BASE: 'ticketdesk_api_base_url',
  SESSION_USER: 'ticketdesk_session_user',
  TICKETS: 'ticketdesk_demo_tickets_v1',
  USERS: 'ticketdesk_demo_users_v1',
  NOTIFICATIONS: 'ticketdesk_demo_notifications_v1',
  SETTINGS: 'ticketdesk_settings_v1',
} as const;

export const APP_CONFIG = {
  appName: 'TicketDesk',
  storageKeys: STORAGE_KEYS,
  defaultApiBaseUrl:
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || '',
  defaultMode: 'demo' as DataMode,
  maxAttachmentBytes: 10 * 1024 * 1024, // 10 MB
  allowedAttachmentTypes: [
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'application/pdf',
    'text/plain',
    'text/csv',
  ],
};

export function getStoredApiBaseUrl(): string {
  try {
    return localStorage.getItem(STORAGE_KEYS.API_BASE) || APP_CONFIG.defaultApiBaseUrl;
  } catch {
    return APP_CONFIG.defaultApiBaseUrl;
  }
}

export function setStoredApiBaseUrl(url: string): void {
  try {
    localStorage.setItem(STORAGE_KEYS.API_BASE, url.trim().replace(/\/+$/, ''));
  } catch {
    // ignore storage quota errors
  }
}

export function getStoredDataMode(): DataMode {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.MODE);
    return val === 'api' ? 'api' : 'demo';
  } catch {
    return APP_CONFIG.defaultMode;
  }
}

export function setStoredDataMode(mode: DataMode): void {
  try {
    localStorage.setItem(STORAGE_KEYS.MODE, mode);
  } catch {
    // ignore storage quota errors
  }
}
