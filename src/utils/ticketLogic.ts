import type {
  DashboardSummary,
  Ticket,
  TicketCategory,
  TicketFilters,
  TicketPriority,
  TicketSort,
  TicketStatus,
} from '../types';
import { TICKET_CATEGORIES, TICKET_PRIORITIES, TICKET_STATUSES } from '../types';

export const DEFAULT_FILTERS: TicketFilters = {
  search: '',
  status: 'ALL',
  priority: 'ALL',
  category: 'ALL',
  assignedToId: 'ALL',
  requesterId: 'ALL',
  createdDate: 'ALL',
};

const PRIORITY_RANK: Record<TicketPriority, number> = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  CRITICAL: 4,
};

const STATUS_RANK: Record<TicketStatus, number> = {
  OPEN: 1,
  IN_PROGRESS: 2,
  RESOLVED: 3,
  CLOSED: 4,
};

export function filterTickets(
  tickets: Ticket[],
  filters: TicketFilters,
  nowMs: number = Date.now()
): Ticket[] {
  const query = filters.search.trim().toLowerCase();

  return tickets.filter((t) => {
    if (query) {
      const haystack = [
        t.ticketNumber,
        t.title,
        t.description,
        t.requesterName,
        t.assignedToName || '',
        t.category,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    if (filters.status !== 'ALL' && t.status !== filters.status) return false;
    if (filters.priority !== 'ALL' && t.priority !== filters.priority) return false;
    if (filters.category !== 'ALL' && t.category !== filters.category) return false;

    if (filters.assignedToId !== 'ALL') {
      if (filters.assignedToId === 'UNASSIGNED') {
        if (t.assignedToId !== null) return false;
      } else if (t.assignedToId !== filters.assignedToId) {
        return false;
      }
    }

    if (filters.requesterId !== 'ALL' && t.requesterId !== filters.requesterId) return false;

    if (filters.createdDate !== 'ALL') {
      const days =
        filters.createdDate === '7D' ? 7 : filters.createdDate === '30D' ? 30 : 90;
      const cutoff = nowMs - days * 24 * 60 * 60 * 1000;
      if (new Date(t.createdAt).getTime() < cutoff) return false;
    }

    return true;
  });
}

export function sortTickets(tickets: Ticket[], sort: TicketSort): Ticket[] {
  const factor = sort.direction === 'asc' ? 1 : -1;
  return [...tickets].sort((a, b) => {
    switch (sort.field) {
      case 'createdAt':
        return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * factor;
      case 'updatedAt':
        return (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()) * factor;
      case 'priority':
        return (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) * factor;
      case 'status':
        return (STATUS_RANK[a.status] - STATUS_RANK[b.status]) * factor;
      case 'ticketNumber':
        return a.ticketNumber.localeCompare(b.ticketNumber, undefined, { numeric: true }) * factor;
      default:
        return 0;
    }
  });
}

export function paginateItems<T>(
  items: T[],
  page: number,
  pageSize: number
): { items: T[]; totalPages: number; currentPage: number; totalItems: number } {
  const safeSize = Math.max(1, pageSize);
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    totalPages,
    currentPage,
    totalItems,
  };
}

export function computeDashboardSummary(tickets: Ticket[]): DashboardSummary {
  return tickets.reduce<DashboardSummary>(
    (acc, t) => {
      acc.total += 1;
      if (t.status === 'OPEN') acc.open += 1;
      if (t.status === 'IN_PROGRESS') acc.inProgress += 1;
      if (t.status === 'RESOLVED') acc.resolved += 1;
      if (t.status === 'CLOSED') acc.closed += 1;
      if (t.priority === 'CRITICAL') acc.critical += 1;
      if (t.priority === 'HIGH') acc.highPriority += 1;
      return acc;
    },
    { total: 0, open: 0, inProgress: 0, resolved: 0, closed: 0, critical: 0, highPriority: 0 }
  );
}

export function countByStatus(tickets: Ticket[]): { key: TicketStatus; count: number }[] {
  const map = new Map<TicketStatus, number>(TICKET_STATUSES.map((s) => [s, 0]));
  for (const t of tickets) {
    map.set(t.status, (map.get(t.status) || 0) + 1);
  }
  return TICKET_STATUSES.map((key) => ({ key, count: map.get(key) || 0 }));
}

export function countByPriority(tickets: Ticket[]): { key: TicketPriority; count: number }[] {
  const map = new Map<TicketPriority, number>(TICKET_PRIORITIES.map((p) => [p, 0]));
  for (const t of tickets) {
    map.set(t.priority, (map.get(t.priority) || 0) + 1);
  }
  return TICKET_PRIORITIES.map((key) => ({ key, count: map.get(key) || 0 }));
}

export function countByCategory(tickets: Ticket[]): { key: TicketCategory; count: number }[] {
  const map = new Map<TicketCategory, number>(TICKET_CATEGORIES.map((c) => [c, 0]));
  for (const t of tickets) {
    map.set(t.category, (map.get(t.category) || 0) + 1);
  }
  return TICKET_CATEGORIES.map((key) => ({ key, count: map.get(key) || 0 })).sort(
    (a, b) => b.count - a.count
  );
}

export function filterByDateRange(
  tickets: Ticket[],
  range: 'ALL' | '7D' | '30D' | '90D',
  nowMs: number = Date.now()
): Ticket[] {
  if (range === 'ALL') return tickets;
  const days = range === '7D' ? 7 : range === '30D' ? 30 : 90;
  const cutoff = nowMs - days * 24 * 60 * 60 * 1000;
  return tickets.filter((t) => new Date(t.createdAt).getTime() >= cutoff);
}

export function getNextTicketNumber(tickets: Ticket[]): string {
  let maxNum = 1000;
  for (const t of tickets) {
    const match = t.ticketNumber.match(/(\d+)$/);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (parsed > maxNum) maxNum = parsed;
    }
  }
  return `TKT-${maxNum + 1}`;
}
