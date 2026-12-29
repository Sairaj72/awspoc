import {
  AlertOctagon,
  AlertTriangle,
  Archive,
  CheckCircle2,
  CircleDot,
  Clock,
  Cpu,
  Flame,
  HelpCircle,
  KeyRound,
  Layers,
  Mail,
  Network,
  Server,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import type { TicketCategory, TicketPriority, TicketStatus } from '../types';

export function StatusIcon({ status, className = 'h-3.5 w-3.5' }: { status: TicketStatus; className?: string }) {
  switch (status) {
    case 'OPEN':
      return <CircleDot className={className} aria-hidden="true" />;
    case 'IN_PROGRESS':
      return <Clock className={className} aria-hidden="true" />;
    case 'RESOLVED':
      return <CheckCircle2 className={className} aria-hidden="true" />;
    case 'CLOSED':
      return <Archive className={className} aria-hidden="true" />;
  }
}

export function PriorityIcon({ priority, className = 'h-3.5 w-3.5' }: { priority: TicketPriority; className?: string }) {
  switch (priority) {
    case 'CRITICAL':
      return <AlertOctagon className={className} aria-hidden="true" />;
    case 'HIGH':
      return <Flame className={className} aria-hidden="true" />;
    case 'MEDIUM':
      return <AlertTriangle className={className} aria-hidden="true" />;
    case 'LOW':
      return <Layers className={className} aria-hidden="true" />;
  }
}

export function CategoryIcon({ category, className = 'h-4 w-4' }: { category: TicketCategory; className?: string }) {
  switch (category) {
    case 'Hardware':
      return <Cpu className={className} aria-hidden="true" />;
    case 'Software':
      return <Wrench className={className} aria-hidden="true" />;
    case 'Network':
      return <Network className={className} aria-hidden="true" />;
    case 'Access Management':
      return <KeyRound className={className} aria-hidden="true" />;
    case 'Email':
      return <Mail className={className} aria-hidden="true" />;
    case 'Security':
      return <ShieldAlert className={className} aria-hidden="true" />;
    case 'Infrastructure':
      return <Server className={className} aria-hidden="true" />;
    default:
      return <HelpCircle className={className} aria-hidden="true" />;
  }
}
