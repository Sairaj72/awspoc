import test from 'node:test';
import assert from 'node:assert/strict';
import { matchRoute } from './router';
import { canAccessRoute } from './utils/permissions';

test('matchRoute resolves /tickets/create before dynamic /tickets/:id', () => {
  const createMatch = matchRoute('/tickets/create');
  assert.equal(createMatch.name, 'tickets-create');
  assert.equal(createMatch.isPublic, false);

  const detailMatch = matchRoute('/tickets/tkt-1001');
  assert.equal(detailMatch.name, 'ticket-details');
  assert.equal(detailMatch.params.id, 'tkt-1001');

  const editMatch = matchRoute('/tickets/tkt-1001/edit');
  assert.equal(editMatch.name, 'ticket-edit');
  assert.equal(editMatch.params.id, 'tkt-1001');
});

test('matchRoute handles public auth, trailing slashes, and error pages', () => {
  assert.equal(matchRoute('/').name, 'login');
  assert.equal(matchRoute('/login/').name, 'login');
  assert.equal(matchRoute('/signup').name, 'signup');
  assert.equal(matchRoute('/forgot-password').name, 'forgot-password');
  assert.equal(matchRoute('/reset-password').name, 'reset-password');
  assert.equal(matchRoute('/403').name, '403');
  assert.equal(matchRoute('/500').name, '500');
  assert.equal(matchRoute('/does-not-exist').name, '404');
  assert.equal(matchRoute('/tickets/tkt-1001/unknown').name, '404');
});

test('matchRoute decodes URI components in dynamic ticket ids', () => {
  const decoded = matchRoute('/tickets/TKT%201042');
  assert.equal(decoded.name, 'ticket-details');
  assert.equal(decoded.params.id, 'TKT 1042');
});

test('canAccessRoute gates /tickets and /assigned-tickets by role', () => {
  assert.equal(canAccessRoute('/tickets', 'ADMIN'), true);
  assert.equal(canAccessRoute('/tickets', 'SUPPORT_AGENT'), false);
  assert.equal(canAccessRoute('/tickets', 'REQUESTER'), false);

  assert.equal(canAccessRoute('/assigned-tickets', 'ADMIN'), true);
  assert.equal(canAccessRoute('/assigned-tickets', 'SUPPORT_AGENT'), true);
  assert.equal(canAccessRoute('/assigned-tickets', 'REQUESTER'), false);

  assert.equal(canAccessRoute('/my-tickets', 'REQUESTER'), true);
  assert.equal(canAccessRoute('/dashboard', 'REQUESTER'), true);
});
