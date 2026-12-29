export type UserRole = 'ADMIN' | 'SUPPORT_AGENT' | 'REQUESTER';

export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type TicketCategory =
  | 'Hardware'
  | 'Software'
  | 'Network'
  | 'Access Management'
  | 'Email'
  | 'Security'
  | 'Infrastructure'
  | 'Other';

export const TICKET_CATEGORIES: TicketCategory[] = [
  'Hardware',
  'Software',
  'Network',
  'Access Management',
  'Email',
  'Security',
  'Infrastructure',
  'Other',
];

export const TICKET_PRIORITIES: TicketPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export const TICKET_STATUSES: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  department: string;
  jobTitle: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface Attachment {
  id: string;
  ticketId: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadedBy: string;
  uploadedAt: string;
  storageKey: string;
  thumbnailUrl?: string;
  downloadUrl?: string;
  uploadMode: 'demo' | 'presigned_s3';
}

export interface CommentReply {
  id: string;
  commentId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  body: string;
  createdAt: string;
}

export interface Comment {
  id: string;
  ticketId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  body: string;
  createdAt: string;
  replies: CommentReply[];
}

export interface TimelineEvent {
  id: string;
  type: 'CREATED' | 'STATUS_CHANGED' | 'ASSIGNED' | 'COMMENTED' | 'UPDATED' | 'ATTACHMENT_ADDED';
  actorName: string;
  summary: string;
  detail?: string;
  timestamp: string;
}

export interface Ticket {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  requesterId: string;
  requesterName: string;
  assignedToId: string | null;
  assignedToName: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  attachments: Attachment[];
  comments: Comment[];
  timeline: TimelineEvent[];
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'INFO' | 'STATUS' | 'COMMENT' | 'ASSIGNMENT' | 'ALERT';
  read: boolean;
  ticketId?: string;
  createdAt: string;
}

export interface NotificationPrefs {
  emailOnAssignment: boolean;
  emailOnStatusChange: boolean;
  emailOnComment: boolean;
  criticalAlerts: boolean;
  weeklyDigest: boolean;
}

export interface UserSettings {
  theme: 'light' | 'dark';
  compactTables: boolean;
  defaultPageSize: number;
  notifications: NotificationPrefs;
}

export type DataMode = 'demo' | 'api';

export interface TicketFilters {
  search: string;
  status: TicketStatus | 'ALL';
  priority: TicketPriority | 'ALL';
  category: TicketCategory | 'ALL';
  assignedToId: string | 'ALL';
  requesterId: string | 'ALL';
  createdDate: 'ALL' | '7D' | '30D' | '90D';
}

export type TicketSortField = 'createdAt' | 'updatedAt' | 'priority' | 'status' | 'ticketNumber';

export interface TicketSort {
  field: TicketSortField;
  direction: 'asc' | 'desc';
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  description?: string;
}

export interface DashboardSummary {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
  critical: number;
  highPriority: number;
}
