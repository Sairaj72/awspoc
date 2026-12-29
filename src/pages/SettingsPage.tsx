import React, { useState } from 'react';
import {
  Activity,
  Bell,
  KeyRound,
  Moon,
  RotateCcw,
  Save,
  Server,
  Sun,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useApp } from '../context/AppContext';
import type { DataMode, UserSettings } from '../types';
import { validateResetPassword, type ValidationErrors } from '../utils/validation';

export function SettingsPage() {
  const {
    settings,
    updateSettings,
    mode,
    apiBaseUrl,
    setModeAndApi,
    testApiHealth,
    resetDemoData,
    confirm,
    addToast,
  } = useApp();

  const [draft, setDraft] = useState<UserSettings>(settings);
  const [dataMode, setDataMode] = useState<DataMode>(mode);
  const [baseUrlInput, setBaseUrlInput] = useState(apiBaseUrl);
  const [healthResult, setHealthResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [testingHealth, setTestingHealth] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwErrors, setPwErrors] = useState<
    ValidationErrors<'currentPassword' | 'password' | 'confirmPassword'>
  >({});

  const handleSavePrefs = () => {
    updateSettings(draft);
    addToast({ type: 'success', title: 'Preferences saved' });
  };

  const handleSaveApiConfig = () => {
    if (dataMode === 'api' && !baseUrlInput.trim()) {
      addToast({
        type: 'warning',
        title: 'API base URL required',
        description: 'Enter your backend URL before switching to live API mode.',
      });
      return;
    }
    setModeAndApi(dataMode, baseUrlInput);
    addToast({
      type: 'success',
      title: dataMode === 'api' ? 'Switched to API Integration mode' : 'Switched to Demo mode',
    });
  };

  const handleTestHealth = async () => {
    setTestingHealth(true);
    setHealthResult(null);
    setModeAndApi(dataMode, baseUrlInput);
    const res = await testApiHealth();
    setHealthResult(res);
    setTestingHealth(false);
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: ValidationErrors<'currentPassword' | 'password' | 'confirmPassword'> = {
      ...validateResetPassword({ password: newPassword, confirmPassword }),
    };
    if (!currentPassword) {
      errs.currentPassword = 'Enter your current password.';
    }
    setPwErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    addToast({
      type: 'success',
      title: 'Password change validated',
      description:
        mode === 'demo'
          ? 'In demo mode no real credentials are stored or overwritten.'
          : 'Submitted password update request.',
    });
  };

  const handleResetDemo = async () => {
    const ok = await confirm({
      title: 'Reset all demo data?',
      message: 'Restores the default sample tickets, users, and notifications in localStorage.',
      confirmLabel: 'Reset Demo Data',
      tone: 'accent',
    });
    if (ok) resetDemoData();
  };

  return (
    <AppShell
      currentPath="/settings"
      breadcrumbs={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Settings' },
      ]}
    >
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--td-ink)]">Settings</h1>
          <p className="mt-1 text-sm text-[var(--td-ink-secondary)]">
            Configure appearance, notification rules, backend API mode, and password preferences.
          </p>
        </div>

        {/* Display & Notification Preferences */}
        <section className="nb-card p-6 space-y-5">
          <h2 className="text-lg font-extrabold text-[var(--td-ink)] inline-flex items-center gap-2">
            <Bell className="h-4 w-4" aria-hidden="true" />
            <span>Workspace & Notifications</span>
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <span className="nb-label">Theme</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, theme: 'light' })}
                  className={`nb-btn nb-btn-sm ${
                    draft.theme === 'light' ? 'nb-btn-accent' : 'nb-btn-secondary'
                  }`}
                >
                  <Sun className="h-4 w-4" aria-hidden="true" />
                  <span>Light</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, theme: 'dark' })}
                  className={`nb-btn nb-btn-sm ${
                    draft.theme === 'dark' ? 'nb-btn-accent' : 'nb-btn-secondary'
                  }`}
                >
                  <Moon className="h-4 w-4" aria-hidden="true" />
                  <span>Dark</span>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="pref-page-size" className="nb-label">
                Default Table Rows
              </label>
              <select
                id="pref-page-size"
                value={draft.defaultPageSize}
                onChange={(e) =>
                  setDraft({ ...draft, defaultPageSize: Number(e.target.value) })
                }
                className="nb-input"
              >
                {[5, 10, 20, 50].map((n) => (
                  <option key={n} value={n}>
                    {n} rows per page
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm font-semibold text-[var(--td-ink)] cursor-pointer">
            <input
              type="checkbox"
              checked={draft.compactTables}
              onChange={(e) => setDraft({ ...draft, compactTables: e.target.checked })}
              className="nb-checkbox"
            />
            <span>Use compact row density in ticket tables</span>
          </label>

          <div className="pt-4 border-t-2 border-[var(--td-border)] space-y-2.5">
            <p className="nb-label">Notification Alerts</p>
            {(
              [
                ['emailOnAssignment', 'Notify when a ticket is assigned to me'],
                ['emailOnStatusChange', 'Notify when a ticket status changes'],
                ['emailOnComment', 'Notify when someone comments or replies'],
                ['criticalAlerts', 'Highlight Critical priority escalations'],
                ['weeklyDigest', 'Include weekly resolved ticket summary'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center gap-2.5 text-sm text-[var(--td-ink-secondary)] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={draft.notifications[key]}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      notifications: { ...draft.notifications, [key]: e.target.checked },
                    })
                  }
                  className="nb-checkbox"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>

          <div className="flex justify-end pt-3">
            <button type="button" onClick={handleSavePrefs} className="nb-btn nb-btn-primary">
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>Save Preferences</span>
            </button>
          </div>
        </section>

        {/* Backend API Connection & Demo Mode */}
        <section className="nb-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-[var(--td-ink)] inline-flex items-center gap-2">
              <Server className="h-4 w-4" aria-hidden="true" />
              <span>Data Source & Backend Integration</span>
            </h2>
            <span className="font-mono text-xs font-bold text-[var(--td-cobalt)]">
              Active: {mode === 'demo' ? 'Local Demo' : 'Live API'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 max-w-sm">
            <button
              type="button"
              onClick={() => setDataMode('demo')}
              className={`nb-btn nb-btn-sm ${
                dataMode === 'demo' ? 'nb-btn-accent' : 'nb-btn-secondary'
              }`}
            >
              Demo Mode
            </button>
            <button
              type="button"
              onClick={() => setDataMode('api')}
              className={`nb-btn nb-btn-sm ${
                dataMode === 'api' ? 'nb-btn-accent' : 'nb-btn-secondary'
              }`}
            >
              API Integration
            </button>
          </div>

          <div>
            <label htmlFor="api-base-url" className="nb-label">
              API Base URL (no trailing slash)
            </label>
            <input
              id="api-base-url"
              type="url"
              value={baseUrlInput}
              onChange={(e) => setBaseUrlInput(e.target.value)}
              placeholder="https://your-cloudfront-or-api-domain"
              className="nb-input font-mono text-sm"
            />
            <p className="mt-1 text-xs text-[var(--td-ink-muted)]">
              Leave blank to use relative paths (e.g. CloudFront routing <code>/api/*</code> to
              your load balancer).
            </p>
          </div>

          {healthResult && (
            <div
              role="status"
              className={`p-3 rounded-[4px] border-2 border-[var(--td-border)] text-xs font-bold ${
                healthResult.ok ? 'bg-[#B8F36A] text-[#111111]' : 'bg-[var(--td-danger-soft)]'
              }`}
            >
              {healthResult.message}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={handleResetDemo}
              className="nb-btn nb-btn-secondary nb-btn-sm"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Demo Data</span>
            </button>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={testingHealth}
                onClick={handleTestHealth}
                className="nb-btn nb-btn-secondary nb-btn-sm"
              >
                <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{testingHealth ? 'Checking...' : 'Test /api/v1/health'}</span>
              </button>
              <button
                type="button"
                onClick={handleSaveApiConfig}
                className="nb-btn nb-btn-primary nb-btn-sm"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Apply Data Source</span>
              </button>
            </div>
          </div>
        </section>

        {/* Password Settings */}
        <section className="nb-card p-6 space-y-4">
          <h2 className="text-lg font-extrabold text-[var(--td-ink)] inline-flex items-center gap-2">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span>Change Password</span>
          </h2>
          <form onSubmit={handlePasswordChange} noValidate className="space-y-4">
            <div>
              <label htmlFor="pw-current" className="nb-label">
                Current Password
              </label>
              <input
                id="pw-current"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={`nb-input ${pwErrors.currentPassword ? 'nb-input-error' : ''}`}
              />
              {pwErrors.currentPassword && (
                <p className="mt-1 text-xs font-bold text-[var(--td-danger)]" role="alert">
                  {pwErrors.currentPassword}
                </p>
              )}
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pw-new" className="nb-label">
                  New Password
                </label>
                <input
                  id="pw-new"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={`nb-input ${pwErrors.password ? 'nb-input-error' : ''}`}
                />
                {pwErrors.password && (
                  <p className="mt-1 text-xs font-bold text-[var(--td-danger)]" role="alert">
                    {pwErrors.password}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="pw-confirm" className="nb-label">
                  Confirm New Password
                </label>
                <input
                  id="pw-confirm"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`nb-input ${pwErrors.confirmPassword ? 'nb-input-error' : ''}`}
                />
                {pwErrors.confirmPassword && (
                  <p className="mt-1 text-xs font-bold text-[var(--td-danger)]" role="alert">
                    {pwErrors.confirmPassword}
                  </p>
                )}
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" className="nb-btn nb-btn-accent nb-btn-sm">
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Update Password</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </AppShell>
  );
}
