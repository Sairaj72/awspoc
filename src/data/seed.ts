import type { AppNotification, Ticket, User, UserSettings } from '../types';

export const AUTH_ILLUSTRATION_URL = '/src/assets/images/auth_neobrutal_desk_1798522872609.jpg';

const sampleDiagramSvg = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="300" viewBox="0 0 480 300">
    <rect width="480" height="300" fill="#F7F3E8"/>
    <rect x="24" y="24" width="432" height="252" rx="4" fill="#FFFFFF" stroke="#111111" stroke-width="4"/>
    <rect x="24" y="24" width="432" height="44" fill="#FFE14D" stroke="#111111" stroke-width="4"/>
    <circle cx="48" cy="46" r="7" fill="#FF6B35" stroke="#111111" stroke-width="2.5"/>
    <circle cx="72" cy="46" r="7" fill="#B8F36A" stroke="#111111" stroke-width="2.5"/>
    <circle cx="96" cy="46" r="7" fill="#2563EB" stroke="#111111" stroke-width="2.5"/>
    <rect x="52" y="96" width="160" height="68" fill="#FFE4E1" stroke="#111111" stroke-width="3"/>
    <rect x="68" y="114" width="90" height="12" fill="#E53935"/>
    <rect x="68" y="136" width="128" height="10" fill="#111111" opacity="0.25"/>
    <rect x="244" y="96" width="184" height="148" fill="#EFEADF" stroke="#111111" stroke-width="3"/>
    <rect x="264" y="120" width="144" height="18" fill="#2563EB"/>
    <rect x="264" y="150" width="108" height="12" fill="#111111" opacity="0.3"/>
    <rect x="264" y="172" width="132" height="12" fill="#111111" opacity="0.3"/>
    <rect x="264" y="204" width="84" height="24" fill="#B8F36A" stroke="#111111" stroke-width="2.5"/>
    <rect x="52" y="182" width="160" height="62" fill="#93D5FF" stroke="#111111" stroke-width="3"/>
    <rect x="68" y="200" width="120" height="10" fill="#111111"/>
    <rect x="68" y="218" width="82" height="10" fill="#111111" opacity="0.4"/>
  </svg>`
);

export const SAMPLE_SCREENSHOT_DATA_URL = `data:image/svg+xml;charset=utf-8,${sampleDiagramSvg}`;

export const SEED_USERS: User[] = [
  {
    id: 'usr-admin-1',
    fullName: 'Maya Rao',
    email: 'maya.rao@ticketdesk.io',
    role: 'ADMIN',
    department: 'IT Operations',
    jobTitle: 'Service Desk Manager',
    avatarUrl: '/src/assets/images/avatar_admin_maya_1798522875412.jpg',
    createdAt: '2025-02-14T09:00:00Z',
  },
  {
    id: 'usr-agent-1',
    fullName: 'David Chen',
    email: 'david.chen@ticketdesk.io',
    role: 'SUPPORT_AGENT',
    department: 'Cloud & Network Support',
    jobTitle: 'Senior Support Engineer',
    avatarUrl: '/src/assets/images/avatar_agent_david_1798522875897.jpg',
    createdAt: '2025-04-03T11:30:00Z',
  },
  {
    id: 'usr-agent-2',
    fullName: 'Priya Nair',
    email: 'priya.nair@ticketdesk.io',
    role: 'SUPPORT_AGENT',
    department: 'Workplace Engineering',
    jobTitle: 'Systems Support Specialist',
    createdAt: '2025-06-18T14:00:00Z',
  },
  {
    id: 'usr-req-1',
    fullName: 'Elena Rostova',
    email: 'elena.rostova@ticketdesk.io',
    role: 'REQUESTER',
    department: 'Product Analytics',
    jobTitle: 'Senior Product Analyst',
    avatarUrl: '/src/assets/images/avatar_requester_elena_1798522875618.jpg',
    createdAt: '2025-08-22T08:45:00Z',
  },
  {
    id: 'usr-req-2',
    fullName: 'Marcus Vance',
    email: 'marcus.vance@ticketdesk.io',
    role: 'REQUESTER',
    department: 'Finance Operations',
    jobTitle: 'FP&A Specialist',
    createdAt: '2025-10-05T10:15:00Z',
  },
];

function daysAgo(days: number, hour = 10): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  d.setUTCHours(hour, 15, 0, 0);
  return d.toISOString();
}

export const SEED_TICKETS: Ticket[] = [
  {
    id: 'tkt-1001',
    ticketNumber: 'TKT-1001',
    title: 'Production VPN tunnel disconnects every 12 minutes',
    description:
      'Multiple engineers on Floor 4 lose access to internal staging clusters and Git repositories every 12 minutes after the morning gateway certificate rotation.',
    category: 'Network',
    priority: 'CRITICAL',
    status: 'IN_PROGRESS',
    requesterId: 'usr-req-1',
    requesterName: 'Elena Rostova',
    assignedToId: 'usr-agent-1',
    assignedToName: 'David Chen',
    createdAt: daysAgo(1, 9),
    updatedAt: daysAgo(0, 14),
    resolvedAt: null,
    attachments: [
      {
        id: 'att-1001',
        ticketId: 'tkt-1001',
        fileName: 'vpn-gateway-error.png',
        fileType: 'image/png',
        fileSize: 248320,
        uploadedBy: 'Elena Rostova',
        uploadedAt: daysAgo(1, 9),
        storageKey: 'attachments/tkt-1001/vpn-gateway-error.png',
        thumbnailUrl: SAMPLE_SCREENSHOT_DATA_URL,
        downloadUrl: SAMPLE_SCREENSHOT_DATA_URL,
        uploadMode: 'demo',
      },
    ],
    comments: [
      {
        id: 'cmt-1',
        ticketId: 'tkt-1001',
        authorId: 'usr-agent-1',
        authorName: 'David Chen',
        authorRole: 'SUPPORT_AGENT',
        body: 'Confirmed IKEv2 rekey timeout mismatch between the client profile and gateway B. Rolling out a patched config to Floor 4 now.',
        createdAt: daysAgo(0, 11),
        replies: [
          {
            id: 'rep-1',
            commentId: 'cmt-1',
            authorId: 'usr-req-1',
            authorName: 'Elena Rostova',
            authorRole: 'REQUESTER',
            body: 'Thanks David. Please ping here when the updated profile is live so we can verify against the staging cluster.',
            createdAt: daysAgo(0, 12),
          },
        ],
      },
    ],
    timeline: [
      {
        id: 'tl-1',
        type: 'CREATED',
        actorName: 'Elena Rostova',
        summary: 'Ticket created with Critical priority',
        timestamp: daysAgo(1, 9),
      },
      {
        id: 'tl-2',
        type: 'ATTACHMENT_ADDED',
        actorName: 'Elena Rostova',
        summary: 'Attached vpn-gateway-error.png (242.5 KB)',
        timestamp: daysAgo(1, 9),
      },
      {
        id: 'tl-3',
        type: 'ASSIGNED',
        actorName: 'Maya Rao',
        summary: 'Assigned to David Chen',
        timestamp: daysAgo(1, 10),
      },
      {
        id: 'tl-4',
        type: 'STATUS_CHANGED',
        actorName: 'David Chen',
        summary: 'Status moved from Open to In Progress',
        timestamp: daysAgo(0, 10),
      },
    ],
  },
  {
    id: 'tkt-1002',
    ticketNumber: 'TKT-1002',
    title: 'Okta SSO group provisioning delayed for new hires',
    description:
      'Three analysts starting today cannot sign into Looker or Jira. Their Okta accounts are active, but role assignments have not propagated.',
    category: 'Access Management',
    priority: 'HIGH',
    status: 'OPEN',
    requesterId: 'usr-req-1',
    requesterName: 'Elena Rostova',
    assignedToId: 'usr-agent-1',
    assignedToName: 'David Chen',
    createdAt: daysAgo(2, 8),
    updatedAt: daysAgo(2, 11),
    resolvedAt: null,
    attachments: [],
    comments: [],
    timeline: [
      {
        id: 'tl-201',
        type: 'CREATED',
        actorName: 'Elena Rostova',
        summary: 'Ticket created with High priority',
        timestamp: daysAgo(2, 8),
      },
      {
        id: 'tl-202',
        type: 'ASSIGNED',
        actorName: 'Maya Rao',
        summary: 'Assigned to David Chen',
        timestamp: daysAgo(2, 11),
      },
    ],
  },
  {
    id: 'tkt-1003',
    ticketNumber: 'TKT-1003',
    title: 'Finance shared mailbox rejecting external PDF invoices',
    description:
      'Vendors sending PDF attachments over 8 MB receive a 552 bounce message from the AP mailbox rule.',
    category: 'Email',
    priority: 'HIGH',
    status: 'OPEN',
    requesterId: 'usr-req-2',
    requesterName: 'Marcus Vance',
    assignedToId: null,
    assignedToName: null,
    createdAt: daysAgo(3, 13),
    updatedAt: daysAgo(3, 13),
    resolvedAt: null,
    attachments: [],
    comments: [],
    timeline: [
      {
        id: 'tl-301',
        type: 'CREATED',
        actorName: 'Marcus Vance',
        summary: 'Ticket created with High priority',
        timestamp: daysAgo(3, 13),
      },
    ],
  },
  {
    id: 'tkt-1004',
    ticketNumber: 'TKT-1004',
    title: 'MacBook Pro battery swelling noticed during docking',
    description:
      'Trackpad on asset #LT-4821 no longer clicks evenly and chassis shows slight upward lift near the front edge. Requesting immediate replacement.',
    category: 'Hardware',
    priority: 'CRITICAL',
    status: 'IN_PROGRESS',
    requesterId: 'usr-req-2',
    requesterName: 'Marcus Vance',
    assignedToId: 'usr-agent-2',
    assignedToName: 'Priya Nair',
    createdAt: daysAgo(4, 10),
    updatedAt: daysAgo(1, 16),
    resolvedAt: null,
    attachments: [],
    comments: [
      {
        id: 'cmt-401',
        ticketId: 'tkt-1004',
        authorId: 'usr-agent-2',
        authorName: 'Priya Nair',
        authorRole: 'SUPPORT_AGENT',
        body: 'Please power down the unit immediately and leave it disconnected. A loaner M3 Pro is staged at the 2nd floor IT pickup counter.',
        createdAt: daysAgo(3, 15),
        replies: [],
      },
    ],
    timeline: [
      {
        id: 'tl-401',
        type: 'CREATED',
        actorName: 'Marcus Vance',
        summary: 'Ticket created with Critical priority',
        timestamp: daysAgo(4, 10),
      },
      {
        id: 'tl-402',
        type: 'ASSIGNED',
        actorName: 'Maya Rao',
        summary: 'Assigned to Priya Nair',
        timestamp: daysAgo(4, 11),
      },
      {
        id: 'tl-403',
        type: 'STATUS_CHANGED',
        actorName: 'Priya Nair',
        summary: 'Status moved from Open to In Progress',
        timestamp: daysAgo(3, 15),
      },
    ],
  },
  {
    id: 'tkt-1005',
    ticketNumber: 'TKT-1005',
    title: 'Upgrade PostgreSQL client driver for BI desktop tool',
    description:
      'Analytics team needs psql 16 client libraries installed on managed Windows workstations to connect to the new reporting replica.',
    category: 'Software',
    priority: 'MEDIUM',
    status: 'RESOLVED',
    requesterId: 'usr-req-1',
    requesterName: 'Elena Rostova',
    assignedToId: 'usr-agent-1',
    assignedToName: 'David Chen',
    createdAt: daysAgo(6, 12),
    updatedAt: daysAgo(1, 9),
    resolvedAt: daysAgo(1, 9),
    attachments: [],
    comments: [
      {
        id: 'cmt-501',
        ticketId: 'tkt-1005',
        authorId: 'usr-agent-1',
        authorName: 'David Chen',
        authorRole: 'SUPPORT_AGENT',
        body: 'Package pushed via Intune software catalog. Restart your workstation to complete PATH registration.',
        createdAt: daysAgo(1, 9),
        replies: [],
      },
    ],
    timeline: [
      {
        id: 'tl-501',
        type: 'CREATED',
        actorName: 'Elena Rostova',
        summary: 'Ticket created with Medium priority',
        timestamp: daysAgo(6, 12),
      },
      {
        id: 'tl-502',
        type: 'STATUS_CHANGED',
        actorName: 'David Chen',
        summary: 'Status moved from Open to In Progress',
        timestamp: daysAgo(4, 14),
      },
      {
        id: 'tl-503',
        type: 'STATUS_CHANGED',
        actorName: 'David Chen',
        summary: 'Status moved from In Progress to Resolved',
        timestamp: daysAgo(1, 9),
      },
    ],
  },
  {
    id: 'tkt-1006',
    ticketNumber: 'TKT-1006',
    title: 'Suspicious OAuth consent prompt reported by sales rep',
    description:
      'A user received a third-party calendar integration prompt from an unverified publisher domain. Need security review and token revocation.',
    category: 'Security',
    priority: 'HIGH',
    status: 'RESOLVED',
    requesterId: 'usr-req-2',
    requesterName: 'Marcus Vance',
    assignedToId: 'usr-agent-1',
    assignedToName: 'David Chen',
    createdAt: daysAgo(8, 15),
    updatedAt: daysAgo(5, 11),
    resolvedAt: daysAgo(5, 11),
    attachments: [],
    comments: [],
    timeline: [
      {
        id: 'tl-601',
        type: 'CREATED',
        actorName: 'Marcus Vance',
        summary: 'Ticket created with High priority',
        timestamp: daysAgo(8, 15),
      },
      {
        id: 'tl-602',
        type: 'STATUS_CHANGED',
        actorName: 'David Chen',
        summary: 'Status moved to Resolved after blocking publisher ID',
        timestamp: daysAgo(5, 11),
      },
    ],
  },
  {
    id: 'tkt-1007',
    ticketNumber: 'TKT-1007',
    title: 'Conference room 3B wireless display receiver offline',
    description:
      'HDMI fallback works, but wireless screen mirroring fails to discover the Room 3B receiver during morning standups.',
    category: 'Hardware',
    priority: 'MEDIUM',
    status: 'OPEN',
    requesterId: 'usr-req-1',
    requesterName: 'Elena Rostova',
    assignedToId: 'usr-agent-2',
    assignedToName: 'Priya Nair',
    createdAt: daysAgo(10, 9),
    updatedAt: daysAgo(9, 12),
    resolvedAt: null,
    attachments: [],
    comments: [],
    timeline: [
      {
        id: 'tl-701',
        type: 'CREATED',
        actorName: 'Elena Rostova',
        summary: 'Ticket created with Medium priority',
        timestamp: daysAgo(10, 9),
      },
    ],
  },
  {
    id: 'tkt-1008',
    ticketNumber: 'TKT-1008',
    title: 'Terraform remote state lock stuck in sandbox account',
    description:
      'Pipeline run crashed mid-apply on the sandbox VPC stack. Need DynamoDB lock inspection and safe release before next deployment.',
    category: 'Infrastructure',
    priority: 'MEDIUM',
    status: 'CLOSED',
    requesterId: 'usr-agent-1',
    requesterName: 'David Chen',
    assignedToId: 'usr-agent-1',
    assignedToName: 'David Chen',
    createdAt: daysAgo(14, 11),
    updatedAt: daysAgo(11, 16),
    resolvedAt: daysAgo(12, 17),
    attachments: [],
    comments: [],
    timeline: [
      {
        id: 'tl-801',
        type: 'CREATED',
        actorName: 'David Chen',
        summary: 'Ticket created with Medium priority',
        timestamp: daysAgo(14, 11),
      },
      {
        id: 'tl-802',
        type: 'STATUS_CHANGED',
        actorName: 'David Chen',
        summary: 'Status moved to Resolved',
        timestamp: daysAgo(12, 17),
      },
      {
        id: 'tl-803',
        type: 'STATUS_CHANGED',
        actorName: 'Maya Rao',
        summary: 'Status moved to Closed',
        timestamp: daysAgo(11, 16),
      },
    ],
  },
  {
    id: 'tkt-1009',
    ticketNumber: 'TKT-1009',
    title: 'Request read-only IAM role for cost dashboard audit',
    description:
      'Quarterly FinOps review requires read-only access to Cost Explorer and CloudWatch billing metrics for two finance leads.',
    category: 'Access Management',
    priority: 'LOW',
    status: 'CLOSED',
    requesterId: 'usr-req-2',
    requesterName: 'Marcus Vance',
    assignedToId: 'usr-agent-2',
    assignedToName: 'Priya Nair',
    createdAt: daysAgo(22, 10),
    updatedAt: daysAgo(18, 15),
    resolvedAt: daysAgo(19, 13),
    attachments: [],
    comments: [],
    timeline: [
      {
        id: 'tl-901',
        type: 'CREATED',
        actorName: 'Marcus Vance',
        summary: 'Ticket created with Low priority',
        timestamp: daysAgo(22, 10),
      },
    ],
  },
  {
    id: 'tkt-1010',
    ticketNumber: 'TKT-1010',
    title: 'Add printer queue label update for Floor 2 mailroom',
    description:
      'Update default duplex driver description from "Mailroom Old" to "Mailroom Color MFP" in the company directory.',
    category: 'Other',
    priority: 'LOW',
    status: 'OPEN',
    requesterId: 'usr-req-1',
    requesterName: 'Elena Rostova',
    assignedToId: null,
    assignedToName: null,
    createdAt: daysAgo(35, 10),
    updatedAt: daysAgo(35, 10),
    resolvedAt: null,
    attachments: [],
    comments: [],
    timeline: [
      {
        id: 'tl-1001',
        type: 'CREATED',
        actorName: 'Elena Rostova',
        summary: 'Ticket created with Low priority',
        timestamp: daysAgo(35, 10),
      },
    ],
  },
  {
    id: 'tkt-1011',
    ticketNumber: 'TKT-1011',
    title: 'Staging ECS container health check flapping after deploy',
    description:
      'Target group marks staging tasks unhealthy every 4 minutes under light smoke traffic. Need review of readiness endpoint timeout.',
    category: 'Infrastructure',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    requesterId: 'usr-agent-1',
    requesterName: 'David Chen',
    assignedToId: 'usr-agent-1',
    assignedToName: 'David Chen',
    createdAt: daysAgo(5, 11),
    updatedAt: daysAgo(0, 8),
    resolvedAt: null,
    attachments: [],
    comments: [],
    timeline: [
      {
        id: 'tl-1101',
        type: 'CREATED',
        actorName: 'David Chen',
        summary: 'Ticket created with High priority',
        timestamp: daysAgo(5, 11),
      },
    ],
  },
  {
    id: 'tkt-1012',
    ticketNumber: 'TKT-1012',
    title: 'Renew internal wildcard TLS certificate before expiry',
    description:
      'Monitoring indicates the internal *.corp.ticketdesk.io wildcard certificate expires in 14 days. Schedule automated rotation verification.',
    category: 'Security',
    priority: 'MEDIUM',
    status: 'CLOSED',
    requesterId: 'usr-admin-1',
    requesterName: 'Maya Rao',
    assignedToId: 'usr-agent-1',
    assignedToName: 'David Chen',
    createdAt: daysAgo(45, 9),
    updatedAt: daysAgo(40, 14),
    resolvedAt: daysAgo(41, 14),
    attachments: [],
    comments: [],
    timeline: [
      {
        id: 'tl-1201',
        type: 'CREATED',
        actorName: 'Maya Rao',
        summary: 'Ticket created with Medium priority',
        timestamp: daysAgo(45, 9),
      },
    ],
  },
];

export const SEED_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'ntf-1',
    title: 'Critical ticket updated',
    message: 'David Chen replied to TKT-1001 regarding the VPN gateway timeout mismatch.',
    type: 'COMMENT',
    read: false,
    ticketId: 'tkt-1001',
    createdAt: daysAgo(0, 11),
  },
  {
    id: 'ntf-2',
    title: 'Unassigned High priority ticket',
    message: 'TKT-1003 (Finance shared mailbox bounce) is awaiting agent assignment.',
    type: 'ALERT',
    read: false,
    ticketId: 'tkt-1003',
    createdAt: daysAgo(3, 13),
  },
  {
    id: 'ntf-3',
    title: 'Ticket resolved',
    message: 'TKT-1005 (PostgreSQL client driver) was moved to Resolved and awaits confirmation.',
    type: 'STATUS',
    read: false,
    ticketId: 'tkt-1005',
    createdAt: daysAgo(1, 9),
  },
  {
    id: 'ntf-4',
    title: 'Assignment confirmed',
    message: 'Priya Nair was assigned to TKT-1004 (MacBook Pro battery replacement).',
    type: 'ASSIGNMENT',
    read: true,
    ticketId: 'tkt-1004',
    createdAt: daysAgo(4, 11),
  },
  {
    id: 'ntf-5',
    title: 'Weekly SLA summary ready',
    message: 'Three tickets closed this cycle with zero escalations past target resolution.',
    type: 'INFO',
    read: true,
    createdAt: daysAgo(7, 8),
  },
];

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'light',
  compactTables: false,
  defaultPageSize: 10,
  notifications: {
    emailOnAssignment: true,
    emailOnStatusChange: true,
    emailOnComment: true,
    criticalAlerts: true,
    weeklyDigest: false,
  },
};
