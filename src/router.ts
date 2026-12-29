import { useEffect, useState } from 'react';

export interface RouteMatch {
  name:
    | 'login'
    | 'signup'
    | 'forgot-password'
    | 'reset-password'
    | 'dashboard'
    | 'tickets'
    | 'tickets-create'
    | 'ticket-details'
    | 'ticket-edit'
    | 'my-tickets'
    | 'assigned-tickets'
    | 'profile'
    | 'settings'
    | 'notifications'
    | '403'
    | '500'
    | '404';
  path: string;
  params: { id?: string };
  isPublic: boolean;
}

export function matchRoute(pathname: string): RouteMatch {
  const clean = pathname.replace(/\/+$/, '') || '/';

  if (clean === '/' || clean === '/login') {
    return { name: 'login', path: clean, params: {}, isPublic: true };
  }
  if (clean === '/signup') {
    return { name: 'signup', path: clean, params: {}, isPublic: true };
  }
  if (clean === '/forgot-password') {
    return { name: 'forgot-password', path: clean, params: {}, isPublic: true };
  }
  if (clean === '/reset-password') {
    return { name: 'reset-password', path: clean, params: {}, isPublic: true };
  }
  if (clean === '/403') {
    return { name: '403', path: clean, params: {}, isPublic: true };
  }
  if (clean === '/500') {
    return { name: '500', path: clean, params: {}, isPublic: true };
  }
  if (clean === '/404') {
    return { name: '404', path: clean, params: {}, isPublic: true };
  }
  if (clean === '/dashboard') {
    return { name: 'dashboard', path: clean, params: {}, isPublic: false };
  }
  if (clean === '/tickets') {
    return { name: 'tickets', path: clean, params: {}, isPublic: false };
  }
  if (clean === '/tickets/create') {
    return { name: 'tickets-create', path: clean, params: {}, isPublic: false };
  }
  const editMatch = clean.match(/^\/tickets\/([^/]+)\/edit$/);
  if (editMatch) {
    return {
      name: 'ticket-edit',
      path: clean,
      params: { id: decodeURIComponent(editMatch[1]) },
      isPublic: false,
    };
  }
  const detailMatch = clean.match(/^\/tickets\/([^/]+)$/);
  if (detailMatch) {
    return {
      name: 'ticket-details',
      path: clean,
      params: { id: decodeURIComponent(detailMatch[1]) },
      isPublic: false,
    };
  }
  if (clean === '/my-tickets') {
    return { name: 'my-tickets', path: clean, params: {}, isPublic: false };
  }
  if (clean === '/assigned-tickets') {
    return { name: 'assigned-tickets', path: clean, params: {}, isPublic: false };
  }
  if (clean === '/profile') {
    return { name: 'profile', path: clean, params: {}, isPublic: false };
  }
  if (clean === '/settings') {
    return { name: 'settings', path: clean, params: {}, isPublic: false };
  }
  if (clean === '/notifications') {
    return { name: 'notifications', path: clean, params: {}, isPublic: false };
  }

  return { name: '404', path: clean, params: {}, isPublic: true };
}

export function navigate(to: string, replace = false): void {
  if (typeof window === 'undefined') return;
  if (replace) {
    window.history.replaceState({}, '', to);
  } else {
    window.history.pushState({}, '', to);
  }
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'auto' });
}

export function usePathname(): string {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  return pathname;
}
