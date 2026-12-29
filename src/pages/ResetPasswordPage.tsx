import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout';
import { navigate } from '../router';
import { validateResetPassword, type ValidationErrors } from '../utils/validation';
import { PasswordStrengthMeter } from './SignupPage';

export function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors<'password' | 'confirmPassword'>>({});
  const [done, setDone] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateResetPassword({ password, confirmPassword });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;
    setDone(true);
  };

  return (
    <AuthLayout
      title={done ? 'Password updated' : 'Reset password'}
      subtitle={
        done
          ? 'Your password has been updated. Sign in with your new credentials.'
          : 'Choose a new strong password for your TicketDesk account.'
      }
    >
      {done ? (
        <div className="space-y-4 text-center py-2">
          <div className="h-14 w-14 mx-auto rounded-[4px] bg-[#B8F36A] text-[#111111] border-2 border-[var(--td-border)] shadow-[3px_3px_0px_var(--td-border)] flex items-center justify-center">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="text-sm text-[var(--td-ink-secondary)]">
            Password reset confirmed in demo mode. Backend integration will invalidate existing
            sessions automatically.
          </p>
          <button
            type="button"
            onClick={() => navigate('/login', true)}
            className="nb-btn nb-btn-primary w-full"
          >
            Return to Sign In
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="reset-password" className="nb-label">
              New Password
            </label>
            <div className="relative">
              <input
                id="reset-password"
                type={showPass ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter a new password"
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
            <label htmlFor="reset-confirm" className="nb-label">
              Confirm New Password
            </label>
            <input
              id="reset-confirm"
              type={showPass ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your new password"
              className={`nb-input ${errors.confirmPassword ? 'nb-input-error' : ''}`}
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs font-bold text-[var(--td-danger)]" role="alert">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          <button type="submit" className="nb-btn nb-btn-primary w-full">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span>Update Password</span>
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
