import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  CircleDot,
  Clock,
  Inbox,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { StatCard } from '../components/Charts';
import { EmptyState, ErrorState, SkeletonTable } from '../components/EmptyAndErrorStates';
import { Pagination } from '../components/Pagination';
import { TicketTable } from '../components/TicketTable';
import { useApp } from '../context/AppContext';
import { navigate } from '../router';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type Ticket,
  type TicketCategory,
  type TicketFilters,
  type TicketPriority,
  type TicketSort,
  type TicketSortField,
  type TicketStatus,
} from '../types';
import { canDeleteTicket } from '../utils/permissions';
import {
  computeDashboardSummary,
  DEFAULT_FILTERS,
  filterTickets,
  paginateItems,
  sortTickets,
} from '../utils/ticketLogic';

interface TicketListViewProps {
  pagePath: string;
  breadcrumbLabel: string;
  title: string;
  description: string;
  baseTickets: Ticket[];
  showAgentFilter?: boolean;
  showRequesterFilter?: boolean;
  hideRequesterColumn?: boolean;
}

export function TicketListView({
  pagePath,
  breadcrumbLabel,
  title,
  description,
  baseTickets,
  showAgentFilter = false,
  showRequesterFilter = false,
  hideRequesterColumn = false,
}: TicketListViewProps) {
  const { currentUser, agents, users, settings, isLoadingTickets, apiError, refreshTickets, deleteTicket, confirm, addToast } =
    useApp();

  const [filters, setFilters] = useState<TicketFilters>(DEFAULT_FILTERS);
  const [sort, setSort] = useState<TicketSort>({ field: 'createdAt', direction: 'desc' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(settings.defaultPageSize || 10);

  if (!currentUser) return null;

  const summary = useMemo(() => computeDashboardSummary(baseTickets), [baseTickets]);

  const filtered = useMemo(() => filterTickets(baseTickets, filters), [baseTickets, filters]);
  const sorted = useMemo(() => sortTickets(filtered, sort), [filtered, sort]);
  const paged = useMemo(() => paginateItems(sorted, page, pageSize), [sorted, page, pageSize]);

  const hasActiveFilters =
    filters.search !== '' ||
    filters.status !== 'ALL' ||
    filters.priority !== 'ALL' ||
    filters.category !== 'ALL' ||
    filters.assignedToId !== 'ALL' ||
    filters.requesterId !== 'ALL' ||
    filters.createdDate !== 'ALL';

  const handleSort = (field: TicketSortField) => {
    setSort((prev) =>
      prev.field === field
        ? { field, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { field, direction: 'desc' }
    );
    setPage(1);
  };

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  };

  const updateFilter = <K extends keyof TicketFilters>(key: K, value: TicketFilters[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handleDelete = async (ticket: Ticket) => {
    const ok = await confirm({
      title: `Delete ${ticket.ticketNumber}?`,
      message: `This will permanently remove "${ticket.title}" and its discussion history.`,
      confirmLabel: 'Delete Ticket',
      tone: 'danger',
    });
    if (!ok) return;
    await deleteTicket(ticket.id);
    addToast({ type: 'success', title: `${ticket.ticketNumber} deleted` });
  };

  return (
    <AppShell currentPath={pagePath} breadcrumbs={[{ label: breadcrumbLabel }]}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--td-ink)] leading-tight">
              {title}
            </h1>
            <p className="mt-1 text-sm text-[var(--td-ink-secondary)]">{description}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/tickets/create')}
            className="nb-btn nb-btn-primary self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Ticket</span>
          </button>
        </div>

        {/* Summary Strip */}
        <section
          aria-label="Queue summary statistics"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3.5"
        >
          <StatCard
            label="Total"
            value={summary.total}
            icon={<Inbox className="h-4 w-4" />}
            accentColor="#FFFFFF"
          />
          <StatCard
            label="Open"
            value={summary.open}
            icon={<CircleDot className="h-4 w-4" />}
            accentColor="#FFE14D"
          />
          <StatCard
            label="In Progress"
            value={summary.inProgress}
            icon={<Clock className="h-4 w-4" />}
            accentColor="#93D5FF"
          />
          <StatCard
            label="Critical"
            value={summary.critical}
            icon={<AlertOctagon className="h-4 w-4" />}
            accentColor="#FF8A80"
          />
        </section>

        {/* Filter & Search Bar */}
        <section className="nb-card-static p-4 space-y-3" aria-label="Search and filter tickets">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1 min-w-0">
              <Search
                className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--td-ink-muted)] pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={filters.search}
                onChange={(e) => updateFilter('search', e.target.value)}
                placeholder="Search by ticket ID, title, description, requester, or agent..."
                aria-label="Search tickets"
                className="nb-input pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <select
                aria-label="Sort tickets"
                value={`${sort.field}:${sort.direction}`}
                onChange={(e) => {
                  const [field, direction] = e.target.value.split(':') as [
                    TicketSortField,
                    'asc' | 'desc',
                  ];
                  setSort({ field, direction });
                }}
                className="nb-input w-auto text-sm font-semibold py-2"
              >
                <option value="createdAt:desc">Newest Created</option>
                <option value="createdAt:asc">Oldest Created</option>
                <option value="updatedAt:desc">Recently Updated</option>
                <option value="priority:desc">Highest Priority</option>
                <option value="status:asc">Status Order</option>
                <option value="ticketNumber:asc">Ticket ID (Asc)</option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="nb-btn nb-btn-accent nb-btn-sm"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <select
              aria-label="Filter by status"
              value={filters.status}
              onChange={(e) => updateFilter('status', e.target.value as TicketStatus | 'ALL')}
              className="nb-input text-xs font-semibold py-2"
            >
              <option value="ALL">All Statuses</option>
              {TICKET_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replace('_', ' ')}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by priority"
              value={filters.priority}
              onChange={(e) => updateFilter('priority', e.target.value as TicketPriority | 'ALL')}
              className="nb-input text-xs font-semibold py-2"
            >
              <option value="ALL">All Priorities</option>
              {TICKET_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by category"
              value={filters.category}
              onChange={(e) => updateFilter('category', e.target.value as TicketCategory | 'ALL')}
              className="nb-input text-xs font-semibold py-2"
            >
              <option value="ALL">All Categories</option>
              {TICKET_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by created date"
              value={filters.createdDate}
              onChange={(e) =>
                updateFilter('createdDate', e.target.value as 'ALL' | '7D' | '30D' | '90D')
              }
              className="nb-input text-xs font-semibold py-2"
            >
              <option value="ALL">Any Date</option>
              <option value="7D">Last 7 Days</option>
              <option value="30D">Last 30 Days</option>
              <option value="90D">Last 90 Days</option>
            </select>

            {showAgentFilter && (
              <select
                aria-label="Filter by assigned agent"
                value={filters.assignedToId}
                onChange={(e) => updateFilter('assignedToId', e.target.value)}
                className="nb-input text-xs font-semibold py-2"
              >
                <option value="ALL">All Agents</option>
                <option value="UNASSIGNED">Unassigned</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.fullName}
                  </option>
                ))}
              </select>
            )}

            {showRequesterFilter && (
              <select
                aria-label="Filter by requester"
                value={filters.requesterId}
                onChange={(e) => updateFilter('requesterId', e.target.value)}
                className="nb-input text-xs font-semibold py-2"
              >
                <option value="ALL">All Requesters</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName}
                  </option>
                ))}
              </select>
            )}
          </div>
        </section>

        {apiError && (
          <ErrorState
            description={apiError}
            onRetry={() => {
              void refreshTickets();
            }}
          />
        )}

        {isLoadingTickets ? (
          <SkeletonTable rows={5} />
        ) : paged.items.length === 0 ? (
          <EmptyState
            title={hasActiveFilters ? 'No matching tickets found' : 'No tickets in this queue yet'}
            description={
              hasActiveFilters
                ? 'Adjust or reset your active search and filter selections to see tickets.'
                : 'Create a new IT support ticket to get started.'
            }
            action={
              hasActiveFilters ? (
                <button type="button" onClick={resetFilters} className="nb-btn nb-btn-accent">
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Reset Filters</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/tickets/create')}
                  className="nb-btn nb-btn-primary"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Create Ticket</span>
                </button>
              )
            }
          />
        ) : (
          <>
            <TicketTable
              tickets={paged.items}
              currentUser={currentUser}
              sort={sort}
              onSort={handleSort}
              onDelete={canDeleteTicket(currentUser) ? handleDelete : undefined}
              compact={settings.compactTables}
              hideRequester={hideRequesterColumn}
            />
            <Pagination
              currentPage={paged.currentPage}
              totalPages={paged.totalPages}
              totalItems={paged.totalItems}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          </>
        )}
      </div>
    </AppShell>
  );
}

