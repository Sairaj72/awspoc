import type { Ticket, TicketStatus, User, UserRole } from '../types';

export const STATUS_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  OPEN: ['IN_PROGRESS'],
  IN_PROGRESS: ['RESOLVED'],
  RESOLVED: ['CLOSED'],
  CLOSED: [],
};

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Admin',
  SUPPORT_AGENT: 'Support Agent',
  REQUESTER: 'Requester',
};

export const STATUS_LABELS: Record<TicketStatus, string> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

export function getAllowedStatusTransitions(
  currentStatus: TicketStatus,
  role: UserRole
): TicketStatus[] {
  if (role === 'REQUESTER') {
    // Requesters can confirm closure on a resolved ticket
    return currentStatus === 'RESOLVED' ? ['CLOSED'] : [];
  }
  return STATUS_TRANSITIONS[currentStatus] || [];
}

export function canTransitionStatus(
  from: TicketStatus,
  to: TicketStatus,
  role: UserRole
): boolean {
  return getAllowedStatusTransitions(from, role).includes(to);
}

export function canViewAllTickets(role: UserRole): boolean {
  return role === 'ADMIN';
}

export function canViewAssignedTickets(role: UserRole): boolean {
  return role === 'ADMIN' || role === 'SUPPORT_AGENT';
}

export function canAssignTickets(role: UserRole): boolean {
  return role === 'ADMIN';
}

export function canDeleteTicket(user: User | null, _ticket?: Ticket): boolean {
  if (!user) return false;
  return user.role === 'ADMIN';
}

export function canViewTicket(user: User | null, ticket: Ticket): boolean {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  if (user.role === 'SUPPORT_AGENT') {
    return ticket.assignedToId === user.id || ticket.requesterId === user.id;
  }
  return ticket.requesterId === user.id;
}

export function canEditTicket(user: User | null, ticket: Ticket): boolean {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  if (user.role === 'SUPPORT_AGENT') {
    return ticket.assignedToId === user.id;
  }
  // Requesters can edit their own ticket only while it is OPEN
  return ticket.requesterId === user.id && ticket.status === 'OPEN';
}

export function canManageAttachments(user: User | null, ticket: Ticket): boolean {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  if (user.role === 'SUPPORT_AGENT') return ticket.assignedToId === user.id;
  return ticket.requesterId === user.id && ticket.status !== 'CLOSED';
}

export function canAccessRoute(path: string, role: UserRole): boolean {
  if (path === '/tickets') return canViewAllTickets(role);
  if (path === '/assigned-tickets') return canViewAssignedTickets(role);
  return true;
}
