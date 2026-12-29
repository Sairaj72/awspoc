import React, { useState } from 'react';
import { ArrowLeft, Loader2, Plus } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { FileUploader, type SelectedFileItem } from '../components/FileUploader';
import { TicketFormFields, type TicketFormValues } from '../components/TicketFormFields';
import { useApp } from '../context/AppContext';
import { navigate } from '../router';
import { canAssignTickets } from '../utils/permissions';
import { validateTicketForm, type ValidationErrors } from '../utils/validation';

export function CreateTicketPage() {
  const { currentUser, agents, createTicket, addToast, mode } = useApp();
  const [values, setValues] = useState<TicketFormValues>({
    title: '',
    description: '',
    category: '',
    priority: 'MEDIUM',
    assignedToId: '',
  });
  const [files, setFiles] = useState<SelectedFileItem[]>([]);
  const [errors, setErrors] = useState<
    ValidationErrors<'title' | 'description' | 'category' | 'priority'>
  >({});
  const [submitting, setSubmitting] = useState(false);

  if (!currentUser) return null;

  const canAssign = canAssignTickets(currentUser.role);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const validation = validateTicketForm(values);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    try {
      const pendingFiles = await Promise.all(
        files.map(async (f) => {
          if (!f.file.type.startsWith('image/')) return { file: f.file };
          const dataUrl = await new Promise<string | undefined>((resolve) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve(typeof reader.result === 'string' ? reader.result : undefined);
            reader.onerror = () => resolve(undefined);
            reader.readAsDataURL(f.file);
          });
          return { file: f.file, previewUrl: dataUrl };
        })
      );

      const created = await createTicket({
        title: values.title,
        description: values.description,
        category: values.category as Exclude<TicketFormValues['category'], ''>,
        priority: values.priority,
        assignedToId: canAssign && values.assignedToId ? values.assignedToId : null,
        pendingFiles,
      });

      addToast({
        type: 'success',
        title: `Created ${created.ticketNumber}`,
        description: 'Your support ticket has been logged with status Open.',
      });
      navigate(`/tickets/${encodeURIComponent(created.id)}`, true);
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Could not create ticket',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      currentPath="/tickets/create"
      breadcrumbs={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Create Ticket' },
      ]}
    >
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--td-ink)] leading-tight">
              Create Ticket
            </h1>
            <p className="mt-1 text-sm text-[var(--td-ink-secondary)]">
              Provide clear details so the IT support team can triage and resolve your request.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="nb-btn nb-btn-secondary nb-btn-sm shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="nb-card p-5 sm:p-8 space-y-6">
          <TicketFormFields
            values={values}
            errors={errors}
            agents={agents}
            canAssign={canAssign}
            disabled={submitting}
            onChange={setValues}
          />

          <div className="pt-4 border-t-2 border-[var(--td-border)]">
            <p className="nb-label mb-2">Attachments (Optional)</p>
            <FileUploader
              files={files}
              onChange={setFiles}
              disabled={submitting}
              modeLabel={
                mode === 'api'
                  ? 'Direct S3 presigned upload'
                  : 'Stored locally in demo mode'
              }
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t-2 border-[var(--td-border)]">
            <p className="font-mono text-xs text-[var(--td-ink-muted)]">
              Default status: <strong>OPEN</strong>
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => navigate('/dashboard')}
                className="nb-btn nb-btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="nb-btn nb-btn-primary">
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{submitting ? 'Creating...' : 'Create Ticket'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
