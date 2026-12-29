import type { TicketCategory, TicketPriority, User } from '../types';
import { TICKET_CATEGORIES, TICKET_PRIORITIES } from '../types';
import type { ValidationErrors } from '../utils/validation';

export interface TicketFormValues {
  title: string;
  description: string;
  category: TicketCategory | '';
  priority: TicketPriority;
  assignedToId: string;
}

export function TicketFormFields({
  values,
  errors,
  agents,
  canAssign,
  disabled,
  onChange,
}: {
  values: TicketFormValues;
  errors: ValidationErrors<'title' | 'description' | 'category' | 'priority'>;
  agents: User[];
  canAssign: boolean;
  disabled?: boolean;
  onChange: (next: TicketFormValues) => void;
}) {
  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="ticket-title" className="nb-label">
          Ticket Title <span className="text-[var(--td-danger)]">*</span>
        </label>
        <input
          id="ticket-title"
          type="text"
          value={values.title}
          disabled={disabled}
          maxLength={140}
          placeholder="Concise summary of the issue or request"
          onChange={(e) => onChange({ ...values, title: e.target.value })}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? 'ticket-title-err' : undefined}
          className={`nb-input ${errors.title ? 'nb-input-error' : ''}`}
        />
        <div className="flex justify-between gap-2 mt-1">
          {errors.title ? (
            <p id="ticket-title-err" className="text-xs font-bold text-[var(--td-danger)]" role="alert">
              {errors.title}
            </p>
          ) : (
            <span className="text-xs text-[var(--td-ink-muted)]">
              Include the affected system or location.
            </span>
          )}
          <span className="font-mono text-[11px] text-[var(--td-ink-muted)] tabular-nums shrink-0">
            {values.title.length}/140
          </span>
        </div>
      </div>

      <div>
        <label htmlFor="ticket-desc" className="nb-label">
          Description <span className="text-[var(--td-danger)]">*</span>
        </label>
        <textarea
          id="ticket-desc"
          rows={5}
          value={values.description}
          disabled={disabled}
          placeholder="Steps to reproduce, error messages, affected users, and urgency context..."
          onChange={(e) => onChange({ ...values, description: e.target.value })}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={errors.description ? 'ticket-desc-err' : undefined}
          className={`nb-input resize-y ${errors.description ? 'nb-input-error' : ''}`}
        />
        {errors.description && (
          <p id="ticket-desc-err" className="mt-1 text-xs font-bold text-[var(--td-danger)]" role="alert">
            {errors.description}
          </p>
        )}
      </div>

      <div className={`grid gap-4 ${canAssign ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
        <div>
          <label htmlFor="ticket-category" className="nb-label">
            Category <span className="text-[var(--td-danger)]">*</span>
          </label>
          <select
            id="ticket-category"
            value={values.category}
            disabled={disabled}
            onChange={(e) =>
              onChange({ ...values, category: e.target.value as TicketCategory | '' })
            }
            aria-invalid={Boolean(errors.category)}
            className={`nb-input ${errors.category ? 'nb-input-error' : ''}`}
          >
            <option value="">Select category</option>
            {TICKET_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {errors.category && (
            <p className="mt-1 text-xs font-bold text-[var(--td-danger)]" role="alert">
              {errors.category}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="ticket-priority" className="nb-label">
            Priority <span className="text-[var(--td-danger)]">*</span>
          </label>
          <select
            id="ticket-priority"
            value={values.priority}
            disabled={disabled}
            onChange={(e) =>
              onChange({ ...values, priority: e.target.value as TicketPriority })
            }
            aria-invalid={Boolean(errors.priority)}
            className={`nb-input ${errors.priority ? 'nb-input-error' : ''}`}
          >
            {TICKET_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          {errors.priority && (
            <p className="mt-1 text-xs font-bold text-[var(--td-danger)]" role="alert">
              {errors.priority}
            </p>
          )}
        </div>

        {canAssign && (
          <div>
            <label htmlFor="ticket-assignee" className="nb-label">
              Assign Agent
            </label>
            <select
              id="ticket-assignee"
              value={values.assignedToId}
              disabled={disabled}
              onChange={(e) => onChange({ ...values, assignedToId: e.target.value })}
              className="nb-input"
            >
              <option value="">Unassigned</option>
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.fullName}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
}
