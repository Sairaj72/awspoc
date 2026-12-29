import type {
  Attachment,
  Comment,
  CommentReply,
  DashboardSummary,
  Ticket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  TimelineEvent,
  User,
  UserRole,
} from '../types';

export interface ApiEnvelope<T = unknown> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string[]>;
}

const API_TO_UI_CATEGORY: Record<string, TicketCategory> = {
  HARDWARE: 'Hardware',
  SOFTWARE: 'Software',
  NETWORK: 'Network',
  ACCESS_MANAGEMENT: 'Access Management',
  EMAIL: 'Email',
  SECURITY: 'Security',
  INFRASTRUCTURE: 'Infrastructure',
  OTHER: 'Other',
};

const UI_TO_API_CATEGORY: Record<TicketCategory, string> = {
  Hardware: 'HARDWARE',
  Software: 'SOFTWARE',
  Network: 'NETWORK',
  'Access Management': 'ACCESS_MANAGEMENT',
  Email: 'EMAIL',
  Security: 'SECURITY',
  Infrastructure: 'INFRASTRUCTURE',
  Other: 'OTHER',
};

export function toApiCategory(category: TicketCategory): string {
  return UI_TO_API_CATEGORY[category] || 'OTHER';
}

export function fromApiCategory(raw: unknown): TicketCategory {
  if (typeof raw !== 'string') return 'Other';
  const normalized = raw.trim().toUpperCase().replace(/\s+/g, '_');
  return API_TO_UI_CATEGORY[normalized] || 'Other';
}

/**
 * Validates that a remote URL uses an allowed http(s) scheme so API-supplied
 * links cannot inject javascript: or vbscript: payloads.
 */
export function sanitizeRemoteUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function isApiEnvelope(value: unknown): value is ApiEnvelope<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'success' in value &&
    typeof (value as ApiEnvelope).success === 'boolean' &&
    'data' in value
  );
}

