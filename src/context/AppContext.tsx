import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  APP_CONFIG,
  getStoredApiBaseUrl,
  getStoredDataMode,
  setStoredApiBaseUrl,
  setStoredDataMode,
} from '../config';
import { setCsrfToken, setUnauthorizedHandler, uploadFileToPresignedUrl } from '../api/client';
import { attachmentApi, authApi, commentApi, healthApi, ticketApi, usersApi } from '../api/endpoints';
import { DEFAULT_SETTINGS, SEED_NOTIFICATIONS, SEED_TICKETS, SEED_USERS } from '../data/seed';
import type {
  AppNotification,
  Attachment,
  DataMode,
  Ticket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
  ToastMessage,
  User,
  UserRole,
  UserSettings,
} from '../types';
import { generateId } from '../utils/formatting';
import { getNextTicketNumber } from '../utils/ticketLogic';

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary' | 'accent';
}

interface AppContextValue {
  // Data & Mode
  mode: DataMode;
  apiBaseUrl: string;
  setModeAndApi: (mode: DataMode, baseUrl: string) => void;
  testApiHealth: () => Promise<{ ok: boolean; message: string }>;
  apiError: string | null;
  clearApiError: () => void;

  // Auth
  currentUser: User | null;
  users: User[];
  agents: User[];
  login: (email: string, password: string, remember?: boolean) => Promise<User>;
  loginAsRole: (role: UserRole) => User;
  register: (payload: { fullName: string; email: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
  updateProfile: (payload: { fullName: string; department: string; jobTitle: string }) => Promise<void>;

  // Tickets
  tickets: Ticket[];
  isLoadingTickets: boolean;
  refreshTickets: () => Promise<void>;
  loadTicketDetails: (id: string) => Promise<Ticket>;
  createTicket: (payload: {
    title: string;
    description: string;
    category: TicketCategory;
    priority: TicketPriority;
    assignedToId?: string | null;
    pendingFiles?: { file: File; previewUrl?: string }[];
  }) => Promise<Ticket>;
  updateTicket: (
    id: string,
    payload: {
      title: string;
      description: string;
      category: TicketCategory;
      priority: TicketPriority;
      assignedToId?: string | null;
    }
  ) => Promise<Ticket>;
  transitionTicketStatus: (id: string, nextStatus: TicketStatus) => Promise<Ticket>;
  deleteTicket: (id: string) => Promise<void>;
  addComment: (ticketId: string, body: string) => Promise<void>;
  addReply: (ticketId: string, commentId: string, body: string) => Promise<void>;
  uploadAttachment: (
    ticketId: string,
    file: File,
    onProgress?: (pct: number) => void
  ) => Promise<Attachment>;
  deleteAttachment: (ticketId: string, attachmentId: string) => Promise<void>;
  resetDemoData: () => void;

  // Notifications
  notifications: AppNotification[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Settings
  settings: UserSettings;
  updateSettings: (next: UserSettings) => void;

  // UI feedback
  toasts: ToastMessage[];
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  confirmState: (ConfirmOptions & { resolve: (confirmed: boolean) => void }) | null;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  resolveConfirm: (confirmed: boolean) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<DataMode>(() => getStoredDataMode());
  const [apiBaseUrl, setApiBaseUrl] = useState<string>(() => getStoredApiBaseUrl());
  const [apiError, setApiError] = useState<string | null>(null);

  const [users, setUsers] = useState<User[]>(() =>
    loadJson<User[]>(APP_CONFIG.storageKeys.USERS, SEED_USERS)
  );
  const [currentUser, setCurrentUser] = useState<User | null>(() =>
    loadJson<User | null>(APP_CONFIG.storageKeys.SESSION_USER, null)
  );
  const [tickets, setTickets] = useState<Ticket[]>(() =>
    loadJson<Ticket[]>(APP_CONFIG.storageKeys.TICKETS, SEED_TICKETS)
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    loadJson<AppNotification[]>(APP_CONFIG.storageKeys.NOTIFICATIONS, SEED_NOTIFICATIONS)
  );
  const [settings, setSettings] = useState<UserSettings>(() =>
    loadJson<UserSettings>(APP_CONFIG.storageKeys.SETTINGS, DEFAULT_SETTINGS)
  );
  const [isLoadingTickets, setIsLoadingTickets] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmState, setConfirmState] = useState<
    (ConfirmOptions & { resolve: (confirmed: boolean) => void }) | null
  >(null);

  // Sync theme attribute on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
  }, [settings.theme]);

