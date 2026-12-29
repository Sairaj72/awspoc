import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  Archive,
  CheckCircle2,
  CircleDot,
  Clock,
  Flame,
  Inbox,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import {
  CategoryDistributionChart,
  PriorityDistributionChart,
  StatCard,
  StatusDistributionChart,
} from '../components/Charts';
import { EmptyState, ErrorState, SkeletonTable } from '../components/EmptyAndErrorStates';
import { TicketTable } from '../components/TicketTable';
import { useApp } from '../context/AppContext';
import { navigate } from '../router';
import { formatTodayHeading } from '../utils/formatting';
import { canDeleteTicket, canViewAllTickets } from '../utils/permissions';
import {
  computeDashboardSummary,
  countByCategory,
  countByPriority,
  countByStatus,
  filterByDateRange,
  sortTickets,
} from '../utils/ticketLogic';

export function DashboardPage() {
  const { currentUser, tickets, isLoadingTickets, refreshTickets, deleteTicket, confirm, addToast, apiError } =
    useApp();
  const [dateRange, setDateRange] = useState<'ALL' | '7D' | '30D' | '90D'>('ALL');
  const [refreshError, setRefreshError] = useState<string | null>(null);

  if (!currentUser) return null;

  // Scope dashboard metrics by user role so each role sees meaningful real data
  const scopedTickets = useMemo(() => {
    const roleFiltered =
      currentUser.role === 'ADMIN'
        ? tickets
        : currentUser.role === 'SUPPORT_AGENT'
          ? tickets.filter(
              (t) => t.assignedToId === currentUser.id || t.requesterId === currentUser.id
            )
          : tickets.filter((t) => t.requesterId === currentUser.id);
    return filterByDateRange(roleFiltered, dateRange);
  }, [currentUser, dateRange, tickets]);

  const summary = useMemo(() => computeDashboardSummary(scopedTickets), [scopedTickets]);
  const statusData = useMemo(() => countByStatus(scopedTickets), [scopedTickets]);
  const priorityData = useMemo(() => countByPriority(scopedTickets), [scopedTickets]);
  const categoryData = useMemo(() => countByCategory(scopedTickets), [scopedTickets]);
  const recentTickets = useMemo(
    () => sortTickets(scopedTickets, { field: 'createdAt', direction: 'desc' }).slice(0, 6),
    [scopedTickets]
  );

  const handleRefresh = async () => {
    setRefreshError(null);
    try {
      await refreshTickets();
      addToast({ type: 'success', title: 'Dashboard refreshed' });
    } catch (err) {
      setRefreshError(err instanceof Error ? err.message : 'Unable to refresh dashboard.');
    }
  };

  const handleDelete = async (ticket: { id: string; ticketNumber: string; title: string }) => {
    const ok = await confirm({
      title: `Delete ${ticket.ticketNumber}?`,
      message: `This will permanently remove "${ticket.title}" from your queue.`,
      confirmLabel: 'Delete Ticket',
      tone: 'danger',
    });
    if (!ok) return;
    await deleteTicket(ticket.id);
    addToast({ type: 'success', title: `${ticket.ticketNumber} deleted` });
  };

  const activeError = refreshError || apiError;
  const ticketsDestination = canViewAllTickets(currentUser.role)
    ? '/tickets'
    : currentUser.role === 'SUPPORT_AGENT'
      ? '/assigned-tickets'
      : '/my-tickets';

  return (
    <AppShell
      currentPath="/dashboard"
      breadcrumbs={[{ label: 'Dashboard' }]}
    >
      <div className="space-y-6">
        {/* Header Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold text-[var(--td-ink-muted)]">
              {formatTodayHeading()}
            </p>
            <h1 className="mt-1 text-3xl sm:text-4xl font-extrabold text-[var(--td-ink)] leading-tight">
              Welcome back, {currentUser.fullName.split(' ')[0]}
            </h1>
            <p className="mt-1 text-sm text-[var(--td-ink-secondary)]">
              Track open requests, priority queues, and resolution progress across your workspace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <select
              aria-label="Filter dashboard by date range"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as 'ALL' | '7D' | '30D' | '90D')}
              className="nb-input py-2 px-3 text-sm w-auto min-h-[40px] font-semibold"
            >
              <option value="ALL">All Time</option>
              <option value="7D">Last 7 Days</option>
              <option value="30D">Last 30 Days</option>
              <option value="90D">Last 90 Days</option>
            </select>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoadingTickets}
              className="nb-btn nb-btn-secondary"
            >
              <RefreshCw
                className={`h-4 w-4 ${isLoadingTickets ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/tickets/create')}
              className="nb-btn nb-btn-primary"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create Ticket</span>
            </button>
          </div>
        </div>

        {activeError && (
          <ErrorState
            title="Could not refresh dashboard"
            description={activeError}
            onRetry={handleRefresh}
          />
        )}

        {/* KPI Cards Row (All 7 Required Counts) */}
        <section
          aria-label="Ticket statistics"
          className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-7 gap-3.5"
        >
          <StatCard
            label="Total Tickets"
            value={summary.total}
            icon={<Inbox className="h-4 w-4" />}
            accentColor="#FFFFFF"
            onClick={() => navigate(ticketsDestination)}
          />
          <StatCard
            label="Open"
            value={summary.open}
            icon={<CircleDot className="h-4 w-4" />}
            accentColor="#FFE14D"
            onClick={() => navigate(ticketsDestination)}
          />
          <StatCard
            label="In Progress"
            value={summary.inProgress}
            icon={<Clock className="h-4 w-4" />}
            accentColor="#93D5FF"
            onClick={() => navigate(ticketsDestination)}
          />
          <StatCard
            label="Resolved"
            value={summary.resolved}
            icon={<CheckCircle2 className="h-4 w-4" />}
            accentColor="#B8F36A"
            onClick={() => navigate(ticketsDestination)}
          />
          <StatCard
            label="Closed"
            value={summary.closed}
            icon={<Archive className="h-4 w-4" />}
            accentColor="#E5E0D4"
            onClick={() => navigate(ticketsDestination)}
          />
          <StatCard
            label="Critical"
            value={summary.critical}
            icon={<AlertOctagon className="h-4 w-4" />}
            accentColor="#FF8A80"
            onClick={() => navigate(ticketsDestination)}
          />
          <StatCard
            label="High Priority"
            value={summary.highPriority}
            icon={<Flame className="h-4 w-4" />}
            accentColor="#FF9E6D"
            onClick={() => navigate(ticketsDestination)}
          />
        </section>

        {/* Charts Row */}
        <section
          aria-label="Ticket distribution charts"
          className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch"
        >
          <StatusDistributionChart data={statusData} />
          <PriorityDistributionChart data={priorityData} />
          <CategoryDistributionChart data={categoryData} />
        </section>

        {/* Recent Tickets Section */}
        <section aria-label="Recent tickets" className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-[var(--td-ink)]">Recent Tickets</h2>
              <p className="text-xs text-[var(--td-ink-muted)] mt-0.5">
                Latest activity in your visible queue ({scopedTickets.length} total)
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(ticketsDestination)}
              className="nb-btn nb-btn-secondary nb-btn-sm"
            >
              View All
            </button>
          </div>

          {isLoadingTickets ? (
            <SkeletonTable rows={4} />
          ) : recentTickets.length === 0 ? (
            <EmptyState
              title="No tickets match this timeframe"
              description="Try expanding the date range filter or raise a new support ticket."
              action={
                <button
                  type="button"
                  onClick={() => navigate('/tickets/create')}
                  className="nb-btn nb-btn-primary"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Create Ticket</span>
                </button>
              }
            />
          ) : (
            <TicketTable
              tickets={recentTickets}
              currentUser={currentUser}
              onDelete={canDeleteTicket(currentUser) ? handleDelete : undefined}
              showUpdated={false}
            />
          )}
        </section>
      </div>
    </AppShell>
  );
}
