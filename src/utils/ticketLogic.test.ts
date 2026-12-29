import test from 'node:test';
import assert from 'node:assert/strict';
import type { Ticket } from '../types';
import {
  DEFAULT_FILTERS,
  computeDashboardSummary,
  countByCategory,
  countByPriority,
  countByStatus,
  filterTickets,
  getNextTicketNumber,
  paginateItems,
  sortTickets,
} from './ticketLogic';
import { canEditTicket, canTransitionStatus, getAllowedStatusTransitions } from './permissions';
import { evaluatePasswordStrength, validateSignup, validateTicketForm } from './validation';

const NOW = new Date('2026-12-28T12:00:00Z').getTime();

const sampleTickets: Ticket[] = [
  {
    id: 't1',
    ticketNumber: 'TKT-1001',
    title: 'VPN drops on office WiFi',
    description: 'Disconnects every ten minutes on Floor 3.',
    category: 'Network',
    priority: 'HIGH',
    status: 'OPEN',
    requesterId: 'u-req',
    requesterName: 'Elena Rostova',
    assignedToId: 'u-agent',
    assignedToName: 'David Chen',
    createdAt: '2026-12-26T10:00:00Z',
    updatedAt: '2026-12-27T10:00:00Z',
    resolvedAt: null,
    attachments: [],
    comments: [],
    timeline: [],
  },
  {
    id: 't2',
    ticketNumber: 'TKT-1002',
    title: 'SSO outage blocking logins',
    description: 'Okta SAML callback returns 502 error.',
    category: 'Access Management',
    priority: 'CRITICAL',
    status: 'IN_PROGRESS',
    requesterId: 'u-req',
    requesterName: 'Elena Rostova',
    assignedToId: 'u-agent',
    assignedToName: 'David Chen',
    createdAt: '2026-12-10T10:00:00Z',
    updatedAt: '2026-12-28T08:00:00Z',
    resolvedAt: null,
    attachments: [],
    comments: [],
    timeline: [],
  },
  {
    id: 't3',
    ticketNumber: 'TKT-1003',
    title: 'New monitor docking issue',
    description: 'USB-C hub does not output 4K signal.',
    category: 'Hardware',
    priority: 'LOW',
    status: 'RESOLVED',
    requesterId: 'u-other',
    requesterName: 'Sam Patel',
    assignedToId: null,
    assignedToName: null,
    createdAt: '2026-10-01T10:00:00Z',
    updatedAt: '2026-12-20T10:00:00Z',
    resolvedAt: '2026-12-20T10:00:00Z',
    attachments: [],
    comments: [],
    timeline: [],
  },
];

test('filterTickets matches search query and date window', () => {
  const bySearch = filterTickets(sampleTickets, { ...DEFAULT_FILTERS, search: 'okta' }, NOW);
  assert.equal(bySearch.length, 1);
  assert.equal(bySearch[0].ticketNumber, 'TKT-1002');

  const recent7d = filterTickets(sampleTickets, { ...DEFAULT_FILTERS, createdDate: '7D' }, NOW);
  assert.equal(recent7d.length, 1);
  assert.equal(recent7d[0].id, 't1');

  const unassigned = filterTickets(
    sampleTickets,
    { ...DEFAULT_FILTERS, assignedToId: 'UNASSIGNED' },
    NOW
  );
  assert.equal(unassigned.length, 1);
  assert.equal(unassigned[0].id, 't3');
});

test('sortTickets sorts by priority descending and ticketNumber ascending', () => {
  const byPriority = sortTickets(sampleTickets, { field: 'priority', direction: 'desc' });
  assert.deepEqual(
    byPriority.map((t) => t.priority),
    ['CRITICAL', 'HIGH', 'LOW']
  );

  const byNum = sortTickets(sampleTickets, { field: 'ticketNumber', direction: 'asc' });
  assert.deepEqual(
    byNum.map((t) => t.ticketNumber),
    ['TKT-1001', 'TKT-1002', 'TKT-1003']
  );
});

test('paginateItems clamps out-of-range pages cleanly', () => {
  const page = paginateItems(sampleTickets, 5, 2);
  assert.equal(page.totalPages, 2);
  assert.equal(page.currentPage, 2);
  assert.equal(page.items.length, 1);
  assert.equal(page.items[0].id, 't3');
});

test('dashboard aggregations reflect exact ticket counts', () => {
  const summary = computeDashboardSummary(sampleTickets);
  assert.deepEqual(summary, {
    total: 3,
    open: 1,
    inProgress: 1,
    resolved: 1,
    closed: 0,
    critical: 1,
    highPriority: 1,
  });

  const statusCounts = countByStatus(sampleTickets);
  assert.equal(statusCounts.find((x) => x.key === 'OPEN')?.count, 1);
  assert.equal(countByPriority(sampleTickets).find((x) => x.key === 'CRITICAL')?.count, 1);
  assert.equal(countByCategory(sampleTickets).find((x) => x.key === 'Network')?.count, 1);
  assert.equal(getNextTicketNumber(sampleTickets), 'TKT-1004');
});

test('permissions enforce sequential workflow and role gates', () => {
  assert.equal(canTransitionStatus('OPEN', 'IN_PROGRESS', 'ADMIN'), true);
  assert.equal(canTransitionStatus('OPEN', 'CLOSED', 'ADMIN'), false);
  assert.equal(canTransitionStatus('OPEN', 'IN_PROGRESS', 'REQUESTER'), false);
  assert.equal(canTransitionStatus('RESOLVED', 'CLOSED', 'REQUESTER'), true);
  assert.deepEqual(getAllowedStatusTransitions('CLOSED', 'ADMIN'), []);

  const requester = {
    id: 'u-req',
    fullName: 'Elena Rostova',
    email: 'elena@ticketdesk.io',
    role: 'REQUESTER' as const,
    department: 'Product',
    jobTitle: 'Analyst',
    createdAt: '2026-01-01T00:00:00Z',
  };
  assert.equal(canEditTicket(requester, sampleTickets[0]), true); // own OPEN ticket
  assert.equal(canEditTicket(requester, sampleTickets[1]), false); // own IN_PROGRESS ticket
  assert.equal(canEditTicket(requester, sampleTickets[2]), false); // someone else's ticket
});

test('validation catches missing fields and evaluates password strength', () => {
  const ticketErrors = validateTicketForm({
    title: 'Hi',
    description: 'Too short',
    category: '',
    priority: 'MEDIUM',
  });
  assert.ok(ticketErrors.title);
  assert.ok(ticketErrors.description);
  assert.ok(ticketErrors.category);
  assert.equal(ticketErrors.priority, undefined);

  const strength = evaluatePasswordStrength('Str0ng!Pass');
  assert.equal(strength.label, 'Strong');

  const signupErrors = validateSignup({
    fullName: 'Test User',
    email: 'bad-email',
    password: 'short',
    confirmPassword: 'different',
    acceptedTerms: false,
  });
  assert.ok(signupErrors.email);
  assert.ok(signupErrors.password);
  assert.ok(signupErrors.confirmPassword);
  assert.ok(signupErrors.acceptedTerms);
});
