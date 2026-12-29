import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ConfirmModal() {
  const { confirmState, resolveConfirm } = useApp();
  const confirmBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!confirmState) return;
    confirmBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') resolveConfirm(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmState, resolveConfirm]);

  if (!confirmState) return null;

  const toneClass =
    confirmState.tone === 'danger'
      ? 'nb-btn-danger'
      : confirmState.tone === 'accent'
        ? 'nb-btn-accent'
        : 'nb-btn-primary';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="nb-confirm-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) resolveConfirm(false);
      }}
    >
      <div className="nb-card w-full max-w-md p-6 bg-[var(--td-surface)]">
        <div className="flex items-start justify-between gap-4">
          <h2 id="nb-confirm-title" className="text-xl font-extrabold text-[var(--td-ink)]">
            {confirmState.title}
          </h2>
          <button
            type="button"
            onClick={() => resolveConfirm(false)}
            aria-label="Close dialog"
            className="nb-btn nb-btn-secondary nb-btn-sm nb-btn-icon"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-3 text-sm text-[var(--td-ink-secondary)] leading-relaxed">
          {confirmState.message}
        </p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => resolveConfirm(false)}
            className="nb-btn nb-btn-secondary"
          >
            {confirmState.cancelLabel || 'Cancel'}
          </button>
          <button
            ref={confirmBtnRef}
            type="button"
            onClick={() => resolveConfirm(true)}
            className={`nb-btn ${toneClass}`}
          >
            {confirmState.confirmLabel || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}
