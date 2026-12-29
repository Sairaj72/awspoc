import React, { useState } from 'react';
import { Pencil, Save, X } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { Avatar } from '../components/Avatar';
import { useApp } from '../context/AppContext';
import { formatDate } from '../utils/formatting';
import { ROLE_LABELS } from '../utils/permissions';
import { validateProfileForm, type ValidationErrors } from '../utils/validation';

export function ProfilePage() {
  const { currentUser, tickets, updateProfile, addToast } = useApp();
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [department, setDepartment] = useState(currentUser?.department || '');
  const [jobTitle, setJobTitle] = useState(currentUser?.jobTitle || '');
  const [errors, setErrors] = useState<
    ValidationErrors<'fullName' | 'department' | 'jobTitle'>
  >({});

  if (!currentUser) return null;

  const createdCount = tickets.filter((t) => t.requesterId === currentUser.id).length;
  const assignedCount = tickets.filter((t) => t.assignedToId === currentUser.id).length;

  const startEdit = () => {
    setFullName(currentUser.fullName);
    setDepartment(currentUser.department);
    setJobTitle(currentUser.jobTitle);
    setErrors({});
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateProfileForm({ fullName, department, jobTitle });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    try {
      await updateProfile({ fullName, department, jobTitle });
      setEditing(false);
      addToast({ type: 'success', title: 'Profile updated' });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Could not update profile',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  return (
    <AppShell
      currentPath="/profile"
      breadcrumbs={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Profile' },
      ]}
    >
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--td-ink)]">Profile</h1>
            <p className="mt-1 text-sm text-[var(--td-ink-secondary)]">
              Manage your personal workspace identity and contact information.
            </p>
          </div>
          {!editing && (
            <button type="button" onClick={startEdit} className="nb-btn nb-btn-accent">
              <Pencil className="h-4 w-4" aria-hidden="true" />
              <span>Edit Profile</span>
            </button>
          )}
        </div>

        <section className="nb-card p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b-2 border-[var(--td-border)]">
            <Avatar name={currentUser.fullName} src={currentUser.avatarUrl} size="lg" />
            <div className="min-w-0 flex-1 space-y-1">
              <h2 className="text-2xl font-extrabold text-[var(--td-ink)] truncate">
                {currentUser.fullName}
              </h2>
              <p className="text-sm text-[var(--td-ink-secondary)]">{currentUser.email}</p>
              <p className="font-mono text-xs text-[var(--td-ink-muted)]">
                {ROLE_LABELS[currentUser.role]} · Member since {formatDate(currentUser.createdAt)}
              </p>
            </div>
          </div>

          {editing ? (
            <form onSubmit={handleSave} noValidate className="space-y-4">
              <div>
                <label htmlFor="profile-name" className="nb-label">
                  Full Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={`nb-input ${errors.fullName ? 'nb-input-error' : ''}`}
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs font-bold text-[var(--td-danger)]" role="alert">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="profile-dept" className="nb-label">
                    Department
                  </label>
                  <input
                    id="profile-dept"
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className={`nb-input ${errors.department ? 'nb-input-error' : ''}`}
                  />
                  {errors.department && (
                    <p className="mt-1 text-xs font-bold text-[var(--td-danger)]" role="alert">
                      {errors.department}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="profile-title" className="nb-label">
                    Job Title
                  </label>
                  <input
                    id="profile-title"
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    className={`nb-input ${errors.jobTitle ? 'nb-input-error' : ''}`}
                  />
                  {errors.jobTitle && (
                    <p className="mt-1 text-xs font-bold text-[var(--td-danger)]" role="alert">
                      {errors.jobTitle}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t-2 border-[var(--td-border)]">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="nb-btn nb-btn-secondary"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  <span>Cancel</span>
                </button>
                <button type="submit" className="nb-btn nb-btn-primary">
                  <Save className="h-4 w-4" aria-hidden="true" />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          ) : (
            <dl className="grid sm:grid-cols-2 gap-5 text-sm">
              <div>
                <dt className="font-mono text-xs font-bold text-[var(--td-ink-muted)] uppercase">
                  Department
                </dt>
                <dd className="mt-1 font-semibold text-[var(--td-ink)]">
                  {currentUser.department}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-xs font-bold text-[var(--td-ink-muted)] uppercase">
                  Job Title
                </dt>
                <dd className="mt-1 font-semibold text-[var(--td-ink)]">
                  {currentUser.jobTitle}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-xs font-bold text-[var(--td-ink-muted)] uppercase">
                  Tickets Created
                </dt>
                <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                  {createdCount}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-xs font-bold text-[var(--td-ink-muted)] uppercase">
                  Tickets Assigned
                </dt>
                <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                  {assignedCount}
                </dd>
              </div>
            </dl>
          )}
        </section>
      </div>
    </AppShell>
  );
}
