import React from 'react';
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="nb-card-static p-8 sm:p-10 text-center flex flex-col items-center">
      <div
        className="h-14 w-14 rounded-[4px] bg-[#FFE14D] border-2 border-[var(--td-border)] shadow-[3px_3px_0px_var(--td-border)] flex items-center justify-center text-[#111111] mb-4"
        aria-hidden="true"
      >
        {icon || <Inbox className="h-6 w-6" />}
      </div>
      <h3 className="text-lg font-extrabold text-[var(--td-ink)]">{title}</h3>
      <p className="mt-1.5 text-sm text-[var(--td-ink-muted)] max-w-md leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  description,
  onRetry,
}: {
  title?: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <div className="nb-card-static bg-[var(--td-danger-soft)] p-6 sm:p-8 text-center flex flex-col items-center">
      <div
        className="h-12 w-12 rounded-[4px] bg-[#E53935] text-white border-2 border-[var(--td-border)] shadow-[3px_3px_0px_var(--td-border)] flex items-center justify-center mb-3"
        aria-hidden="true"
      >
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h3 className="text-lg font-extrabold text-[var(--td-ink)]">{title}</h3>
      <p className="mt-1.5 text-sm text-[var(--td-ink-secondary)] max-w-md leading-relaxed">
        {description}
      </p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="nb-btn nb-btn-accent mt-4">
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div className="nb-card-static p-4 space-y-3" aria-label="Loading tickets">
      <div className="nb-skeleton h-9 w-full" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="nb-skeleton h-12 w-full" />
      ))}
    </div>
  );
}
