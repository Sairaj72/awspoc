import React, { useState } from 'react';
import { ArrowLeft, MailCheck, Send } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout';
import { navigate } from '../router';
import { isValidEmail } from '../utils/validation';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Email address is required.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    setError(null);
    setSubmitted(true);
  };

  return (
    <AuthLayout
      title={submitted ? 'Check your inbox' : 'Forgot password'}
      subtitle={
        submitted
          ? 'If an account matches that address, a reset link is on the way.'
          : 'Enter your work email and we will send password reset instructions.'
      }
      footer={
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="inline-flex items-center gap-1.5 font-display font-bold text-[var(--td-cobalt)] hover:underline cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Sign In</span>
        </button>
      }
    >
      {submitted ? (
        <div className="space-y-4 text-center py-2">
          <div className="h-14 w-14 mx-auto rounded-[4px] bg-[#93D5FF] text-[#111111] border-2 border-[var(--td-border)] shadow-[3px_3px_0px_var(--td-border)] flex items-center justify-center">
            <MailCheck className="h-7 w-7" aria-hidden="true" />
          </div>
          <p className="text-sm text-[var(--td-ink-secondary)]">
            Reset instructions prepared for <strong>{email}</strong>. (In demo mode, use the button
            below to preview the reset form.)
          </p>
          <button
            type="button"
            onClick={() => navigate('/reset-password')}
            className="nb-btn nb-btn-accent w-full"
          >
            Open Reset Password Form
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="forgot-email" className="nb-label">
              Email Address
            </label>
            <input
              id="forgot-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className={`nb-input ${error ? 'nb-input-error' : ''}`}
            />
            {error && (
              <p className="mt-1 text-xs font-bold text-[var(--td-danger)]" role="alert">
                {error}
              </p>
            )}
          </div>
          <button type="submit" className="nb-btn nb-btn-primary w-full">
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>Send Reset Link</span>
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
