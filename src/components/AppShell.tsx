import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  Ticket as TicketIcon,
  TicketCheck,
  User as UserIcon,
  UserCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { navigate } from '../router';
import { canViewAllTickets, canViewAssignedTickets, ROLE_LABELS } from '../utils/permissions';
import { Avatar } from './Avatar';

interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  visible: boolean;
  badge?: number;
}

export interface BreadcrumbItem {
  label: string;
  path?: string;
}

export function AppShell({
  currentPath,
  breadcrumbs,
  children,
}: {
  currentPath: string;
  breadcrumbs: BreadcrumbItem[];
  children: React.ReactNode;
}) {
  const { currentUser, logout, unreadCount, mode } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  if (!currentUser) return null;

  const navItems: NavItem[] = [
    {
      label: 'Dashboard',
      path: '/dashboard',
      icon: LayoutDashboard,
      visible: true,
    },
    {
      label: 'All Tickets',
      path: '/tickets',
      icon: FolderKanban,
      visible: canViewAllTickets(currentUser.role),
    },
    {
      label: 'My Tickets',
      path: '/my-tickets',
      icon: TicketIcon,
      visible: true,
    },
    {
      label: 'Assigned Tickets',
      path: '/assigned-tickets',
      icon: UserCheck,
      visible: canViewAssignedTickets(currentUser.role),
    },
    {
      label: 'Create Ticket',
      path: '/tickets/create',
      icon: Plus,
      visible: true,
    },
  ];

  const accountItems: NavItem[] = [
    {
      label: 'Notifications',
      path: '/notifications',
      icon: Bell,
      visible: true,
      badge: unreadCount,
    },
    {
      label: 'Profile',
      path: '/profile',
      icon: UserIcon,
      visible: true,
    },
    {
      label: 'Settings',
      path: '/settings',
      icon: Settings,
      visible: true,
    },
  ];

  const handleNav = (path: string) => {
    setDrawerOpen(false);
    setMenuOpen(false);
    navigate(path);
  };

  const handleSignOut = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/login', true);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[var(--td-surface)] text-[var(--td-ink)]">
      {/* Brand Lockup */}
      <div className="h-16 px-4 flex items-center justify-between border-b-[2.5px] border-[var(--td-border)] shrink-0">
        <button
          type="button"
          onClick={() => handleNav('/dashboard')}
          className="inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap"
        >
          <span
            className="h-9 w-9 rounded-[4px] bg-[#FFE14D] border-2 border-[var(--td-border)] shadow-[2px_2px_0px_var(--td-border)] flex items-center justify-center text-[#111111] shrink-0"
            aria-hidden="true"
          >
            <TicketCheck className="h-5 w-5" />
          </span>
          <span className="font-display text-xl font-extrabold tracking-tight">TicketDesk</span>
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden nb-btn nb-btn-secondary nb-btn-sm nb-btn-icon"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Main navigation">
        <div className="space-y-1.5">
          <p className="px-2.5 font-mono text-[11px] font-bold text-[var(--td-ink-muted)] uppercase tracking-wider">
            Workspace
          </p>
          {navItems
            .filter((item) => item.visible)
            .map((item) => {
              const Icon = item.icon;
              const active =
                currentPath === item.path ||
                (item.path === '/tickets' &&
                  currentPath.startsWith('/tickets/') &&
                  currentPath !== '/tickets/create');
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNav(item.path)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[4px] text-sm font-display font-bold transition-all cursor-pointer whitespace-nowrap border-2 ${
                    active
                      ? 'bg-[#FFE14D] text-[#111111] border-[var(--td-border)] shadow-[3px_3px_0px_var(--td-border)]'
                      : 'border-transparent text-[var(--td-ink-secondary)] hover:bg-[var(--td-surface-muted)] hover:text-[var(--td-ink)]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
        </div>

        <div className="space-y-1.5">
          <p className="px-2.5 font-mono text-[11px] font-bold text-[var(--td-ink-muted)] uppercase tracking-wider">
            Account
          </p>
          {accountItems.map((item) => {
            const Icon = item.icon;
            const active = currentPath === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNav(item.path)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-[4px] text-sm font-display font-bold transition-all cursor-pointer whitespace-nowrap border-2 ${
                  active
                    ? 'bg-[#FFE14D] text-[#111111] border-[var(--td-border)] shadow-[3px_3px_0px_var(--td-border)]'
                    : 'border-transparent text-[var(--td-ink-secondary)] hover:bg-[var(--td-surface-muted)] hover:text-[var(--td-ink)]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-[3px] bg-[#E53935] text-white border border-[var(--td-border)] tabular-nums">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Bottom User Summary & Mode Indicator */}
      <div className="p-3 border-t-[2.5px] border-[var(--td-border)] bg-[var(--td-surface-muted)] space-y-2.5 shrink-0">
        <div className="flex items-center gap-2.5 px-1">
          <Avatar name={currentUser.fullName} src={currentUser.avatarUrl} size="md" />
          <div className="min-w-0 flex-1">
            <p className="font-display font-bold text-sm truncate text-[var(--td-ink)]">
              {currentUser.fullName}
            </p>
            <p className="font-mono text-[11px] text-[var(--td-ink-muted)] truncate">
              {ROLE_LABELS[currentUser.role]} · {mode === 'demo' ? 'Demo Data' : 'Live API'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="nb-btn nb-btn-secondary nb-btn-sm w-full"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--td-canvas)]">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 border-r-[2.5px] border-[var(--td-border)] sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation drawer"
        >
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-[270px] max-w-[85vw] h-full border-r-[3px] border-[var(--td-border)] z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-[var(--td-surface)] border-b-[2.5px] border-[var(--td-border)] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden nb-btn nb-btn-secondary nb-btn-sm nb-btn-icon shrink-0"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <span key={`${crumb.label}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0">
                    {idx > 0 && (
                      <ChevronRight
                        className="h-3.5 w-3.5 text-[var(--td-ink-muted)] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    {crumb.path && !isLast ? (
                      <button
                        type="button"
                        onClick={() => navigate(crumb.path!)}
                        className="text-[var(--td-ink-muted)] hover:text-[var(--td-cobalt)] font-medium truncate cursor-pointer whitespace-nowrap"
                      >
                        {crumb.label}
                      </button>
                    ) : (
                      <span
                        className={`truncate whitespace-nowrap ${
                          isLast
                            ? 'font-display font-bold text-[var(--td-ink)]'
                            : 'text-[var(--td-ink-muted)]'
                        }`}
                      >
                        {crumb.label}
                      </span>
                    )}
                  </span>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
              className="nb-btn nb-btn-secondary nb-btn-sm nb-btn-icon relative"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-[3px] bg-[#E53935] text-white border-[1.5px] border-[var(--td-border)] font-mono text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="User profile menu"
                className="inline-flex items-center gap-2 pl-1 pr-2 py-1 rounded-[4px] border-2 border-[var(--td-border)] bg-[var(--td-surface)] shadow-[2px_2px_0px_var(--td-border)] hover:bg-[var(--td-surface-hover)] cursor-pointer whitespace-nowrap"
              >
                <Avatar name={currentUser.fullName} src={currentUser.avatarUrl} size="sm" />
                <span className="hidden sm:inline font-display text-xs font-bold text-[var(--td-ink)] max-w-[120px] truncate">
                  {currentUser.fullName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-[var(--td-ink-muted)]" aria-hidden="true" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 nb-card p-1.5 bg-[var(--td-surface)] z-40"
                >
                  <div className="px-2.5 py-2 border-b-2 border-[var(--td-border)] mb-1">
                    <p className="font-display font-bold text-sm truncate">{currentUser.fullName}</p>
                    <p className="text-xs text-[var(--td-ink-muted)] truncate">{currentUser.email}</p>
                    <p className="font-mono text-[11px] font-semibold text-[var(--td-cobalt)] mt-0.5">
                      {ROLE_LABELS[currentUser.role]}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleNav('/profile')}
                    className="w-full flex items-center gap-2 px-2.5 py-2 text-sm font-semibold rounded-[3px] hover:bg-[var(--td-yellow)] hover:text-[#111111] cursor-pointer"
                  >
                    <UserIcon className="h-4 w-4" aria-hidden="true" />
                    <span>Profile</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleNav('/settings')}
                    className="w-full flex items-center gap-2 px-2.5 py-2 text-sm font-semibold rounded-[3px] hover:bg-[var(--td-yellow)] hover:text-[#111111] cursor-pointer"
                  >
                    <Settings className="h-4 w-4" aria-hidden="true" />
                    <span>Settings</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2 px-2.5 py-2 text-sm font-semibold text-[var(--td-danger)] rounded-[3px] hover:bg-[var(--td-danger-soft)] cursor-pointer mt-0.5"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
