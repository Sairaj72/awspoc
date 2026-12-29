import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Loader2, UserPlus } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout';
import { useApp } from '../context/AppContext';
import { navigate } from '../router';
import {
  evaluatePasswordStrength,
  validateSignup,
  type ValidationErrors,
} from '../utils/validation';

export function PasswordStrengthMeter({ password }: { password: string }) {
  const strength = evaluatePasswordStrength(password);
  const colors = ['#E53935', '#FF6B35', '#FFE14D', '#B8F36A'];
  if (!password) return null;

  return (
    <div className="mt-2 space-y-1">
      <div className="grid grid-cols-4 gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-2 rounded-[2px] border border-[var(--td-border)] transition-colors"
            style={{
              backgroundColor:
                i < strength.score ? colors[Math.max(0, strength.score - 1)] : 'var(--td-surface-muted)',
            }}
          />
        ))}
      </div>
      <div className="flex items-center justify-between text-[11px] font-mono">
        <span className="text-[var(--td-ink-muted)]">
          8+ chars · uppercase · number · symbol
        </span>
        <span className="font-bold text-[var(--td-ink)]">{strength.label}</span>
      </div>
    </div>
  );
}

export function SignupPage() {
  const { register, addToast } = useApp();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<
    ValidationErrors<'fullName' | 'email' | 'password' | 'confirmPassword' | 'acceptedTerms'>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const validation = validateSignup({
      fullName,
      email,
      password,
      confirmPassword,
      acceptedTerms,
    });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    try {
      await register({ fullName, email, password });
      setSuccess(true);
      addToast({ type: 'success', title: 'Account created', description: 'Welcome to TicketDesk.' });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <AuthLayout
        title="Account ready"
        subtitle="Your TicketDesk requester workspace has been created."
      >
        <div className="text-center py-4 space-y-4">
          <div className="h-14 w-14 mx-auto rounded-[4px] bg-[#B8F36A] text-[#111111] border-2 border-[var(--td-border)] shadow-[3px_3px_0px_var(--td-border)] flex items-center justify-center">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="text-sm text-[var(--td-ink-secondary)]">
            Signed in as <strong>{email}</strong>. You can now raise and track IT support tickets.
          </p>
          <button
            type="button"
            onClick={() => navigate('/dashboard', true)}
            className="nb-btn nb-btn-primary w-full"
          >
            Go to Dashboard
          </button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create an account"
      subtitle="Register as a TicketDesk requester to raise and track support requests."
      footer={
        <p className="text-[var(--td-ink-secondary)]">
          Already have an account?{' '}
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="font-display font-bold text-[var(--td-cobalt)] hover:underline cursor-pointer"
          >
            Sign in
          </button>
        </p>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="p-3 rounded-[4px] border-2 border-[var(--td-danger)] bg-[var(--td-danger-soft)] text-xs font-bold"
          >
            {formError}
          </div>
        )}

        <div>
          <label htmlFor="signup-name" className="nb-label">
            Full Name
          </label>
          <input
            id="signup-name"
            type="text"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Alex Morgan"
            className={`nb-input ${errors.fullName ? 'nb-input-error' : ''}`}
          />
          {errors.fullName && (
            <p className="mt-1 text-xs font-bold text-[var(--td-danger)]" role="alert">
              {errors.fullName}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="signup-email" className="nb-label">
            Email Address
          </label>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="alex.morgan@company.com"
            className={`nb-input ${errors.email ? 'nb-input-error' : ''}`}
          />
          {errors.email && (
            <p className="mt-1 text-xs font-bold text-[var(--td-danger)]" role="alert">
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="signup-password" className="nb-label">
            Password
          </label>
          <div className="relative">
            <input
              id="signup-password"
              type={showPass ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className={`nb-input pr-11 ${errors.password ? 'nb-input-error' : ''}`}
            />
            <button
              type="button"
              onClick={() => setShowPass((s) => !s)}
              aria-label={showPass ? 'Hide password' : 'Show password'}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-[3px] hover:bg-[var(--td-surface-muted)] cursor-pointer"
            >
              {showPass ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
          <PasswordStrengthMeter password={password} />
          {errors.password && (
            <p className="mt-1 text-xs font-bold text-[var(--td-danger)]" role="alert">
              {errors.password}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="signup-confirm" className="nb-label">
            Confirm Password
          </label>
          <div className="relative">
            <input
              id="signup-confirm"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className={`nb-input pr-11 ${errors.confirmPassword ? 'nb-input-error' : ''}`}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((s) => !s)}
              aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-[3px] hover:bg-[var(--td-surface-muted)] cursor-pointer"
            >
              {showConfirm ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="mt-1 text-xs font-bold text-[var(--td-danger)]" role="alert">
              {errors.confirmPassword}
            </p>
          )}
        </div>

        <div>
          <label className="inline-flex items-start gap-2 text-xs text-[var(--td-ink-secondary)] cursor-pointer select-none leading-snug">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="nb-checkbox mt-0.5"
            />
            <span>I agree to the internal IT service acceptable use terms and privacy notice.</span>
          </label>
          {errors.acceptedTerms && (
            <p className="mt-1 text-xs font-bold text-[var(--td-danger)]" role="alert">
              {errors.acceptedTerms}
            </p>
          )}
        </div>

        <button type="submit" disabled={submitting} className="nb-btn nb-btn-accent w-full">
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <UserPlus className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
        </button>
      </form>
    </AuthLayout>
  );
}
