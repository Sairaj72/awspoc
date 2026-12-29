import { useEffect, useState } from 'react';
import { ConfirmModal } from './components/Modal';
import { ToastContainer } from './components/Toast';
import { AppProvider, useApp } from './context/AppContext';
import { CreateTicketPage } from './pages/CreateTicketPage';
import { DashboardPage } from './pages/DashboardPage';
import { EditTicketPage } from './pages/EditTicketPage';
import { AccessDeniedPage, NotFoundPage, ServerErrorPage } from './pages/ErrorPages';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { LoginPage } from './pages/LoginPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { SettingsPage } from './pages/SettingsPage';
import { SignupPage } from './pages/SignupPage';
import { TicketDetailsPage } from './pages/TicketDetailsPage';
import { AssignedTicketsPage, MyTicketsPage, TicketsPage } from './pages/TicketListView';
import { matchRoute, navigate, usePathname } from './router';
import { canAccessRoute } from './utils/permissions';

function AppRoutes() {
  const pathname = usePathname();
  const { currentUser } = useApp();
  const [intendedRoute, setIntendedRoute] = useState<string | undefined>(undefined);

  const route = matchRoute(pathname);

  useEffect(() => {
    if (!route.isPublic && !currentUser) {
      setIntendedRoute(pathname);
      navigate('/login', true);
    } else if (currentUser && (pathname === '/' || pathname === '/login')) {
      navigate('/dashboard', true);
    }
  }, [currentUser, pathname, route.isPublic]);

  // Error routes always accessible
  if (route.name === '404') return <NotFoundPage />;
  if (route.name === '403') return <AccessDeniedPage />;
  if (route.name === '500') return <ServerErrorPage />;

  // Public auth routes
  if (route.name === 'login') return <LoginPage redirectTo={intendedRoute} />;
  if (route.name === 'signup') return <SignupPage />;
  if (route.name === 'forgot-password') return <ForgotPasswordPage />;
  if (route.name === 'reset-password') return <ResetPasswordPage />;

  // Guarded authenticated routes
  if (!currentUser) {
    return <LoginPage redirectTo={pathname} />;
  }

  if (!canAccessRoute(route.path, currentUser.role)) {
    return <AccessDeniedPage />;
  }

  switch (route.name) {
    case 'dashboard':
      return <DashboardPage />;
    case 'tickets':
      return <TicketsPage />;
    case 'tickets-create':
      return <CreateTicketPage />;
    case 'ticket-details':
      return <TicketDetailsPage ticketId={route.params.id || ''} />;
    case 'ticket-edit':
      return <EditTicketPage ticketId={route.params.id || ''} />;
    case 'my-tickets':
      return <MyTicketsPage />;
    case 'assigned-tickets':
      return <AssignedTicketsPage />;
    case 'profile':
      return <ProfilePage />;
    case 'settings':
      return <SettingsPage />;
    case 'notifications':
      return <NotificationsPage />;
    default:
      return <NotFoundPage />;
  }
}

export default function App() {
  return (
    <AppProvider>
      <AppRoutes />
      <ToastContainer />
      <ConfirmModal />
    </AppProvider>
  );
}
