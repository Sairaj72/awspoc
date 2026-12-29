import { ArrowDown, ArrowUp, ArrowUpDown, Eye, Pencil, Trash2 } from 'lucide-react';
import { navigate } from '../router';
import type { Ticket, TicketSort, TicketSortField, User } from '../types';
import { formatDate } from '../utils/formatting';
import { canDeleteTicket, canEditTicket } from '../utils/permissions';
import { PriorityTag, StatusTag } from './Badges';

interface TicketTableProps {
  tickets: Ticket[];
  currentUser: User;
  sort?: TicketSort;
  onSort?: (field: TicketSortField) => void;
  onDelete?: (ticket: Ticket) => void;
  compact?: boolean;
  hideRequester?: boolean;
  showUpdated?: boolean;
}

export function TicketTable({
  tickets,
  currentUser,
  sort,
  onSort,
  onDelete,
  compact = false,
  hideRequester = false,
  showUpdated = true,
}: TicketTableProps) {
  const renderSortButton = (label: string, field: TicketSortField) => {
    if (!onSort || !sort) return <span>{label}</span>;
    const active = sort.field === field;
    const Icon = !active ? ArrowUpDown : sort.direction === 'asc' ? ArrowUp : ArrowDown;
    return (
      <button
        type="button"
        onClick={() => onSort(field)}
        className="inline-flex items-center gap-1 font-display font-bold text-left hover:text-[var(--td-cobalt)] cursor-pointer whitespace-nowrap"
      >
        <span>{label}</span>
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      </button>
    );
  };

  const cellPad = compact ? 'py-2 px-2.5' : 'py-3 px-2.5';

  return (
    <div className="nb-card overflow-hidden">
      {/* Desktop & Tablet Scrollable Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[var(--td-yellow)] text-[#111111] border-b-[2.5px] border-[var(--td-border)]">
              <th className={`${cellPad} font-display font-extrabold text-xs whitespace-nowrap`}>
                {renderSortButton('Ticket ID', 'ticketNumber')}
              </th>
              <th className={`${cellPad} font-display font-extrabold text-xs min-w-[160px] max-w-[220px]`}>
                Title
              </th>
              <th className={`${cellPad} font-display font-extrabold text-xs whitespace-nowrap`}>
                Category
              </th>
              <th className={`${cellPad} font-display font-extrabold text-xs whitespace-nowrap`}>
                {renderSortButton('Priority', 'priority')}
              </th>
              <th className={`${cellPad} font-display font-extrabold text-xs whitespace-nowrap`}>
                {renderSortButton('Status', 'status')}
              </th>
              {!hideRequester && (
                <th className={`${cellPad} hidden xl:table-cell font-display font-extrabold text-xs whitespace-nowrap`}>
                  Created By
                </th>
              )}
              <th className={`${cellPad} font-display font-extrabold text-xs whitespace-nowrap`}>
                Assigned To
              </th>
              <th className={`${cellPad} font-display font-extrabold text-xs whitespace-nowrap`}>
                {renderSortButton('Created', 'createdAt')}
              </th>
              {showUpdated && (
                <th className={`${cellPad} hidden 2xl:table-cell font-display font-extrabold text-xs whitespace-nowrap`}>
                  {renderSortButton('Updated', 'updatedAt')}
                </th>
              )}
              <th className={`${cellPad} font-display font-extrabold text-xs text-right whitespace-nowrap`}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y-2 divide-[var(--td-border)] bg-[var(--td-surface)]">
            {tickets.map((t) => {
              const editable = canEditTicket(currentUser, t);
              const deletable = canDeleteTicket(currentUser, t) && Boolean(onDelete);
              return (
                <tr
                  key={t.id}
                  className="hover:bg-[var(--td-surface-hover)] transition-colors"
                >
                  <td className={`${cellPad} whitespace-nowrap`}>
                    <button
                      type="button"
                      onClick={() => navigate(`/tickets/${encodeURIComponent(t.id)}`)}
                      className="font-mono text-xs font-bold text-[var(--td-cobalt)] hover:underline cursor-pointer"
                    >
                      {t.ticketNumber}
                    </button>
                  </td>
                  <td className={`${cellPad} max-w-[220px]`}>
                    <button
                      type="button"
                      onClick={() => navigate(`/tickets/${encodeURIComponent(t.id)}`)}
                      className="font-semibold text-[var(--td-ink)] hover:text-[var(--td-cobalt)] text-left line-clamp-1 cursor-pointer"
                    >
                      {t.title}
                    </button>
                  </td>
                  <td className={`${cellPad} text-xs text-[var(--td-ink-secondary)] whitespace-nowrap`}>
                    {t.category}
                  </td>
                  <td className={`${cellPad} whitespace-nowrap`}>
                    <PriorityTag priority={t.priority} />
                  </td>
                  <td className={`${cellPad} whitespace-nowrap`}>
                    <StatusTag status={t.status} />
                  </td>
                  {!hideRequester && (
                    <td className={`${cellPad} hidden xl:table-cell text-xs text-[var(--td-ink-secondary)] whitespace-nowrap`}>
                      {t.requesterName}
                    </td>
                  )}
                  <td className={`${cellPad} text-xs text-[var(--td-ink-secondary)] whitespace-nowrap`}>
                    {t.assignedToName || (
                      <span className="text-[var(--td-ink-muted)] italic">Unassigned</span>
                    )}
                  </td>
                  <td className={`${cellPad} font-mono text-xs text-[var(--td-ink-muted)] tabular-nums whitespace-nowrap`}>
                    {formatDate(t.createdAt)}
                  </td>
                  {showUpdated && (
                    <td className={`${cellPad} hidden 2xl:table-cell font-mono text-xs text-[var(--td-ink-muted)] tabular-nums whitespace-nowrap`}>
                      {formatDate(t.updatedAt)}
                    </td>
                  )}
                  <td className={`${cellPad} whitespace-nowrap text-right`}>
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => navigate(`/tickets/${encodeURIComponent(t.id)}`)}
                        aria-label={`View ${t.ticketNumber}`}
                        className="nb-btn nb-btn-secondary nb-btn-sm nb-btn-icon"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      {editable && (
                        <button
                          type="button"
                          onClick={() => navigate(`/tickets/${encodeURIComponent(t.id)}/edit`)}
                          aria-label={`Edit ${t.ticketNumber}`}
                          className="nb-btn nb-btn-secondary nb-btn-sm nb-btn-icon"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                      {deletable && (
                        <button
                          type="button"
                          onClick={() => onDelete?.(t)}
                          aria-label={`Delete ${t.ticketNumber}`}
                          className="nb-btn nb-btn-danger nb-btn-sm nb-btn-icon"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Card Layout */}
      <div className="md:hidden divide-y-2 divide-[var(--td-border)] bg-[var(--td-surface)]">
        {tickets.map((t) => {
          const editable = canEditTicket(currentUser, t);
          const deletable = canDeleteTicket(currentUser, t) && Boolean(onDelete);
          return (
            <article key={t.id} className="p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/tickets/${encodeURIComponent(t.id)}`)}
                  className="font-mono text-xs font-bold text-[var(--td-cobalt)] hover:underline"
                >
                  {t.ticketNumber}
                </button>
                <span className="font-mono text-[11px] text-[var(--td-ink-muted)] tabular-nums">
                  {formatDate(t.createdAt)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/tickets/${encodeURIComponent(t.id)}`)}
                className="block font-display font-bold text-base text-[var(--td-ink)] text-left leading-snug"
              >
                {t.title}
              </button>
              <div className="flex flex-wrap items-center gap-2">
                <StatusTag status={t.status} />
                <PriorityTag priority={t.priority} />
              </div>
              <p className="text-xs text-[var(--td-ink-muted)]">
                {t.category}
                <span aria-hidden="true"> · </span>
                {t.assignedToName ? `Assigned to ${t.assignedToName}` : 'Unassigned'}
              </p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => navigate(`/tickets/${encodeURIComponent(t.id)}`)}
                  className="nb-btn nb-btn-accent nb-btn-sm flex-1"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>View</span>
                </button>
                {editable && (
                  <button
                    type="button"
                    onClick={() => navigate(`/tickets/${encodeURIComponent(t.id)}/edit`)}
                    aria-label={`Edit ${t.ticketNumber}`}
                    className="nb-btn nb-btn-secondary nb-btn-sm nb-btn-icon"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
                {deletable && (
                  <button
                    type="button"
                    onClick={() => onDelete?.(t)}
                    aria-label={`Delete ${t.ticketNumber}`}
                    className="nb-btn nb-btn-danger nb-btn-sm nb-btn-icon"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
