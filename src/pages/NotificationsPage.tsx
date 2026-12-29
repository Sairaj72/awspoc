import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowRight,
  Bell,
  CheckCheck,
  Info,
  MessageSquare,
  UserCheck,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { EmptyState } from '../components/EmptyAndErrorStates';
import { useApp } from '../context/AppContext';
import { navigate } from '../router';
import type { AppNotification } from '../types';
import { formatRelativeTime } from '../utils/formatting';

export function NotificationsPage() {
  const { notifications, unreadCount, markNotificationRead, markAllNotificationsRead } = useApp();
  const [filter, setFilter] = useState<'ALL' | 'UNREAD' | 'READ'>('ALL');

  const filtered = useMemo(() => {
    if (filter === 'UNREAD') return notifications.filter((n) => !n.read);
    if (filter === 'READ') return notifications.filter((n) => n.read);
    return notifications;
  }, [filter, notifications]);

  const iconFor = (type: AppNotification['type']) => {
    switch (type) {
      case 'ALERT':
        return <AlertOctagon className="h-4 w-4" />;
      case 'COMMENT':
        return <MessageSquare className="h-4 w-4" />;
      case 'ASSIGNMENT':
        return <UserCheck className="h-4 w-4" />;
      default:
        return <Info className="h-4 w-4" />;
    }
  };

  const bgFor = (type: AppNotification['type']) => {
    switch (type) {
      case 'ALERT':
        return 'bg-[#FF8A80] text-[#111111]';
      case 'COMMENT':
        return 'bg-[#93D5FF] text-[#111111]';
      case 'STATUS':
        return 'bg-[#B8F36A] text-[#111111]';
      case 'ASSIGNMENT':
        return 'bg-[#FFE14D] text-[#111111]';
      default:
        return 'bg-[var(--td-surface-muted)] text-[var(--td-ink)]';
    }
  };

  return (
    <AppShell
      currentPath="/notifications"
      breadcrumbs={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Notifications' },
      ]}
    >
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--td-ink)]">
              Notifications
            </h1>
            <p className="mt-1 text-sm text-[var(--td-ink-secondary)]">
              {unreadCount > 0
                ? `${unreadCount} unread update${unreadCount === 1 ? '' : 's'} waiting for review.`
                : 'You are all caught up.'}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="nb-btn nb-btn-accent nb-btn-sm self-start sm:self-auto"
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              <span>Mark All Read</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter notifications">
          {(
            [
              ['ALL', `All (${notifications.length})`],
              ['UNREAD', `Unread (${unreadCount})`],
              ['READ', `Read (${notifications.length - unreadCount})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              onClick={() => setFilter(key)}
              className={`nb-btn nb-btn-sm ${filter === key ? 'nb-btn-primary' : 'nb-btn-secondary'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No notifications to show"
            description="New ticket assignments, status updates, and comment replies will appear here."
            icon={<Bell className="h-6 w-6" />}
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((n) => (
              <article
                key={n.id}
                className={`nb-card-static p-4 flex items-start gap-3.5 ${
                  n.read ? 'bg-[var(--td-surface)] opacity-85' : 'bg-[var(--td-surface-hover)]'
                }`}
              >
                <span
                  className={`h-10 w-10 rounded-[4px] border-2 border-[var(--td-border)] flex items-center justify-center shrink-0 ${bgFor(
                    n.type
                  )}`}
                  aria-hidden="true"
                >
                  {iconFor(n.type)}
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display font-bold text-sm text-[var(--td-ink)]">
                      {n.title}
                    </h2>
                    {!n.read && (
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 bg-[#E53935] text-white border border-[var(--td-border)] rounded-[2px]">
                        UNREAD
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[var(--td-ink-secondary)] leading-relaxed">
                    {n.message}
                  </p>
                  <p className="font-mono text-[11px] text-[var(--td-ink-muted)]">
                    {formatRelativeTime(n.createdAt)}
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                  {n.ticketId && (
                    <button
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        navigate(`/tickets/${encodeURIComponent(n.ticketId!)}`);
                      }}
                      className="nb-btn nb-btn-secondary nb-btn-sm"
                    >
                      <span>Open</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(n.id)}
                      className="nb-btn nb-btn-lime nb-btn-sm"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
