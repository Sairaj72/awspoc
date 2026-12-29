import React, { useState } from 'react';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { EmptyState } from '../components/EmptyAndErrorStates';
import { TicketFormFields, type TicketFormValues } from '../components/TicketFormFields';
import { useApp } from '../context/AppContext';
import { navigate } from '../router';
import { canAssignTickets, canEditTicket } from '../utils/permissions';
import { validateTicketForm, type ValidationErrors } from '../utils/validation';
import { AccessDeniedPage } from './ErrorPages';

export function EditTicketPage({ ticketId }: { ticketId: string }) {
  const { currentUser, tickets, agents, updateTicket, addToast } = useApp();
  const ticket = tickets.find((t) => t.id === ticketId);

  const [values, setValues] = useState<TicketFormValues>(() => ({
    title: ticket?.title || '',
    description: ticket?.description || '',
    category: ticket?.category || '',
    priority: ticket?.priority || 'MEDIUM',
    assignedToId: ticket?.assignedToId || '',
  }));
  const [errors, setErrors] = useState<
    ValidationErrors<'title' | 'description' | 'category' | 'priority'>
  >({});
  const [submitting, setSubmitting] = useState(false);

  if (!currentUser) return null;

  if (!ticket) {
    return (
      <AppShell
        currentPath={`/tickets/${ticketId}/edit`}
        breadcrumbs={[
          { label: 'Tickets', path: '/dashboard' },
          { label: 'Not Found' },
        ]}
      >
        <EmptyState
          title="Ticket not found"
          description="The ticket you are trying to edit does not exist or has been deleted."
          action={
            <button type="button" onClick={() => navigate('/dashboard')} className="nb-btn nb-btn-primary">
              Back to Dashboard
            </button>
          }
        />
      </AppShell>
    );
  }

  if (!canEditTicket(currentUser, ticket)) {
    return <AccessDeniedPage />;
  }

  const canAssign = canAssignTickets(currentUser.role);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const validation = validateTicketForm(values);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    try {
      await updateTicket(ticket.id, {
        title: values.title,
        description: values.description,
        category: values.category as Exclude<TicketFormValues['category'], ''>,
        priority: values.priority,
        assignedToId: canAssign ? values.assignedToId || null : ticket.assignedToId,
      });
      addToast({ type: 'success', title: `${ticket.ticketNumber} updated` });
      navigate(`/tickets/${encodeURIComponent(ticket.id)}`, true);
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Unable to save changes.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      currentPath={`/tickets/${ticket.id}/edit`}
      breadcrumbs={[
        { label: 'Dashboard', path: '/dashboard' },
        { label: ticket.ticketNumber, path: `/tickets/${encodeURIComponent(ticket.id)}` },
        { label: 'Edit' },
      ]}
    >
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-bold text-[var(--td-cobalt)]">
              {ticket.ticketNumber}
            </p>
            <h1 className="text-3xl font-extrabold text-[var(--td-ink)] leading-tight">
              Edit Ticket
            </h1>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/tickets/${encodeURIComponent(ticket.id)}`)}
            className="nb-btn nb-btn-secondary nb-btn-sm shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Ticket</span>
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

          <div className="flex items-center justify-end gap-3 pt-4 border-t-2 border-[var(--td-border)]">
            <button
              type="button"
              disabled={submitting}
              onClick={() => navigate(`/tickets/${encodeURIComponent(ticket.id)}`)}
              className="nb-btn nb-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="nb-btn nb-btn-primary">
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{submitting ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
