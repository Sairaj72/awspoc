import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fromApiCategory,
  mapApiAttachment,
  mapApiDashboardSummary,
  mapApiTicket,
  mapApiUser,
  sanitizeRemoteUrl,
  toApiCategory,
  unwrapEnvelope,
} from './adapters.ts';

test('unwrapEnvelope extracts data from unified Flask envelope', () => {
  const payload = unwrapEnvelope<{ total: number }>({
    success: true,
    message: 'OK',
    data: { total: 42 },
  });
  assert.equal(payload.total, 42);
});

test('category mappings round-trip cleanly between UI labels and UPPER_SNAKE API values', () => {
  assert.equal(toApiCategory('Access Management'), 'ACCESS_MANAGEMENT');
  assert.equal(fromApiCategory('ACCESS_MANAGEMENT'), 'Access Management');
  assert.equal(toApiCategory('Hardware'), 'HARDWARE');
  assert.equal(fromApiCategory('network'), 'Network');
  assert.equal(fromApiCategory('UNKNOWN_CAT'), 'Other');
});

test('mapApiUser and mapApiTicket map snake_case fields and nested relations', () => {
  const user = mapApiUser({
    id: 'u-1',
    full_name: 'Maya Rao',
    email: 'maya@example.com',
    role: 'ADMIN',
    department: 'IT Ops',
    job_title: 'Director',
    created_at: '2026-01-01T00:00:00Z',
  });
  assert.equal(user.fullName, 'Maya Rao');
  assert.equal(user.jobTitle, 'Director');

  const ticket = mapApiTicket({
    id: 't-1',
    ticket_number: 'TKT-1001',
    title: 'VPN broken',
    description: 'Cannot connect to corporate gateway',
    category: 'NETWORK',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    created_by: 'u-2',
    created_by_name: 'Elena Rostova',
    assigned_to: 'u-1',
    assigned_to_name: 'Maya Rao',
    created_at: '2026-01-02T00:00:00Z',
    updated_at: '2026-01-03T00:00:00Z',
    comments: [
      {
        id: 'c-1',
        ticket_id: 't-1',
        user_id: 'u-1',
        author_name: 'Maya Rao',
        author_role: 'ADMIN',
        content: 'Investigating gateway logs',
        created_at: '2026-01-02T01:00:00Z',
        replies: [
          {
            id: 'r-1',
            parent_comment_id: 'c-1',
            user_id: 'u-2',
            author_name: 'Elena Rostova',
            author_role: 'REQUESTER',
            content: 'Thank you!',
            created_at: '2026-01-02T02:00:00Z',
          },
        ],
      },
    ],
    attachments: [
      {
        id: 'a-1',
        ticket_id: 't-1',
        original_filename: 'vpn.png',
        object_key: 'tickets/t-1/vpn.png',
        content_type: 'image/png',
        file_size: 2048,
        uploaded_by_name: 'Elena Rostova',
        created_at: '2026-01-02T00:30:00Z',
      },
    ],
    status_history: [
      {
        id: 'h-1',
        previous_status: null,
        new_status: 'OPEN',
        changed_by_name: 'Elena Rostova',
        created_at: '2026-01-02T00:00:00Z',
      },
      {
        id: 'h-2',
        previous_status: 'OPEN',
        new_status: 'IN_PROGRESS',
        changed_by_name: 'Maya Rao',
        created_at: '2026-01-02T01:00:00Z',
      },
    ],
  });

  assert.equal(ticket.ticketNumber, 'TKT-1001');
  assert.equal(ticket.category, 'Network');
  assert.equal(ticket.requesterName, 'Elena Rostova');
  assert.equal(ticket.comments.length, 1);
  assert.equal(ticket.comments[0].replies.length, 1);
  assert.equal(ticket.attachments[0].fileName, 'vpn.png');
  assert.equal(ticket.timeline.length, 2);
});

test('sanitizeRemoteUrl blocks unsafe schemes and preserves safe URLs', () => {
  assert.equal(sanitizeRemoteUrl('javascript:alert(1)'), undefined);
  assert.equal(sanitizeRemoteUrl('data:text/html,<script>alert(1)</script>'), undefined);
  assert.equal(sanitizeRemoteUrl('https://s3.amazonaws.com/bucket/file.png'), 'https://s3.amazonaws.com/bucket/file.png');
  assert.equal(sanitizeRemoteUrl('/api/v1/attachments/1/download'), '/api/v1/attachments/1/download');

  const att = mapApiAttachment({
    id: 'a-bad',
    ticket_id: 't-1',
    original_filename: 'evil.html',
    download_url: 'javascript:alert(1)',
  });
  assert.equal(att.downloadUrl, undefined);

  const summary = mapApiDashboardSummary({
    total: 10,
    open: 3,
    in_progress: 2,
    resolved: 4,
    closed: 1,
    critical: 1,
  });
  assert.equal(summary.inProgress, 2);
});
