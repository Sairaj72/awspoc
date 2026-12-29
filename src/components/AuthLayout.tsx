import React, { useState } from 'react';
import { TicketCheck } from 'lucide-react';
import { AUTH_ILLUSTRATION_URL } from '../data/seed';
import { navigate } from '../router';

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="min-h-screen flex flex-col lg:grid lg:grid-cols-12">
      {/* Left Brand / Form Panel */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between p-6 sm:p-10 bg-[var(--td-canvas)]">
        <header>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="inline-flex items-center gap-2.5 cursor-pointer group"
          >
            <span
              className="h-10 w-10 rounded-[4px] bg-[#FFE14D] border-[2.5px] border-[var(--td-border)] shadow-[3px_3px_0px_var(--td-border)] flex items-center justify-center text-[#111111]"
              aria-hidden="true"
            >
              <TicketCheck className="h-5 w-5" />
            </span>
            <span className="font-display text-2xl font-extrabold tracking-tight text-[var(--td-ink)]">
              TicketDesk
            </span>
          </button>
        </header>

        <main className="my-8 w-full max-w-md mx-auto">
          <div className="nb-card p-6 sm:p-8 bg-[var(--td-surface)]">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--td-ink)] leading-tight">
              {title}
            </h1>
            <p className="mt-2 text-sm text-[var(--td-ink-muted)] leading-relaxed">{subtitle}</p>
            <div className="mt-6">{children}</div>
          </div>
          {footer && <div className="mt-5 text-center text-sm">{footer}</div>}
        </main>

        <footer className="text-xs text-[var(--td-ink-muted)] flex flex-wrap items-center justify-between gap-2">
          <span>TicketDesk Enterprise IT Service Management</span>
          <span>Demo mode active</span>
        </footer>
      </div>

      {/* Right Editorial Artwork Panel */}
      <aside className="hidden lg:flex lg:col-span-6 xl:col-span-7 bg-[#2563EB] border-l-[3px] border-[var(--td-border)] p-10 flex-col justify-between relative overflow-hidden">
        <div className="max-w-lg z-10">
          <h2 className="text-4xl xl:text-[2.75rem] font-extrabold text-white leading-[1.08] tracking-tight">
            Resolve IT requests with speed and clarity.
          </h2>
          <p className="mt-3 text-base text-white/90 leading-relaxed">
            Role-based queues, clear status workflows, threaded ticket discussions, and direct
            presigned attachment uploads in one workspace.
          </p>
        </div>

        <div className="my-6 flex-1 flex items-center justify-center min-h-0">
          <div className="nb-card bg-[#F7F3E8] p-3 max-w-md w-full shadow-[8px_8px_0px_#111111]">
            {!imgFailed ? (
              <img
                src={AUTH_ILLUSTRATION_URL}
                alt="Neobrutalist illustration of an organized IT support ticket desk"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-auto max-h-[420px] object-cover rounded-[2px] border-2 border-[#111111]"
              />
            ) : (
              <div className="h-72 bg-[#FFE14D] border-2 border-[#111111] flex items-center justify-center p-6 text-center">
                <TicketCheck className="h-16 w-16 text-[#111111]" aria-hidden="true" />
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-mono font-semibold text-white/90">
          <span>OPEN to CLOSED workflow</span>
          <span aria-hidden="true">·</span>
          <span>Role-gated views</span>
          <span aria-hidden="true">·</span>
          <span>REST API ready</span>
        </div>
      </aside>
    </div>
  );
}