export function unwrapEnvelope<T>(raw: unknown): T {
  if (isApiEnvelope(raw)) {
    return raw.data as T;
  }
  return raw as T;
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asRole(value: unknown): UserRole {
  if (value === 'ADMIN' || value === 'SUPPORT_AGENT' || value === 'REQUESTER') {
    return value;
  }
  return 'REQUESTER';
}

function asPriority(value: unknown): TicketPriority {
  if (value === 'LOW' || value === 'MEDIUM' || value === 'HIGH' || value === 'CRITICAL') {
    return value;
  }
  return 'MEDIUM';
}

function asStatus(value: unknown): TicketStatus {
  if (value === 'OPEN' || value === 'IN_PROGRESS' || value === 'RESOLVED' || value === 'CLOSED') {
    return value;
  }
  return 'OPEN';
}

export function mapApiUser(raw: Record<string, unknown>): User {
  const now = new Date().toISOString();
  return {
    id: asString(raw.id),
    fullName: asString(raw.full_name ?? raw.fullName, 'Unknown User'),
    email: asString(raw.email),
    role: asRole(raw.role),
    department: asString(raw.department, 'General'),
    jobTitle: asString(raw.job_title ?? raw.jobTitle, 'Team Member'),
    avatarUrl: sanitizeRemoteUrl(raw.avatar_url ?? raw.avatarUrl),
    createdAt: asString(raw.created_at ?? raw.createdAt, now),
  };
}

export function mapApiAttachment(raw: Record<string, unknown>): Attachment {
  const now = new Date().toISOString();
  return {
    id: asString(raw.id),
    ticketId: asString(raw.ticket_id ?? raw.ticketId),
    fileName: asString(raw.original_filename ?? raw.fileName, 'attachment'),
    fileType: asString(raw.content_type ?? raw.fileType, 'application/octet-stream'),
    fileSize: typeof raw.file_size === 'number' ? raw.file_size : Number(raw.fileSize ?? 0),
    uploadedBy: asString(raw.uploaded_by_name ?? raw.uploadedBy ?? raw.uploaded_by, 'Unknown'),
    uploadedAt: asString(raw.created_at ?? raw.uploadedAt, now),
    storageKey: asString(raw.object_key ?? raw.storageKey),
    thumbnailUrl: sanitizeRemoteUrl(raw.thumbnail_url ?? raw.thumbnailUrl),
    downloadUrl: sanitizeRemoteUrl(raw.download_url ?? raw.downloadUrl),
    uploadMode: 'presigned_s3',
  };
}

export function mapApiReply(raw: Record<string, unknown>): CommentReply {
  return {
    id: asString(raw.id),
    commentId: asString(raw.parent_comment_id ?? raw.commentId),
    authorId: asString(raw.user_id ?? raw.authorId),
    authorName: asString(raw.author_name ?? raw.authorName, 'Unknown'),
    authorRole: asRole(raw.author_role ?? raw.authorRole),
    body: asString(raw.content ?? raw.body),
    createdAt: asString(raw.created_at ?? raw.createdAt, new Date().toISOString()),
  };
}

export function mapApiComment(raw: Record<string, unknown>): Comment {
  const rawReplies = Array.isArray(raw.replies) ? raw.replies : [];
  return {
    id: asString(raw.id),
    ticketId: asString(raw.ticket_id ?? raw.ticketId),
    authorId: asString(raw.user_id ?? raw.authorId),
    authorName: asString(raw.author_name ?? raw.authorName, 'Unknown'),
    authorRole: asRole(raw.author_role ?? raw.authorRole),
    body: asString(raw.content ?? raw.body),
    createdAt: asString(raw.created_at ?? raw.createdAt, new Date().toISOString()),
    replies: rawReplies.map((r) => mapApiReply(r as Record<string, unknown>)),
  };
}

export function mapApiHistoryToTimeline(rawHistory: unknown): TimelineEvent[] {
  if (!Array.isArray(rawHistory)) return [];
  return rawHistory.map((item) => {
    const h = item as Record<string, unknown>;
    const prev = h.previous_status ?? h.previousStatus;
    const next = asString(h.new_status ?? h.newStatus, 'OPEN');
    const isCreated = !prev;
    return {
      id: asString(h.id),
      type: isCreated ? 'CREATED' : 'STATUS_CHANGED',
      actorName: asString(h.changed_by_name ?? h.actorName, 'System'),
      summary: isCreated
        ? `Ticket created with status ${next.replace('_', ' ')}`
        : `Status moved from ${String(prev).replace('_', ' ')} to ${next.replace('_', ' ')}`,
      timestamp: asString(h.created_at ?? h.timestamp, new Date().toISOString()),
    };
  });
}

export function mapApiTicket(raw: Record<string, unknown>): Ticket {
  const now = new Date().toISOString();
  const rawAttachments = Array.isArray(raw.attachments) ? raw.attachments : [];
  const rawComments = Array.isArray(raw.comments) ? raw.comments : [];
  const rawTimeline = raw.status_history ?? raw.timeline;

  const assignedId = raw.assigned_to ?? raw.assignedToId;
  const assignedName = raw.assigned_to_name ?? raw.assignedToName;
  const resolvedAt = raw.resolved_at ?? raw.resolvedAt;

  return {
    id: asString(raw.id),
    ticketNumber: asString(raw.ticket_number ?? raw.ticketNumber, 'TKT-0000'),
    title: asString(raw.title),
    description: asString(raw.description),
    category: fromApiCategory(raw.category),
    priority: asPriority(raw.priority),
    status: asStatus(raw.status),
    requesterId: asString(raw.created_by ?? raw.requesterId),
    requesterName: asString(raw.created_by_name ?? raw.requesterName, 'Unknown'),
    assignedToId: typeof assignedId === 'string' && assignedId ? assignedId : null,
    assignedToName: typeof assignedName === 'string' && assignedName ? assignedName : null,
    createdAt: asString(raw.created_at ?? raw.createdAt, now),
    updatedAt: asString(raw.updated_at ?? raw.updatedAt, now),
    resolvedAt: typeof resolvedAt === 'string' && resolvedAt ? resolvedAt : null,
    attachments: rawAttachments.map((a) => mapApiAttachment(a as Record<string, unknown>)),
    comments: rawComments.map((c) => mapApiComment(c as Record<string, unknown>)),
    timeline: mapApiHistoryToTimeline(rawTimeline),
  };
}

export function mapApiDashboardSummary(raw: Record<string, unknown>): DashboardSummary {
  const n = (key: string, alt?: string) => {
    const val = raw[key] ?? (alt ? raw[alt] : undefined);
    return typeof val === 'number' ? val : Number(val ?? 0);
  };
  return {
    total: n('total'),
    open: n('open'),
    inProgress: n('in_progress', 'inProgress'),
    resolved: n('resolved'),
    closed: n('closed'),
    critical: n('critical'),
    highPriority: n('high_priority', 'highPriority'),
  };
}
