import React from 'react';
import { ArrowLeft, Compass, Home, RefreshCw, ServerCrash, ShieldAlert, TicketCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { navigate } from '../router';

function ErrorShell({
  code,
  title,
  message,
  accentBg,
  icon,
  actions,
}: {
  code: string;
  title: string;
  message: string;
  accentBg: string;
  icon: React.ReactNode;
  actions: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[var(--td-canvas)]">
      <div className="mb-6 inline-flex items-center gap-2.5">
        <span
          className="h-9 w-9 rounded-[4px] bg-[#FFE14D] border-2 border-[var(--td-border)] shadow-[2px_2px_0px_var(--td-border)] flex items-center justify-center text-[#111111]"
          aria-hidden="true"
        >
          <TicketCheck className="h-5 w-5" />
        </span>
        <span className="font-display text-xl font-extrabold text-[var(--td-ink)]">TicketDesk</span>
      </div>

      <main className="nb-card max-w-lg w-full p-8 text-center bg-[var(--td-surface)]">
        <div
          className={`h-16 w-16 mx-auto rounded-[4px] ${accentBg} border-[2.5px] border-[var(--td-border)] shadow-[4px_4px_0px_var(--td-border)] flex items-center justify-center mb-5`}
          aria-hidden="true"
        >
          {icon}
        </div>
        <p className="font-mono text-sm font-bold text-[var(--td-ink-muted)] tracking-wider">
          Error {code}
        </p>
        <h1 className="mt-1 text-3xl font-extrabold text-[var(--td-ink)]">{title}</h1>
        <p className="mt-3 text-sm text-[var(--td-ink-secondary)] leading-relaxed">{message}</p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">{actions}</div>
      </main>
    </div>
  );
}

export function NotFoundPage() {
  const { currentUser } = useApp();
  return (
    <ErrorShell
      code="404"
      title="Page not found"
      message="The ticket route or page you requested does not exist or may have been moved."
      accentBg="bg-[#FFE14D] text-[#111111]"
      icon={<Compass className="h-8 w-8" />}
      actions={
        <>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="nb-btn nb-btn-secondary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Go Back</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(currentUser ? '/dashboard' : '/login')}
            className="nb-btn nb-btn-primary"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>{currentUser ? 'Back to Dashboard' : 'Go to Sign In'}</span>
          </button>
        </>
      }
    />
  );
}

export function AccessDeniedPage() {
  const { currentUser } = useApp();
  return (
    <ErrorShell
      code="403"
      title="Access denied"
      message="Your current role does not have permission to view or modify this page. Contact an administrator if you need access."
      accentBg="bg-[#FF6B35] text-[#111111]"
      icon={<ShieldAlert className="h-8 w-8" />}
      actions={
        <button
          type="button"
          onClick={() => navigate(currentUser ? '/dashboard' : '/login')}
          className="nb-btn nb-btn-primary"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          <span>{currentUser ? 'Return to Dashboard' : 'Go to Sign In'}</span>
        </button>
      }
    />
  );
}

export function ServerErrorPage() {
  const { currentUser } = useApp();
  return (
    <ErrorShell
      code="500"
      title="Service unavailable"
      message="We ran into an unexpected error while reaching the TicketDesk service. Please retry or return to the dashboard."
      accentBg="bg-[#E53935] text-white"
      icon={<ServerCrash className="h-8 w-8" />}
      actions={
        <>
          <button
            type="button"
            onClick={() => navigate(currentUser ? '/dashboard' : '/login')}
            className="nb-btn nb-btn-accent"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Retry</span>
          </button>
          <button
            type="button"
            onClick={() => navigate(currentUser ? '/dashboard' : '/login')}
            className="nb-btn nb-btn-secondary"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Return to Dashboard</span>
          </button>
        </>
      }
    />
  );
}
