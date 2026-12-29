import React, { useState } from 'react';
import { Eye, EyeOff, Loader2, LogIn, Shield, User as UserIcon, Wrench } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout';
import { useApp } from '../context/AppContext';
import { navigate } from '../router';
import type { UserRole } from '../types';
import { validateLogin, type ValidationErrors } from '../utils/validation';

export function LoginPage({ redirectTo }: { redirectTo?: string }) {
  const { login, loginAsRole, addToast, mode } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors<'email' | 'password'>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const goAfterLogin = () => {
    const dest =
      redirectTo && !['/login', '/signup', '/forgot-password', '/reset-password'].includes(redirectTo)
        ? redirectTo
        : '/dashboard';
    navigate(dest, true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const validation = validateLogin({ email, password });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    try {
      const user = await login(email, password, remember);
      addToast({ type: 'success', title: `Welcome back, ${user.fullName}` });
      goAfterLogin();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickRole = (role: UserRole) => {
    const user = loginAsRole(role);
    addToast({
      type: 'info',
      title: `Signed in as ${user.fullName}`,
      description: `Demo session active with ${role.replace('_', ' ')} access.`,
    });
    goAfterLogin();
  };

  return (
    <AuthLayout
      title="Sign in to TicketDesk"
      subtitle={
        mode === 'demo'
          ? 'Enter any valid email and password, or choose a demo role below to explore.'
          : 'Sign in with your organization credentials.'
      }
      footer={
        <p className="text-[var(--td-ink-secondary)]">
          New to TicketDesk?{' '}
          <button
            type="button"
            onClick={() => navigate('/signup')}
            className="font-display font-bold text-[var(--td-cobalt)] hover:underline cursor-pointer"
          >
            Create an account
          </button>
        </p>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="p-3 rounded-[4px] border-2 border-[var(--td-danger)] bg-[var(--td-danger-soft)] text-xs font-bold text-[var(--td-ink)]"
          >
            {formError}
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="nb-label">
            Email Address
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            aria-invalid={Boolean(errors.email)}
            className={`nb-input ${errors.email ? 'nb-input-error' : ''}`}
          />
          {errors.email && (
            <p className="mt-1 text-xs font-bold text-[var(--td-danger)]" role="alert">
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="login-password" className="nb-label mb-0">
              Password
            </label>
            <button
              type="button"
              onClick={() => navigate('/forgot-password')}
              className="text-xs font-bold text-[var(--td-cobalt)] hover:underline cursor-pointer"
            >
              Forgot password?
            </button>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              aria-invalid={Boolean(errors.password)}
              className={`nb-input pr-11 ${errors.password ? 'nb-input-error' : ''}`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-[3px] hover:bg-[var(--td-surface-muted)] text-[var(--td-ink-secondary)] cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1 text-xs font-bold text-[var(--td-danger)]" role="alert">
              {errors.password}
            </p>
          )}
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-[var(--td-ink-secondary)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="nb-checkbox"
          />
          <span>Remember me on this browser</span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="nb-btn nb-btn-primary w-full"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <LogIn className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
        </button>
      </form>

      {mode === 'demo' && (
        <div className="mt-6 pt-5 border-t-2 border-[var(--td-border)]">
          <p className="font-mono text-[11px] font-bold text-[var(--td-ink-muted)] uppercase tracking-wider mb-3">
            Quick Demo Access
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleQuickRole('ADMIN')}
              className="nb-btn nb-btn-accent nb-btn-sm flex-col h-auto py-2.5 gap-1"
            >
              <Shield className="h-4 w-4" aria-hidden="true" />
              <span className="text-[11px]">Admin</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickRole('SUPPORT_AGENT')}
              className="nb-btn nb-btn-secondary nb-btn-sm flex-col h-auto py-2.5 gap-1"
            >
              <Wrench className="h-4 w-4" aria-hidden="true" />
              <span className="text-[11px]">Agent</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickRole('REQUESTER')}
              className="nb-btn nb-btn-lime nb-btn-sm flex-col h-auto py-2.5 gap-1"
            >
              <UserIcon className="h-4 w-4" aria-hidden="true" />
              <span className="text-[11px]">Requester</span>
            </button>
          </div>
        </div>
      )}
    </AuthLayout>
  );
}