  // Persist demo state
  useEffect(() => {
    saveJson(APP_CONFIG.storageKeys.USERS, users);
  }, [users]);

  useEffect(() => {
    saveJson(APP_CONFIG.storageKeys.SESSION_USER, currentUser);
  }, [currentUser]);

  useEffect(() => {
    if (mode === 'demo') {
      saveJson(APP_CONFIG.storageKeys.TICKETS, tickets);
    }
  }, [tickets, mode]);

  useEffect(() => {
    saveJson(APP_CONFIG.storageKeys.NOTIFICATIONS, notifications);
  }, [notifications]);

  useEffect(() => {
    saveJson(APP_CONFIG.storageKeys.SETTINGS, settings);
  }, [settings]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  // Register API 401 session-expiry handler
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setCsrfToken(null);
      setCurrentUser(null);
      addToast({
        type: 'warning',
        title: 'Session expired',
        description: 'Please sign in again to continue.',
      });
    });
    return () => setUnauthorizedHandler(null);
  }, [addToast]);

  // Restore cookie session and in-memory CSRF token on reload in API mode
  useEffect(() => {
    if (mode !== 'api') return;
    const controller = new AbortController();
    authApi
      .me(controller.signal)
      .then((res) => {
        setCsrfToken(res.csrfToken);
        setCurrentUser(res.user);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setCsrfToken(null);
        setCurrentUser(null);
      });
    return () => controller.abort();
  }, [mode]);

  // Load real agent directory when authenticated as Admin/Support Agent in API mode
  useEffect(() => {
    if (mode !== 'api' || !currentUser) return;
    if (currentUser.role !== 'ADMIN' && currentUser.role !== 'SUPPORT_AGENT') return;
    const controller = new AbortController();
    usersApi
      .listAgents(controller.signal)
      .then((agentList) => {
        if (agentList.length > 0) {
          setUsers(agentList);
        }
      })
      .catch(() => {
        // Keep current user visible without silently replacing with demo seed users
      });
    return () => controller.abort();
  }, [mode, currentUser?.id, currentUser?.role]);

  const confirm = useCallback((options: ConfirmOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      setConfirmState({ ...options, resolve });
    });
  }, []);

  const resolveConfirm = useCallback((confirmed: boolean) => {
    setConfirmState((prev) => {
      if (prev) prev.resolve(confirmed);
      return null;
    });
  }, []);

  const pushNotification = useCallback(
    (n: Omit<AppNotification, 'id' | 'read' | 'createdAt'>) => {
      setNotifications((prev) => [
        {
          ...n,
          id: generateId('ntf'),
          read: false,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
    },
    []
  );

  const setModeAndApi = useCallback((nextMode: DataMode, baseUrl: string) => {
    const clean = baseUrl.trim().replace(/\/+$/, '');
    setStoredDataMode(nextMode);
    setStoredApiBaseUrl(clean);
    setMode(nextMode);
    setApiBaseUrl(clean);
    setApiError(null);
  }, []);

  const testApiHealth = useCallback(async () => {
    try {
      const res = await healthApi.health();
      return { ok: true, message: `Backend healthy (${res.status || 'ok'})` };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to reach API';
      return { ok: false, message };
    }
  }, []);

  const refreshTickets = useCallback(async () => {
    setIsLoadingTickets(true);
    setApiError(null);
    try {
      if (mode === 'api') {
        const data = await ticketApi.list();
        setTickets(data);
      } else {
        await new Promise((r) => setTimeout(r, 180));
        setTickets(loadJson<Ticket[]>(APP_CONFIG.storageKeys.TICKETS, SEED_TICKETS));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load tickets from API';
      setApiError(msg);
      throw err;
    } finally {
      setIsLoadingTickets(false);
    }
  }, [mode]);

  const loadTicketDetails = useCallback(
    async (id: string): Promise<Ticket> => {
      if (mode === 'api') {
        const detailed = await ticketApi.get(id);
        setTickets((prev) => {
          const exists = prev.some((t) => t.id === id);
          return exists ? prev.map((t) => (t.id === id ? detailed : t)) : [detailed, ...prev];
        });
        return detailed;
      }
      const existing = tickets.find((t) => t.id === id);
      if (!existing) {
        throw new Error('Ticket not found.');
      }
      return existing;
    },
    [mode, tickets]
  );

  const login = useCallback(
    async (email: string, password: string): Promise<User> => {
      if (mode === 'api') {
        const res = await authApi.login({ email, password });
        setCsrfToken(res.csrfToken);
        setCurrentUser(res.user);
        return res.user;
      }
      await new Promise((r) => setTimeout(r, 260));
      const matched = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      if (matched) {
        setCurrentUser(matched);
        return matched;
      }
      // Demo mode creates a requester session for any valid email format
      const created: User = {
        id: generateId('usr'),
        fullName: email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        email: email.trim().toLowerCase(),
        role: 'REQUESTER',
        department: 'General Operations',
        jobTitle: 'Team Member',
        createdAt: new Date().toISOString(),
      };
      setUsers((prev) => [...prev, created]);
      setCurrentUser(created);
      return created;
    },
    [mode, users]
  );

  const loginAsRole = useCallback(
    (role: UserRole): User => {
      const found =
        users.find((u) => u.role === role) ||
        SEED_USERS.find((u) => u.role === role) ||
        SEED_USERS[0];
      setCurrentUser(found);
      return found;
    },
    [users]
  );

  const register = useCallback(
    async (payload: { fullName: string; email: string; password: string }): Promise<User> => {
      if (mode === 'api') {
        const res = await authApi.register(payload);
        setCsrfToken(res.csrfToken);
        setCurrentUser(res.user);
        return res.user;
      }
      await new Promise((r) => setTimeout(r, 300));
      const exists = users.some((u) => u.email.toLowerCase() === payload.email.trim().toLowerCase());
      if (exists) {
        throw new Error('An account with this email address already exists.');
      }
      const newUser: User = {
        id: generateId('usr'),
        fullName: payload.fullName.trim(),
        email: payload.email.trim().toLowerCase(),
        role: 'REQUESTER',
        department: 'Employee Workspace',
        jobTitle: 'Requester',
        createdAt: new Date().toISOString(),
      };
      setUsers((prev) => [...prev, newUser]);
      setCurrentUser(newUser);
      return newUser;
    },
    [mode, users]
  );

  const logout = useCallback(async () => {
    if (mode === 'api') {
      try {
        await authApi.logout();
      } catch {
        // ignore logout network errors
      }
      setCsrfToken(null);
    }
    setCurrentUser(null);
  }, [mode]);

  const updateProfile = useCallback(
    async (payload: { fullName: string; department: string; jobTitle: string }) => {
      if (!currentUser) return;
      if (mode === 'api') {
        const updated = await usersApi.updateMe({
          fullName: payload.fullName.trim(),
          department: payload.department.trim(),
          jobTitle: payload.jobTitle.trim(),
        });
        setCurrentUser(updated);
        setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
        return;
      }
      const updated: User = {
        ...currentUser,
        fullName: payload.fullName.trim(),
        department: payload.department.trim(),
        jobTitle: payload.jobTitle.trim(),
      };
      setCurrentUser(updated);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    },
    [currentUser, mode]
  );

  const uploadAttachment = useCallback(
    async (
      ticketId: string,
      file: File,
      onProgress?: (pct: number) => void
    ): Promise<Attachment> => {
      if (!currentUser) throw new Error('You must be signed in to upload files.');
      if (mode === 'api') {
        const presign = await attachmentApi.requestPresign(ticketId, {
          fileName: file.name,
          fileType: file.type || 'application/octet-stream',
          fileSize: file.size,
        });
        if (presign.mode !== 'local_stub' && presign.uploadUrl) {
          await uploadFileToPresignedUrl(
            presign.uploadUrl,
            file,
            file.type || 'application/octet-stream',
            onProgress
          );
        } else if (onProgress) {
          onProgress(100);
        }
        const completed = await attachmentApi.completeUpload(ticketId, presign.attachment.id);
        setTickets((prev) =>
          prev.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  updatedAt: new Date().toISOString(),
                  attachments: [...t.attachments, completed],
                  timeline: [
                    ...t.timeline,
                    {
                      id: generateId('tl'),
                      type: 'ATTACHMENT_ADDED',
                      actorName: currentUser.fullName,
                      summary: `Attached ${completed.fileName}`,
                      timestamp: new Date().toISOString(),
                    },
                  ],
                }
              : t
          )
        );
        return completed;
      }

      // Demo mode: simulate presigned upload stages cleanly
      if (onProgress) {
        onProgress(20);
        await new Promise((r) => setTimeout(r, 120));
        onProgress(65);
        await new Promise((r) => setTimeout(r, 140));
        onProgress(100);
      }

      let previewUrl: string | undefined;
      if (file.type.startsWith('image/')) {
        previewUrl = await new Promise<string | undefined>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
          reader.onerror = () => resolve(undefined);
          reader.readAsDataURL(file);
        });
      }

      const attachment: Attachment = {
        id: generateId('att'),
        ticketId,
        fileName: file.name,
        fileType: file.type || 'application/octet-stream',
        fileSize: file.size,
        uploadedBy: currentUser.fullName,
        uploadedAt: new Date().toISOString(),
        storageKey: `attachments/${ticketId}/${file.name}`,
        thumbnailUrl: previewUrl,
        downloadUrl: previewUrl,
        uploadMode: 'demo',
      };

      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                updatedAt: new Date().toISOString(),
                attachments: [...t.attachments, attachment],
                timeline: [
                  ...t.timeline,
                  {
                    id: generateId('tl'),
                    type: 'ATTACHMENT_ADDED',
                    actorName: currentUser.fullName,
                    summary: `Attached ${file.name} (demo storage)`,
                    timestamp: new Date().toISOString(),
                  },
                ],
              }
            : t
        )
      );

      return attachment;
    },
    [currentUser, mode]
  );

  const createTicket = useCallback(
    async (payload: {
      title: string;
      description: string;
      category: TicketCategory;
      priority: TicketPriority;
      assignedToId?: string | null;
      pendingFiles?: { file: File; previewUrl?: string }[];
    }): Promise<Ticket> => {
      if (!currentUser) throw new Error('Sign in required to create a ticket.');

      if (mode === 'api') {
        const created = await ticketApi.create({
          title: payload.title.trim(),
          description: payload.description.trim(),
          category: payload.category,
          priority: payload.priority,
          assignedToId: payload.assignedToId || null,
        });
        setTickets((prev) => [created, ...prev]);
        return created;
      }

      await new Promise((r) => setTimeout(r, 240));
      const now = new Date().toISOString();
      const assignedAgent = payload.assignedToId
        ? users.find((u) => u.id === payload.assignedToId) || null
        : null;
      const ticketId = generateId('tkt');

      const attachments: Attachment[] = (payload.pendingFiles || []).map(({ file, previewUrl }) => ({
        id: generateId('att'),
        ticketId,
        fileName: file.name,
        fileType: file.type || 'application/octet-stream',
        fileSize: file.size,
        uploadedBy: currentUser.fullName,
        uploadedAt: now,
        storageKey: `attachments/${ticketId}/${file.name}`,
        thumbnailUrl: previewUrl,
        downloadUrl: previewUrl,
        uploadMode: 'demo',
      }));

      const newTicket: Ticket = {
        id: ticketId,
        ticketNumber: getNextTicketNumber(tickets),
        title: payload.title.trim(),
        description: payload.description.trim(),
        category: payload.category,
        priority: payload.priority,
        status: 'OPEN',
        requesterId: currentUser.id,
        requesterName: currentUser.fullName,
        assignedToId: assignedAgent?.id || null,
        assignedToName: assignedAgent?.fullName || null,
        createdAt: now,
        updatedAt: now,
        resolvedAt: null,
        attachments,
        comments: [],
        timeline: [
          {
            id: generateId('tl'),
            type: 'CREATED',
            actorName: currentUser.fullName,
            summary: `Ticket created with ${payload.priority} priority`,
            timestamp: now,
          },
          ...(assignedAgent
            ? [
                {
                  id: generateId('tl'),
                  type: 'ASSIGNED' as const,
                  actorName: currentUser.fullName,
                  summary: `Assigned to ${assignedAgent.fullName}`,
                  timestamp: now,
                },
              ]
            : []),
          ...attachments.map((a) => ({
            id: generateId('tl'),
            type: 'ATTACHMENT_ADDED' as const,
            actorName: currentUser.fullName,
            summary: `Attached ${a.fileName}`,
            timestamp: now,
          })),
        ],
      };

      setTickets((prev) => [newTicket, ...prev]);
      pushNotification({
        title: `New ticket ${newTicket.ticketNumber}`,
        message: `${currentUser.fullName} raised "${newTicket.title}".`,
        type: newTicket.priority === 'CRITICAL' ? 'ALERT' : 'INFO',
        ticketId: newTicket.id,
      });
      return newTicket;
    },
    [currentUser, mode, pushNotification, tickets, users]
  );

  const updateTicket = useCallback(
    async (
      id: string,
      payload: {
        title: string;
        description: string;
        category: TicketCategory;
        priority: TicketPriority;
        assignedToId?: string | null;
      }
    ): Promise<Ticket> => {
      if (!currentUser) throw new Error('Sign in required.');
      if (mode === 'api') {
        const updated = await ticketApi.update(id, payload);
        setTickets((prev) => prev.map((t) => (t.id === id ? updated : t)));
        return updated;
      }
      await new Promise((r) => setTimeout(r, 200));
      const now = new Date().toISOString();
      const assignedAgent = payload.assignedToId
        ? users.find((u) => u.id === payload.assignedToId) || null
        : null;

      let result!: Ticket;
      setTickets((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          const assignmentChanged = t.assignedToId !== (assignedAgent?.id || null);
          const next: Ticket = {
            ...t,
            title: payload.title.trim(),
            description: payload.description.trim(),
            category: payload.category,
            priority: payload.priority,
            assignedToId: assignedAgent?.id || null,
            assignedToName: assignedAgent?.fullName || null,
            updatedAt: now,
            timeline: [
              ...t.timeline,
              {
                id: generateId('tl'),
                type: 'UPDATED',
                actorName: currentUser.fullName,
                summary: 'Updated ticket details',
                timestamp: now,
              },
              ...(assignmentChanged
                ? [
                    {
                      id: generateId('tl'),
                      type: 'ASSIGNED' as const,
                      actorName: currentUser.fullName,
                      summary: assignedAgent
                        ? `Reassigned to ${assignedAgent.fullName}`
                        : 'Unassigned ticket',
                      timestamp: now,
                    },
                  ]
                : []),
            ],
          };
          result = next;
          return next;
        })
      );
      if (result) {
        pushNotification({
          title: `${result.ticketNumber} updated`,
          message: `${currentUser.fullName} updated ticket details.`,
          type: 'INFO',
          ticketId: result.id,
        });
      }
      return result;
    },
    [currentUser, mode, pushNotification, users]
  );

  const transitionTicketStatus = useCallback(
    async (id: string, nextStatus: TicketStatus): Promise<Ticket> => {
      if (!currentUser) throw new Error('Sign in required.');
      if (mode === 'api') {
        const updated = await ticketApi.updateStatus(id, nextStatus);
        setTickets((prev) => prev.map((t) => (t.id === id ? updated : t)));
        return updated;
      }
      await new Promise((r) => setTimeout(r, 180));
      const now = new Date().toISOString();
      let result!: Ticket;
      setTickets((prev) =>
        prev.map((t) => {
          if (t.id !== id) return t;
          const next: Ticket = {
            ...t,
            status: nextStatus,
            updatedAt: now,
            resolvedAt: nextStatus === 'RESOLVED' ? now : t.resolvedAt,
            timeline: [
              ...t.timeline,
              {
                id: generateId('tl'),
                type: 'STATUS_CHANGED',
                actorName: currentUser.fullName,
                summary: `Status moved from ${t.status.replace('_', ' ')} to ${nextStatus.replace('_', ' ')}`,
                timestamp: now,
              },
            ],
          };
          result = next;
          return next;
        })
      );
      if (result) {
        pushNotification({
          title: `${result.ticketNumber} status changed`,
          message: `Moved to ${nextStatus.replace('_', ' ')} by ${currentUser.fullName}.`,
          type: 'STATUS',
          ticketId: result.id,
        });
      }
      return result;
    },
    [currentUser, mode, pushNotification]
  );

  const deleteTicket = useCallback(
    async (id: string) => {
      if (mode === 'api') {
        await ticketApi.remove(id);
      } else {
        await new Promise((r) => setTimeout(r, 160));
      }
      setTickets((prev) => prev.filter((t) => t.id !== id));
    },
    [mode]
  );

  const addComment = useCallback(
    async (ticketId: string, body: string) => {
      if (!currentUser) throw new Error('Sign in required.');
      if (mode === 'api') {
        const created = await commentApi.create(ticketId, body.trim());
        setTickets((prev) =>
          prev.map((t) =>
            t.id === ticketId
              ? { ...t, updatedAt: new Date().toISOString(), comments: [...t.comments, created] }
              : t
          )
        );
        return;
      }
      const now = new Date().toISOString();
      const newComment = {
        id: generateId('cmt'),
        ticketId,
        authorId: currentUser.id,
        authorName: currentUser.fullName,
        authorRole: currentUser.role,
        body: body.trim(),
        createdAt: now,
        replies: [],
      };
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                updatedAt: now,
                comments: [...t.comments, newComment],
                timeline: [
                  ...t.timeline,
                  {
                    id: generateId('tl'),
                    type: 'COMMENTED',
                    actorName: currentUser.fullName,
                    summary: 'Added a comment to the discussion',
                    timestamp: now,
                  },
                ],
              }
            : t
        )
      );
    },
    [currentUser, mode]
  );

  const addReply = useCallback(
    async (ticketId: string, commentId: string, body: string) => {
      if (!currentUser) throw new Error('Sign in required.');
      if (mode === 'api') {
        const created = await commentApi.reply(commentId, body.trim());
        setTickets((prev) =>
          prev.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  updatedAt: new Date().toISOString(),
                  comments: t.comments.map((c) =>
                    c.id === commentId ? { ...c, replies: [...c.replies, created] } : c
                  ),
                }
              : t
          )
        );
        return;
      }
      const now = new Date().toISOString();
      const reply = {
        id: generateId('rep'),
        commentId,
        authorId: currentUser.id,
        authorName: currentUser.fullName,
        authorRole: currentUser.role,
        body: body.trim(),
        createdAt: now,
      };
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                updatedAt: now,
                comments: t.comments.map((c) =>
                  c.id === commentId ? { ...c, replies: [...c.replies, reply] } : c
                ),
              }
            : t
        )
      );
    },
    [currentUser, mode]
  );

  const deleteAttachment = useCallback(
    async (ticketId: string, attachmentId: string) => {
      if (!currentUser) throw new Error('Sign in required.');
      if (mode === 'api') {
        await attachmentApi.remove(attachmentId);
      } else {
        await new Promise((r) => setTimeout(r, 120));
      }
      const now = new Date().toISOString();
      setTickets((prev) =>
        prev.map((t) => {
          if (t.id !== ticketId) return t;
          const removed = t.attachments.find((a) => a.id === attachmentId);
          return {
            ...t,
            updatedAt: now,
            attachments: t.attachments.filter((a) => a.id !== attachmentId),
            timeline: removed
              ? [
                  ...t.timeline,
                  {
                    id: generateId('tl'),
                    type: 'UPDATED',
                    actorName: currentUser.fullName,
                    summary: `Removed attachment ${removed.fileName}`,
                    timestamp: now,
                  },
                ]
              : t.timeline,
          };
        })
      );
    },
    [currentUser, mode]
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const updateSettings = useCallback((next: UserSettings) => {
    setSettings(next);
  }, []);

  const resetDemoData = useCallback(() => {
    setTickets(SEED_TICKETS);
    setUsers(SEED_USERS);
    setNotifications(SEED_NOTIFICATIONS);
    addToast({ type: 'info', title: 'Demo data restored', description: 'All sample tickets and notifications have been reset.' });
  }, [addToast]);

  const agents = useMemo(
    () => users.filter((u) => u.role === 'SUPPORT_AGENT' || u.role === 'ADMIN'),
    [users]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const value: AppContextValue = {
    mode,
    apiBaseUrl,
    setModeAndApi,
    testApiHealth,
    apiError,
    clearApiError: () => setApiError(null),
    currentUser,
    users,
    agents,
    login,
    loginAsRole,
    register,
    logout,
    updateProfile,
    tickets,
    isLoadingTickets,
    refreshTickets,
    loadTicketDetails,
    createTicket,
    updateTicket,
    transitionTicketStatus,
    deleteTicket,
    addComment,
    addReply,
    uploadAttachment,
    deleteAttachment,
    resetDemoData,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    settings,
    updateSettings,
    toasts,
    addToast,
    dismissToast,
    confirmState,
    confirm,
    resolveConfirm,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
