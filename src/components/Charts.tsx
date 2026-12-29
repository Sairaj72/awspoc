import React, { useState } from 'react';
import type { TicketCategory, TicketPriority, TicketStatus } from '../types';
import { STATUS_LABELS } from '../utils/permissions';

interface BarItem {
  label: string;
  count: number;
  color: string;
}

function HorizontalBarChart({
  title,
  subtitle,
  items,
  emptyLabel,
  totalCount,
}: {
  title: string;
  subtitle: string;
  items: BarItem[];
  emptyLabel: string;
  totalCount?: number;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const max = Math.max(1, ...items.map((i) => i.count));
  const total = totalCount ?? items.reduce((sum, i) => sum + i.count, 0);

  return (
    <section className="nb-card p-5 flex flex-col h-full">
      <div className="mb-4">
        <h3 className="text-lg font-extrabold text-[var(--td-ink)] leading-tight">{title}</h3>
        <p className="text-xs text-[var(--td-ink-muted)] mt-0.5">{subtitle}</p>
      </div>

      {total === 0 ? (
        <div className="flex-1 flex items-center justify-center py-8 text-sm text-[var(--td-ink-muted)]">
          {emptyLabel}
        </div>
      ) : (
        <div className="space-y-3.5 flex-1">
          {items.map((item) => {
            const pct = Math.round((item.count / max) * 100);
            const share = Math.round((item.count / total) * 100);
            const isHovered = hovered === item.label;
            return (
              <div
                key={item.label}
                onMouseEnter={() => setHovered(item.label)}
                onMouseLeave={() => setHovered(null)}
                className="group"
              >
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <span className="text-xs font-bold text-[var(--td-ink)] truncate">
                    {item.label}
                  </span>
                  <span className="font-mono text-xs font-bold text-[var(--td-ink)] tabular-nums whitespace-nowrap shrink-0">
                    {item.count}
                    <span className="text-[var(--td-ink-muted)] font-medium ml-1.5">
                      ({share}%)
                    </span>
                  </span>
                </div>
                <div className="h-5 w-full bg-[var(--td-surface-muted)] border-2 border-[var(--td-border)] rounded-[3px] overflow-hidden">
                  <div
                    className="h-full border-r-2 border-[var(--td-border)] transition-transform origin-left duration-200"
                    style={{
                      width: `${item.count > 0 ? Math.max(pct, 6) : 0}%`,
                      backgroundColor: item.color,
                      borderRightWidth: item.count > 0 ? 2 : 0,
                      transform: isHovered ? 'scaleY(1.06)' : 'scaleY(1)',
                    }}
                    role="img"
                    aria-label={`${item.label}: ${item.count} tickets (${share}%)`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

const STATUS_COLORS: Record<TicketStatus, string> = {
  OPEN: '#FFE14D',
  IN_PROGRESS: '#93D5FF',
  RESOLVED: '#B8F36A',
  CLOSED: '#CFCBC0',
};

const PRIORITY_COLORS: Record<TicketPriority, string> = {
  CRITICAL: '#E53935',
  HIGH: '#FF6B35',
  MEDIUM: '#FFE14D',
  LOW: '#93D5FF',
};

const CATEGORY_COLORS = [
  '#2563EB',
  '#FF6B35',
  '#FFE14D',
  '#B8F36A',
  '#93D5FF',
  '#F29EC8',
  '#A5B4FC',
  '#CFCBC0',
];

export function StatusDistributionChart({
  data,
}: {
  data: { key: TicketStatus; count: number }[];
}) {
  const items: BarItem[] = data.map((d) => ({
    label: STATUS_LABELS[d.key],
    count: d.count,
    color: STATUS_COLORS[d.key],
  }));
  return (
    <HorizontalBarChart
      title="Tickets by Status"
      subtitle="Live workflow distribution"
      items={items}
      emptyLabel="No tickets in this period."
    />
  );
}

export function PriorityDistributionChart({
  data,
}: {
  data: { key: TicketPriority; count: number }[];
}) {
  const items: BarItem[] = data.map((d) => ({
    label: d.key.charAt(0) + d.key.slice(1).toLowerCase(),
    count: d.count,
    color: PRIORITY_COLORS[d.key],
  }));
  return (
    <HorizontalBarChart
      title="Tickets by Priority"
      subtitle="Urgency breakdown across active queue"
      items={items}
      emptyLabel="No tickets in this period."
    />
  );
}

export function CategoryDistributionChart({
  data,
}: {
  data: { key: TicketCategory; count: number }[];
}) {
  const fullTotal = data.reduce((sum, d) => sum + d.count, 0);
  const visible = data.filter((d) => d.count > 0).slice(0, 6);
  const items: BarItem[] = visible.map((d, idx) => ({
    label: d.key,
    count: d.count,
    color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
  }));
  return (
    <HorizontalBarChart
      title="Tickets by Category"
      subtitle="Top support domains by volume"
      items={items}
      totalCount={fullTotal}
      emptyLabel="No categorized tickets yet."
    />
  );
}

export function StatCard({
  label,
  value,
  icon,
  accentColor,
  helperText,
  onClick,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  accentColor: string;
  helperText?: string;
  onClick?: () => void;
}) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <span className="font-display text-[11px] font-bold text-[var(--td-ink-secondary)] leading-tight pt-0.5">
          {label}
        </span>
        <span
          className="h-8 w-8 inline-flex items-center justify-center rounded-[4px] border-2 border-[var(--td-border)] text-[#111111] shrink-0"
          style={{ backgroundColor: accentColor }}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
      <div className="mt-2.5 flex items-baseline gap-2">
        <span className="font-display text-3xl font-extrabold text-[var(--td-ink)] tabular-nums leading-none">
          {value}
        </span>
        {helperText && (
          <span className="text-xs text-[var(--td-ink-muted)] truncate">{helperText}</span>
        )}
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="nb-card-interactive p-3.5 text-left w-full cursor-pointer flex flex-col justify-between min-h-[96px]"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="nb-card-static p-3.5 flex flex-col justify-between min-h-[96px]">
      {content}
    </div>
  );
}