export function TicketsPage() {
  const { tickets } = useApp();
  return (
    <TicketListView
      pagePath="/tickets"
      breadcrumbLabel="All Tickets"
      title="All Tickets"
      description="Search, filter, assign, and manage every support request across the organization."
      baseTickets={tickets}
      showAgentFilter
      showRequesterFilter
    />
  );
}

export function MyTicketsPage() {
  const { tickets, currentUser } = useApp();
  const mine = useMemo(
    () => (currentUser ? tickets.filter((t) => t.requesterId === currentUser.id) : []),
    [currentUser, tickets]
  );
  return (
    <TicketListView
      pagePath="/my-tickets"
      breadcrumbLabel="My Tickets"
      title="My Tickets"
      description="Track status updates and discussions for every ticket you have raised."
      baseTickets={mine}
      hideRequesterColumn
    />
  );
}

export function AssignedTicketsPage() {
  const { tickets, currentUser } = useApp();
  const assigned = useMemo(
    () => (currentUser ? tickets.filter((t) => t.assignedToId === currentUser.id) : []),
    [currentUser, tickets]
  );
  return (
    <TicketListView
      pagePath="/assigned-tickets"
      breadcrumbLabel="Assigned Tickets"
      title="Assigned Tickets"
      description="Work through support requests currently assigned to you."
      baseTickets={assigned}
      showRequesterFilter
    />
  );
}
