import type { TicketPriority, TicketStatus, UserRole } from '../types';
import { ROLE_LABELS, STATUS_LABELS } from '../utils/permissions';
import { PriorityIcon, StatusIcon } from './Icons';

const STATUS_STYLE: Record<TicketStatus, string> = {
  OPEN: 'bg-[#FFE14D] text-[#111111]',
  IN_PROGRESS: 'bg-[#93D5FF] text-[#111111]',
  RESOLVED: 'bg-[#B8F36A] text-[#111111]',
  CLOSED: 'bg-[var(--td-surface-muted)] text-[var(--td-ink)]',
};

const PRIORITY_STYLE: Record<TicketPriority, string> = {
  CRITICAL: 'bg-[#E53935] text-[#FFFFFF]',
  HIGH: 'bg-[#FF6B35] text-[#111111]',
  MEDIUM: 'bg-[#FFE14D] text-[#111111]',
  LOW: 'bg-[#FFFFFF] text-[#111111]',
};

export function StatusTag({ status }: { status: TicketStatus }) {
  return (
    <span className={`nb-tag ${STATUS_STYLE[status]}`}>
      <StatusIcon status={status} className="h-3.5 w-3.5" />
      <span>{STATUS_LABELS[status]}</span>
    </span>
  );
}

export function PriorityTag({ priority }: { priority: TicketPriority }) {
  return (
    <span className={`nb-tag ${PRIORITY_STYLE[priority]}`}>
      <PriorityIcon priority={priority} className="h-3.5 w-3.5" />
      <span>{priority}</span>
    </span>
  );
}

export function RoleLabel({ role }: { role: UserRole }) {
  return (
    <span className="font-mono text-xs font-semibold text-[var(--td-ink-secondary)]">
      {ROLE_LABELS[role]}
    </span>
  );
}
