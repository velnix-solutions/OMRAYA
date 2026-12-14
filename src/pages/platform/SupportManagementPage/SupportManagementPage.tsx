import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PlatformAdminShell } from '../../../components/Shell/PlatformAdminShell';
import { useApp } from '../../../context/AppContext';
import { AnimatedDrawer } from '../../../components/motion/AnimatedDrawer';
import { AnimatedNumber } from '../../../components/motion/AnimatedNumber';
import { SkeletonShimmer } from '../../../components/motion/SkeletonShimmer';
import { StaggerContainer, StaggerItem } from '../../../components/motion/StaggerContainer';
import {
  chartTransition,
  microTransition,
  pageExitTransition,
  pageTransition,
} from '../../../animations/transitions';
import { collapseVariants, messageBubbleVariants } from '../../../animations/variants';

type RoleModeOption = 'PLATFORM_ADMIN' | 'AGENCY_ADMIN' | 'AGENT_BLOCKED';
type ViewStateOption = 'ready' | 'loading' | 'empty';

type TicketPriority = 'Critical' | 'High' | 'Medium' | 'Low';
type TicketStatus =
  | 'Open'
  | 'Assigned'
  | 'In Progress'
  | 'Waiting for Customer'
  | 'Resolved'
  | 'Closed'
  | 'Reopened';
type TicketCategory =
  | 'Account & Access'
  | 'Lead Management'
  | 'AI & Chatbot'
  | 'Integrations'
  | 'Technical Support'
  | 'General Inquiry';

interface TicketMessage {
  sender: string;
  role: string;
  ts: string;
  internal: boolean;
  text: string;
}

interface TicketTimelineEvent {
  event: string;
  user: string;
  ts: string;
}

interface SupportTicket {
  id: string;
  subject: string;
  agency: string;
  agencyId: string;
  requester: string;
  email: string;
  reqRole: string;
  category: TicketCategory;
  priority: TicketPriority;
  assignedTo: string;
  created: string;
  updated: string;
  status: TicketStatus;
  desc: string;
  messages: TicketMessage[];
  timeline: TicketTimelineEvent[];
}

const INITIAL_TICKETS: SupportTicket[] = [
  {
    id: 'TKT-2041',
    subject: 'WhatsApp Business Webhook Token Expired',
    agency: 'Oasis Realty Group',
    agencyId: 'AG-018',
    requester: 'Rami Al Mansoor',
    email: 'rami@oasisrealty.ae',
    reqRole: 'Agency Admin',
    category: 'Integrations',
    priority: 'High',
    assignedTo: 'Saeed Al Nuaimi',
    created: '2026-12-13 09:45',
    updated: '2026-12-13 10:32',
    status: 'In Progress',
    desc: 'Inbound WhatsApp messages stopped syncing to our lead queue at 09:40 UTC after token rotation.',
    messages: [
      {
        sender: 'Rami Al Mansoor',
        role: 'Agency Admin',
        ts: '09:45 UTC',
        internal: false,
        text: 'Our WhatsApp Business integration started returning 401 errors this morning.',
      },
      {
        sender: 'Saeed Al Nuaimi',
        role: 'Platform Admin',
        ts: '09:58 UTC',
        internal: true,
        text: 'Checked Integration Logs (EVT-5040). OAuth token expired; guiding agency admin through re-auth.',
      },
      {
        sender: 'Saeed Al Nuaimi',
        role: 'Platform Admin',
        ts: '10:04 UTC',
        internal: false,
        text: 'Hi Rami, we see the expired Meta token on our end. Please re-authorize in Integration Settings and let us know once done.',
      },
    ],
    timeline: [
      { event: 'Ticket Created', user: 'Rami Al Mansoor', ts: '2026-12-13 09:45 UTC' },
      { event: 'Ticket Assigned to Saeed Al Nuaimi', user: 'System', ts: '2026-12-13 09:47 UTC' },
      { event: 'Status Changed to In Progress', user: 'Saeed Al Nuaimi', ts: '2026-12-13 09:58 UTC' },
      { event: 'Internal Note Added', user: 'Saeed Al Nuaimi', ts: '2026-12-13 09:58 UTC' },
      { event: 'Support Reply Sent', user: 'Saeed Al Nuaimi', ts: '2026-12-13 10:04 UTC' },
    ],
  },
  {
    id: 'TKT-2040',
    subject: 'AI Chatbot Greeting Customization Question',
    agency: 'Skyline Properties',
    agencyId: 'AG-004',
    requester: 'Tariq Hassan',
    email: 'tariq@skyline.ae',
    reqRole: 'Agency Admin',
    category: 'AI & Chatbot',
    priority: 'Low',
    assignedTo: 'Huda Al Kaabi',
    created: '2026-12-13 08:20',
    updated: '2026-12-13 09:15',
    status: 'Waiting for Customer',
    desc: 'Can we configure separate Arabic and English greeting messages for our Marina landing page widget?',
    messages: [
      {
        sender: 'Tariq Hassan',
        role: 'Agency Admin',
        ts: '08:20 UTC',
        internal: false,
        text: 'Looking to set bilingual greetings on the chatbot widget.',
      },
      {
        sender: 'Huda Al Kaabi',
        role: 'Platform Admin',
        ts: '09:15 UTC',
        internal: false,
        text: 'Yes! Under Settings > AI Chatbot, enable Bilingual Greeting and confirm if you need RTL preview enabled.',
      },
    ],
    timeline: [
      { event: 'Ticket Created', user: 'Tariq Hassan', ts: '2026-12-13 08:20 UTC' },
      {
        event: 'Status Changed to Waiting for Customer',
        user: 'Huda Al Kaabi',
        ts: '2026-12-13 09:15 UTC',
      },
    ],
  },
  {
    id: 'TKT-2039',
    subject: 'Lead Assignment Rule Not Triggering for Night Leads',
    agency: 'Marina Crest Homes',
    agencyId: 'AG-021',
    requester: 'Lina Farooq',
    email: 'lina@marinacrest.ae',
    reqRole: 'Manager',
    category: 'Lead Management',
    priority: 'High',
    assignedTo: 'Unassigned',
    created: '2026-12-13 07:10',
    updated: '2026-12-13 07:10',
    status: 'Open',
    desc: 'Leads arriving after 22:00 GST remained unassigned instead of routing to the on-call team.',
    messages: [
      {
        sender: 'Lina Farooq',
        role: 'Manager',
        ts: '07:10 UTC',
        internal: false,
        text: 'Three leads from last night stayed in Unassigned queue.',
      },
    ],
    timeline: [{ event: 'Ticket Created', user: 'Lina Farooq', ts: '2026-12-13 07:10 UTC' }],
  },
  {
    id: 'TKT-2038',
    subject: 'Unable to Access Agency Workspace After Password Reset',
    agency: 'Desert Rose Estates',
    agencyId: 'AG-042',
    requester: 'Mona Al Suwaidi',
    email: 'mona@desertrose.ae',
    reqRole: 'Agency Admin',
    category: 'Account & Access',
    priority: 'Medium',
    assignedTo: 'Saeed Al Nuaimi',
    created: '2026-12-12 16:40',
    updated: '2026-12-12 17:15',
    status: 'Resolved',
    desc: 'Workspace showed pending activation after completing password reset.',
    messages: [
      {
        sender: 'Mona Al Suwaidi',
        role: 'Agency Admin',
        ts: '16:40 UTC',
        internal: false,
        text: 'Getting a pending screen after resetting my password.',
      },
      {
        sender: 'Saeed Al Nuaimi',
        role: 'Platform Admin',
        ts: '17:15 UTC',
        internal: false,
        text: 'Resolved: Completed workspace activation and verified login access.',
      },
    ],
    timeline: [
      { event: 'Ticket Created', user: 'Mona Al Suwaidi', ts: '2026-12-12 16:40 UTC' },
      { event: 'Ticket Resolved', user: 'Saeed Al Nuaimi', ts: '2026-12-12 17:15 UTC' },
    ],
  },
  {
    id: 'TKT-2037',
    subject: 'Website Form Origin Allowlist Update',
    agency: 'Al Noor Brokerage',
    agencyId: 'AG-011',
    requester: 'Zaid Al Hashimi',
    email: 'zaid@alnoor.ae',
    reqRole: 'Agency Admin',
    category: 'Integrations',
    priority: 'Medium',
    assignedTo: 'Huda Al Kaabi',
    created: '2026-12-12 14:05',
    updated: '2026-12-12 15:20',
    status: 'Assigned',
    desc: 'Please add our new subdomain listings.alnoor.ae to the Website Lead Forms allowlist.',
    messages: [
      {
        sender: 'Zaid Al Hashimi',
        role: 'Agency Admin',
        ts: '14:05 UTC',
        internal: false,
        text: 'Need to whitelist listings.alnoor.ae.',
      },
    ],
    timeline: [
      { event: 'Ticket Created', user: 'Zaid Al Hashimi', ts: '2026-12-12 14:05 UTC' },
      {
        event: 'Ticket Assigned to Huda Al Kaabi',
        user: 'Saeed Al Nuaimi',
        ts: '2026-12-12 15:20 UTC',
      },
    ],
  },
  {
    id: 'TKT-2036',
    subject: 'CSV Export Formatting for Arabic Property Names',
    agency: 'Skyline Properties',
    agencyId: 'AG-004',
    requester: 'Tariq Hassan',
    email: 'tariq@skyline.ae',
    reqRole: 'Agency Admin',
    category: 'General Inquiry',
    priority: 'Low',
    assignedTo: 'Huda Al Kaabi',
    created: '2026-12-11 11:30',
    updated: '2026-12-11 14:00',
    status: 'Closed',
    desc: 'Requested UTF-8 BOM support for Excel CSV exports.',
    messages: [
      {
        sender: 'Huda Al Kaabi',
        role: 'Platform Admin',
        ts: '14:00 UTC',
        internal: false,
        text: 'UTF-8 BOM is now enabled on all agency CSV exports.',
      },
    ],
    timeline: [
      { event: 'Ticket Created', user: 'Tariq Hassan', ts: '2026-12-11 11:30 UTC' },
      { event: 'Ticket Closed', user: 'Huda Al Kaabi', ts: '2026-12-11 14:00 UTC' },
    ],
  },
];

const AGENCY_LIST = [
  'Skyline Properties',
  'Oasis Realty Group',
  'Marina Crest Homes',
  'Desert Rose Estates',
  'Al Noor Brokerage',
];

const CATEGORY_LIST: TicketCategory[] = [
  'Account & Access',
  'Lead Management',
  'AI & Chatbot',
  'Integrations',
  'Technical Support',
  'General Inquiry',
];

const WEEKLY_TREND = [
  { label: 'W1', height: 36, y: 64, highlight: false },
  { label: 'W2', height: 52, y: 48, highlight: false },
  { label: 'W3', height: 44, y: 56, highlight: false },
  { label: 'W4', height: 66, y: 34, highlight: false },
  { label: 'W5', height: 58, y: 42, highlight: false },
  { label: 'W6', height: 72, y: 28, highlight: true },
];

function priorityBadgeClass(p: TicketPriority): string {
  if (p === 'Critical') return 'bg-error text-on-error';
  if (p === 'High') return 'bg-warning-tint text-on-warning-tint';
  if (p === 'Medium') return 'bg-blue-tint text-on-blue-tint';
  return 'bg-cloud-white text-slate-gray border border-border';
}

function statusBadgeClass(s: TicketStatus): string {
  if (s === 'Resolved' || s === 'Closed') return 'bg-success-tint text-on-success-tint';
  if (s === 'Waiting for Customer' || s === 'Reopened')
    return 'bg-warning-tint text-on-warning-tint';
  if (s === 'Open') return 'bg-blue-tint text-on-blue-tint';
  return 'bg-cyan-tint text-on-cyan-tint';
}

export const SupportManagementPage: React.FC = () => {
  const { navigate, showToast, downloadCsv } = useApp();

  const [tickets, setTickets] = useState<SupportTicket[]>(INITIAL_TICKETS);
  const [search, setSearch] = useState('');
  const [roleMode, setRoleMode] = useState<RoleModeOption>('PLATFORM_ADMIN');
  const [viewState, setViewState] = useState<ViewStateOption>('ready');

  // Filter fields
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [assignedFilter, setAssignedFilter] = useState('ALL');
  const [agencyFilter, setAgencyFilter] = useState('ALL');
  const [rangeFilter, setRangeFilter] = useState<'30d' | '7d' | 'today'>('30d');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  // Drawer state: either viewing a ticket ID or creating a new ticket
  const [drawerMode, setDrawerMode] = useState<'none' | 'detail' | 'create'>('none');
  const [activeTicketId, setActiveTicketId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyVisibility, setReplyVisibility] = useState<'public' | 'internal'>('public');

  // Create Ticket Form state
  const [newAgency, setNewAgency] = useState('Skyline Properties');
  const [newRequester, setNewRequester] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newCategory, setNewCategory] = useState<TicketCategory>('Account & Access');
  const [newPriority, setNewPriority] = useState<TicketPriority>('Medium');
  const [newDescription, setNewDescription] = useState('');
  const prefersReducedMotion = useReducedMotion();

  const activeTicket = useMemo(
    () => tickets.find((t) => t.id === activeTicketId) ?? null,
    [tickets, activeTicketId],
  );

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = tickets.filter((t) => {
      if (roleMode === 'AGENCY_ADMIN' && t.agency !== 'Skyline Properties') return false;
      if (rangeFilter === 'today' && !t.created.startsWith('2026-12-13')) return false;
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
      if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
      if (assignedFilter !== 'ALL' && t.assignedTo !== assignedFilter) return false;
      if (agencyFilter !== 'ALL' && t.agency !== agencyFilter) return false;
      if (
        q &&
        !t.id.toLowerCase().includes(q) &&
        !t.subject.toLowerCase().includes(q) &&
        !t.agency.toLowerCase().includes(q) &&
        !t.requester.toLowerCase().includes(q) &&
        !t.assignedTo.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) =>
      sortOrder === 'newest'
        ? b.created.localeCompare(a.created)
        : a.created.localeCompare(b.created),
    );
  }, [
    tickets,
    roleMode,
    rangeFilter,
    statusFilter,
    priorityFilter,
    categoryFilter,
    assignedFilter,
    agencyFilter,
    search,
    sortOrder,
  ]);

  const summary = useMemo(() => {
    return {
      total: filteredTickets.length,
      open: filteredTickets.filter((t) => t.status === 'Open' || t.status === 'Reopened').length,
      inProgress: filteredTickets.filter(
        (t) =>
          t.status === 'In Progress' ||
          t.status === 'Assigned' ||
          t.status === 'Waiting for Customer',
      ).length,
      highPriority: filteredTickets.filter(
        (t) =>
          (t.priority === 'High' || t.priority === 'Critical') &&
          t.status !== 'Resolved' &&
          t.status !== 'Closed',
      ).length,
      resolved: filteredTickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed')
        .length,
    };
  }, [filteredTickets]);

  const categoryBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of filteredTickets) {
      counts.set(t.category, (counts.get(t.category) || 0) + 1);
    }
    const total = filteredTickets.length || 1;
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([cat, count]) => ({
        category: cat,
        count,
        pct: ((count / total) * 100).toFixed(1),
      }));
  }, [filteredTickets]);

  const adminWorkload = useMemo(() => {
    const isClosed = (s: TicketStatus) => s === 'Resolved' || s === 'Closed';
    return {
      saeed: tickets.filter((t) => t.assignedTo === 'Saeed Al Nuaimi' && !isClosed(t.status))
        .length,
      huda: tickets.filter((t) => t.assignedTo === 'Huda Al Kaabi' && !isClosed(t.status)).length,
    };
  }, [tickets]);

  const activeChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; value: string; clear: () => void }> = [];
    if (statusFilter !== 'ALL') {
      chips.push({
        key: 'status',
        label: 'Status',
        value: statusFilter,
        clear: () => {
          setStatusFilter('ALL');
          setCurrentPage(1);
        },
      });
    }
    if (priorityFilter !== 'ALL') {
      chips.push({
        key: 'priority',
        label: 'Priority',
        value: priorityFilter,
        clear: () => {
          setPriorityFilter('ALL');
          setCurrentPage(1);
        },
      });
    }
    if (categoryFilter !== 'ALL') {
      chips.push({
        key: 'category',
        label: 'Category',
        value: categoryFilter,
        clear: () => {
          setCategoryFilter('ALL');
          setCurrentPage(1);
        },
      });
    }
    if (assignedFilter !== 'ALL') {
      chips.push({
        key: 'assignee',
        label: 'Assignee',
        value: assignedFilter,
        clear: () => {
          setAssignedFilter('ALL');
          setCurrentPage(1);
        },
      });
    }
    if (agencyFilter !== 'ALL') {
      chips.push({
        key: 'agency',
        label: 'Agency',
        value: agencyFilter,
        clear: () => {
          setAgencyFilter('ALL');
          setCurrentPage(1);
        },
      });
    }
    return chips;
  }, [statusFilter, priorityFilter, categoryFilter, assignedFilter, agencyFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredTickets.length / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedTickets = filteredTickets.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleRoleChange = (mode: RoleModeOption) => {
    setRoleMode(mode);
    setCurrentPage(1);
    setDrawerMode('none');
  };

  const clearFilters = () => {
    setStatusFilter('ALL');
    setPriorityFilter('ALL');
    setCategoryFilter('ALL');
    setAssignedFilter('ALL');
    setAgencyFilter('ALL');
    setRangeFilter('30d');
    setSortOrder('newest');
    setSearch('');
    setViewState('ready');
    setCurrentPage(1);
  };

  const refreshTickets = () => {
    setViewState('loading');
    window.setTimeout(() => {
      setViewState('ready');
      showToast('Support queue refreshed.', 'success');
    }, 350);
  };

  const exportTickets = () => {
    const headers = [
      'Ticket ID',
      'Subject',
      'Agency',
      'Submitted By',
      'Category',
      'Priority',
      'Assigned To',
      'Updated',
      'Status',
    ];
    const rows = filteredTickets.map((t) => [
      t.id,
      t.subject,
      t.agency,
      t.requester,
      t.category,
      t.priority,
      t.assignedTo,
      t.updated,
      t.status,
    ]);
    downloadCsv('omraya-support-tickets.csv', headers, rows);
  };

  const openTicketDrawer = (id: string) => {
    setActiveTicketId(id);
    setReplyText('');
    setReplyVisibility('public');
    setDrawerMode('detail');
  };

  const openCreateTicketDrawer = () => {
    setNewAgency(roleMode === 'AGENCY_ADMIN' ? 'Skyline Properties' : 'Skyline Properties');
    setNewRequester(roleMode === 'AGENCY_ADMIN' ? 'Tariq Hassan' : '');
    setNewSubject('');
    setNewCategory('Account & Access');
    setNewPriority('Medium');
    setNewDescription('');
    setDrawerMode('create');
  };

  const updateTicketField = (
    id: string,
    field: 'assignedTo' | 'priority',
    value: string,
  ) => {
    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const eventText =
          field === 'assignedTo'
            ? `Ticket Assigned to ${value}`
            : `Priority Updated to ${value}`;
        return {
          ...t,
          [field]: value,
          updated: '2026-12-13 10:40',
          timeline: [
            ...t.timeline,
            {
              event: eventText,
              user: 'Saeed Al Nuaimi',
              ts: '2026-12-13 10:40 UTC',
            },
          ],
        };
      }),
    );
    showToast(`Updated ${id}.`, 'success');
  };

  const updateTicketStatus = (id: string, newStatus: TicketStatus) => {
    if (newStatus === 'Resolved' && !replyText.trim()) {
      showToast('Please enter a resolution summary in the reply box before resolving.', 'error');
      return;
    }

    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const nextMessages =
          newStatus === 'Resolved' && replyText.trim()
            ? [
                ...t.messages,
                {
                  sender: 'Saeed Al Nuaimi',
                  role: 'Platform Admin',
                  ts: '10:40 UTC',
                  internal: false,
                  text: replyText.trim(),
                },
              ]
            : t.messages;

        return {
          ...t,
          status: newStatus,
          updated: '2026-12-13 10:40',
          messages: nextMessages,
          timeline: [
            ...t.timeline,
            {
              event: `Status Changed to ${newStatus}`,
              user: 'Saeed Al Nuaimi',
              ts: '2026-12-13 10:40 UTC',
            },
          ],
        };
      }),
    );
    if (newStatus === 'Resolved') {
      setReplyText('');
    }
    showToast(`Ticket ${id} marked ${newStatus}.`, 'success');
  };

  const sendTicketMessage = (e: React.FormEvent, id: string) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed) return;
    const isAgencyAdmin = roleMode === 'AGENCY_ADMIN';
    const internal = !isAgencyAdmin && replyVisibility === 'internal';
    const senderName = isAgencyAdmin ? 'Tariq Hassan' : 'Saeed Al Nuaimi';
    const senderRole = isAgencyAdmin ? 'Agency Admin' : 'Platform Admin';

    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        return {
          ...t,
          updated: '2026-12-13 10:40',
          messages: [
            ...t.messages,
            {
              sender: senderName,
              role: senderRole,
              ts: '10:40 UTC',
              internal,
              text: trimmed,
            },
          ],
          timeline: [
            ...t.timeline,
            {
              event: internal ? 'Internal Note Added' : 'Support Reply Sent',
              user: senderName,
              ts: '2026-12-13 10:40 UTC',
            },
          ],
        };
      }),
    );
    setReplyText('');
    showToast(internal ? 'Internal note added.' : 'Reply sent.', 'success');
  };

  const submitNewTicket = (e: React.FormEvent) => {
    e.preventDefault();
    const req = newRequester.trim();
    const subj = newSubject.trim();
    const desc = newDescription.trim();
    if (!req || !subj || !desc) {
      showToast('Please complete Requester, Subject, and Description.', 'error');
      return;
    }
    const newId = `TKT-${2042 + tickets.length}`;
    const createdTicket: SupportTicket = {
      id: newId,
      subject: subj,
      agency: newAgency,
      agencyId: 'AG-004',
      requester: req,
      email: 'requester@agency.ae',
      reqRole: 'Agency Admin',
      category: newCategory,
      priority: newPriority,
      assignedTo: 'Unassigned',
      created: '2026-12-13 10:40',
      updated: '2026-12-13 10:40',
      status: 'Open',
      desc,
      messages: [
        {
          sender: req,
          role: 'Agency Admin',
          ts: '10:40 UTC',
          internal: false,
          text: desc,
        },
      ],
      timeline: [{ event: 'Ticket Created', user: req, ts: '2026-12-13 10:40 UTC' }],
    };

    setTickets((prev) => [createdTicket, ...prev]);
    setCurrentPage(1);
    setDrawerMode('none');
    showToast(`Ticket ${newId} created.`, 'success');
  };

  const isAgencyAdmin = roleMode === 'AGENCY_ADMIN';

  return (
    <PlatformAdminShell
      breadcrumb="Support Management"
      searchValue={search}
      onSearchChange={(val) => {
        setSearch(val);
        setCurrentPage(1);
      }}
      searchPlaceholder="Search Ticket ID, subject, agency, or requester..."
    >
      <div className="max-w-[1440px] mx-auto pb-16 flex flex-col gap-gutter-lg">
        {/* 403 ACCESS DENIED STATE */}
        <AnimatePresence mode="wait">
          {roleMode === 'AGENT_BLOCKED' ? (
            <motion.section
              key="blocked"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={pageTransition}
              className="bg-pure-white border border-error rounded-lg p-gutter-xl flex flex-col items-center justify-center gap-gutter-md text-center"
            >
              <div className="w-12 h-12 rounded-full bg-error text-on-error flex items-center justify-center">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  gpp_bad
                </span>
              </div>
              <h1 className="font-headline text-headline-md text-midnight">
                403 — Insufficient Permissions
              </h1>
              <p className="font-body text-body-md text-slate-gray max-w-lg">
                Platform-wide Support Management is restricted to authorized Platform Administrators
                and permitted Agency Admins.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => navigate('dashboard')}
                  className="h-10 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy inline-flex items-center hover:bg-cloud-white whitespace-nowrap shrink-0"
                >
                  Return to Agency Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => handleRoleChange('PLATFORM_ADMIN')}
                  className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover whitespace-nowrap shrink-0"
                >
                  Restore Platform Admin
                </button>
              </div>
            </motion.section>
          ) : (
            <motion.div
              key="main"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
              transition={pageTransition}
              className="flex flex-col gap-gutter-lg"
            >
              {/* AGENCY ADMIN SCOPED BANNER */}
              <AnimatePresence>
                {isAgencyAdmin && (
                  <motion.div
                    variants={collapseVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="overflow-hidden"
                  >
                    <div className="bg-blue-tint border border-royal-blue rounded-lg px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-sm">
                        <span
                          className="material-symbols-outlined text-title-md text-on-blue-tint"
                          aria-hidden="true"
                        >
                          verified_user
                        </span>
                        <span className="font-body text-body-sm text-on-blue-tint">
                          Scoped View (Agency Admin): Showing tickets for{' '}
                          <strong>Skyline Properties</strong> only. Internal admin notes are hidden.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRoleChange('PLATFORM_ADMIN')}
                        className="font-body text-label-md text-on-blue-tint underline whitespace-nowrap shrink-0"
                      >
                        Switch to Platform Admin
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

            {/* 3. PAGE HEADER */}
            <section className="flex flex-col xl:flex-row xl:items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h1 className="font-headline text-headline-md text-midnight">
                  Support Management
                </h1>
                <p className="font-body text-body-md text-slate-gray">
                  Manage agency support requests, resolve reported issues, and monitor support
                  activity across OMRAYA.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={refreshTickets}
                  className="h-10 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy inline-flex items-center gap-gutter-xs hover:bg-cloud-white transition-colors whitespace-nowrap shrink-0"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    refresh
                  </span>
                  <span>Refresh</span>
                </button>

                <button
                  type="button"
                  onClick={exportTickets}
                  className="h-10 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy inline-flex items-center gap-gutter-xs hover:bg-cloud-white transition-colors whitespace-nowrap shrink-0"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    download
                  </span>
                  <span>Export Tickets</span>
                </button>

                <button
                  type="button"
                  onClick={openCreateTicketDrawer}
                  className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md inline-flex items-center gap-gutter-xs hover:bg-royal-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan transition-colors whitespace-nowrap shrink-0"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    add_circle
                  </span>
                  <span>Create Ticket</span>
                </button>
              </div>
            </section>

            {/* 4. FIVE SUPPORT SUMMARY CARDS */}
            <StaggerContainer
              aria-label="Support Summary"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md"
            >
              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">Total Tickets</span>
                  <span className="font-headline text-headline-md text-midnight tabular-nums">
                    <AnimatedNumber value={summary.total} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">Recorded requests</span>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">Open Tickets</span>
                  <span className="font-headline text-headline-md text-royal-blue tabular-nums">
                    <AnimatedNumber value={summary.open} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">
                    Awaiting resolution
                  </span>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">In Progress</span>
                  <span className="font-headline text-headline-md text-deep-navy tabular-nums">
                    <AnimatedNumber value={summary.inProgress} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">Currently handled</span>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">High Priority</span>
                  <span className="font-headline text-headline-md text-error tabular-nums">
                    <AnimatedNumber value={summary.highPriority} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">
                    Open high / critical
                  </span>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">Resolved Tickets</span>
                  <span className="font-headline text-headline-md text-on-success-tint tabular-nums">
                    <AnimatedNumber value={summary.resolved} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">
                    Successfully resolved
                  </span>
                </div>
              </StaggerItem>
            </StaggerContainer>

            {/* 6. SEARCH & FILTERS TOOLBAR */}
            <section
              aria-label="Ticket Filters"
              className="bg-pure-white border border-border rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-xs">
                  <span
                    className="material-symbols-outlined text-title-md text-deep-navy"
                    aria-hidden="true"
                  >
                    filter_list
                  </span>
                  <h2 className="font-headline text-title-md text-midnight">
                    Filter Support Tickets
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <div className="flex items-center gap-gutter-xs">
                    <label
                      htmlFor="support-role-preview"
                      className="font-body text-body-sm text-slate-gray"
                    >
                      Permission View:
                    </label>
                    <select
                      id="support-role-preview"
                      value={roleMode}
                      onChange={(e) => handleRoleChange(e.target.value as RoleModeOption)}
                      className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-deep-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                    >
                      <option value="PLATFORM_ADMIN">Role: Platform Admin</option>
                      <option value="AGENCY_ADMIN">Role: Agency Admin (Scoped)</option>
                      <option value="AGENT_BLOCKED">Role: Agent (403 Blocked)</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-gutter-xs">
                    <label
                      htmlFor="view-state-select"
                      className="font-body text-body-sm text-slate-gray"
                    >
                      State:
                    </label>
                    <select
                      id="view-state-select"
                      value={viewState}
                      onChange={(e) => setViewState(e.target.value as ViewStateOption)}
                      className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-deep-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                    >
                      <option value="ready">Live Data</option>
                      <option value="loading">Loading</option>
                      <option value="empty">No Tickets Available</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-gutter-sm">
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by status"
                  className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="Open">Open</option>
                  <option value="Assigned">Assigned</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Waiting for Customer">Waiting for Customer</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Closed">Closed</option>
                  <option value="Reopened">Reopened</option>
                </select>

                <select
                  value={priorityFilter}
                  onChange={(e) => {
                    setPriorityFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by priority"
                  className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                >
                  <option value="ALL">All Priorities</option>
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>

                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by category"
                  className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                >
                  <option value="ALL">All Categories</option>
                  {CATEGORY_LIST.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <select
                  value={assignedFilter}
                  onChange={(e) => {
                    setAssignedFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by assigned administrator"
                  className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                >
                  <option value="ALL">All Assignees</option>
                  <option value="Saeed Al Nuaimi">Saeed Al Nuaimi</option>
                  <option value="Huda Al Kaabi">Huda Al Kaabi</option>
                  <option value="Unassigned">Unassigned</option>
                </select>

                <select
                  value={agencyFilter}
                  onChange={(e) => {
                    setAgencyFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by agency"
                  className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                >
                  <option value="ALL">All Agencies</option>
                  {AGENCY_LIST.map((ag) => (
                    <option key={ag} value={ag}>
                      {ag}
                    </option>
                  ))}
                </select>

                <select
                  value={rangeFilter}
                  onChange={(e) => {
                    setRangeFilter(e.target.value as '30d' | '7d' | 'today');
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by date range"
                  className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                >
                  <option value="30d">Last 30 Days</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="today">Today</option>
                </select>

                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
                  aria-label="Sort order"
                  className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex flex-wrap items-center gap-gutter-xs">
                  <AnimatePresence initial={false}>
                    {activeChips.map((chip) => (
                      <motion.button
                        key={chip.key}
                        layout
                        type="button"
                        onClick={chip.clear}
                        initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                        transition={microTransition}
                        className="px-gutter-sm py-0.5 rounded-full bg-blue-tint text-on-blue-tint font-mono text-label-sm inline-flex items-center gap-1"
                      >
                        {chip.label}: {chip.value} <span aria-hidden="true">×</span>
                      </motion.button>
                    ))}
                  </AnimatePresence>
                </div>
                <div className="flex items-center gap-gutter-xs">
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-sm text-deep-navy hover:bg-cloud-white whitespace-nowrap shrink-0"
                  >
                    Clear Filters
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentPage(1);
                      showToast('Support filters applied.', 'info');
                    }}
                    className="h-8 px-gutter-sm rounded bg-royal-blue text-on-royal-blue font-body text-label-sm hover:bg-royal-blue-hover whitespace-nowrap shrink-0"
                  >
                    Apply Filters
                  </button>
                </div>
              </div>
            </section>

            {/* LOADING / EMPTY / READY STATES */}
            <AnimatePresence mode="wait">
              {viewState === 'loading' && (
                <motion.section
                  key="loading"
                  initial={prefersReducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={pageExitTransition}
                  className="bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-sm"
                  aria-live="polite"
                >
                  <SkeletonShimmer count={1} itemClassName="h-6 w-48 rounded" />
                  <SkeletonShimmer count={3} className="flex flex-col gap-gutter-sm" itemClassName="h-10 rounded" />
                </motion.section>
              )}

              {viewState === 'empty' && (
                <motion.section
                  key="empty"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={pageTransition}
                  className="bg-pure-white border border-border rounded-lg p-gutter-xl flex flex-col items-center justify-center gap-gutter-md text-center"
                >
                  <span
                    className="material-symbols-outlined text-headline-lg text-slate-gray"
                    aria-hidden="true"
                  >
                    support_agent
                  </span>
                  <h2 className="font-headline text-title-lg text-midnight">
                    No Support Tickets Available
                  </h2>
                  <p className="font-body text-body-md text-slate-gray max-w-md">
                    No tickets match your current filters or search query.
                  </p>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                  >
                    Clear Filters
                  </button>
                </motion.section>
              )}

              {/* READY CONTENT */}
              {viewState === 'ready' && (
                <motion.div
                  key="ready"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={pageTransition}
                  className="flex flex-col gap-gutter-lg"
                >
                {/* 5. SUPPORT TICKET TABLE (Desktop / Tablet) */}
                <section
                  aria-label="Support Ticket Table"
                  className="hidden md:flex bg-pure-white border border-border rounded-lg shadow-sm overflow-hidden flex-col"
                >
                  <div className="px-gutter-lg py-gutter-md border-b border-border flex items-center justify-between">
                    <span className="font-body text-label-md text-deep-navy">
                      Showing {filteredTickets.length}{' '}
                      {filteredTickets.length === 1 ? 'ticket' : 'tickets'}
                    </span>
                    <span className="font-mono text-label-sm text-slate-gray">
                      Tenant-isolated support queue
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-cloud-white border-b border-border">
                        <tr>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-sm font-body text-label-md text-deep-navy"
                          >
                            Ticket ID
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-sm font-body text-label-md text-deep-navy"
                          >
                            Subject
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-sm font-body text-label-md text-deep-navy"
                          >
                            Agency
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-sm font-body text-label-md text-deep-navy"
                          >
                            Submitted By
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-sm font-body text-label-md text-deep-navy"
                          >
                            Category
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-sm font-body text-label-md text-deep-navy"
                          >
                            Priority
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-sm font-body text-label-md text-deep-navy"
                          >
                            Assigned To
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-sm font-body text-label-md text-deep-navy"
                          >
                            Updated
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-sm font-body text-label-md text-deep-navy"
                          >
                            Status
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-sm font-body text-label-md text-deep-navy text-right"
                          >
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border font-body text-body-sm text-midnight">
                        {paginatedTickets.length > 0 ? (
                          paginatedTickets.map((t) => (
                            <tr key={t.id} className="hover:bg-cloud-white/60 transition-colors">
                              <td className="py-gutter-sm px-gutter-sm font-mono text-label-sm text-royal-blue whitespace-nowrap tabular-nums">
                                {t.id}
                              </td>
                              <td className="py-gutter-sm px-gutter-sm font-label text-midnight">
                                {t.subject}
                              </td>
                              <td className="py-gutter-sm px-gutter-sm text-deep-navy whitespace-nowrap">
                                {t.agency}
                              </td>
                              <td className="py-gutter-sm px-gutter-sm text-slate-gray whitespace-nowrap">
                                {t.requester}
                              </td>
                              <td className="py-gutter-sm px-gutter-sm text-slate-gray whitespace-nowrap">
                                {t.category}
                              </td>
                              <td className="py-gutter-sm px-gutter-sm whitespace-nowrap">
                                <span
                                  className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm ${priorityBadgeClass(t.priority)}`}
                                >
                                  {t.priority}
                                </span>
                              </td>
                              <td className="py-gutter-sm px-gutter-sm text-midnight whitespace-nowrap">
                                {t.assignedTo}
                              </td>
                              <td className="py-gutter-sm px-gutter-sm font-mono text-label-sm text-slate-gray whitespace-nowrap tabular-nums">
                                {t.updated}
                              </td>
                              <td className="py-gutter-sm px-gutter-sm whitespace-nowrap">
                                <span
                                  className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm ${statusBadgeClass(t.status)}`}
                                >
                                  {t.status}
                                </span>
                              </td>
                              <td className="py-gutter-sm px-gutter-sm text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => openTicketDrawer(t.id)}
                                  className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-sm text-deep-navy hover:bg-cloud-white transition-colors whitespace-nowrap shrink-0"
                                >
                                  View Details
                                </button>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={10} className="py-gutter-lg text-center text-slate-gray">
                              No support tickets match the active filters.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="px-gutter-lg py-gutter-sm border-t border-border bg-cloud-white/50 flex items-center justify-between gap-gutter-sm">
                    <span className="font-body text-body-sm text-slate-gray tabular-nums">
                      Page {safePage} of {totalPages}
                    </span>
                    <div className="flex items-center gap-gutter-xs">
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white disabled:opacity-50"
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white disabled:opacity-50"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </section>

                {/* MOBILE TICKET CARDS */}
                <section
                  aria-label="Support Ticket Cards"
                  className="md:hidden flex flex-col gap-gutter-sm"
                >
                  {paginatedTickets.length > 0 ? (
                    paginatedTickets.map((t) => (
                      <article
                        key={t.id}
                        className="bg-pure-white border border-border rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-xs"
                      >
                        <div className="flex items-center justify-between gap-gutter-xs">
                          <span className="font-mono text-label-sm text-royal-blue tabular-nums">
                            {t.id}
                          </span>
                          <div className="flex items-center gap-gutter-xs">
                            <span
                              className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm ${priorityBadgeClass(t.priority)}`}
                            >
                              {t.priority}
                            </span>
                            <span
                              className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm ${statusBadgeClass(t.status)}`}
                            >
                              {t.status}
                            </span>
                          </div>
                        </div>
                        <h3 className="font-headline text-title-md text-midnight">{t.subject}</h3>
                        <p className="font-body text-body-sm text-slate-gray">
                          {t.agency} · {t.requester}
                        </p>
                        <div className="flex items-center justify-between pt-gutter-xs border-t border-border">
                          <span className="font-mono text-label-sm text-slate-gray tabular-nums">
                            {t.updated}
                          </span>
                          <button
                            type="button"
                            onClick={() => openTicketDrawer(t.id)}
                            className="h-8 px-gutter-sm rounded border border-border bg-cloud-white font-body text-label-sm text-deep-navy"
                          >
                            View Details
                          </button>
                        </div>
                      </article>
                    ))
                  ) : (
                    <div className="bg-pure-white border border-border rounded-lg p-gutter-lg text-center font-body text-body-sm text-slate-gray">
                      No support tickets match the active filters.
                    </div>
                  )}
                </section>

                {/* 15. SUPPORT ANALYTICS */}
                <section
                  aria-label="Support Analytics"
                  className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
                >
                  <div className="flex flex-col gap-gutter-xs border-b border-border pb-gutter-md">
                    <h2 className="font-headline text-title-lg text-midnight">
                      Support Analytics
                    </h2>
                    <p className="font-body text-body-sm text-slate-gray">
                      Response and resolution times exclude &ldquo;Waiting for Customer&rdquo; hold
                      intervals.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
                    <div className="p-gutter-md rounded-lg border border-border bg-cloud-white/40 flex flex-col gap-gutter-xs">
                      <span className="font-body text-label-md text-slate-gray">
                        Avg First Response
                      </span>
                      <span className="font-headline text-title-lg text-royal-blue tabular-nums">
                        18m
                      </span>
                      <span className="font-body text-body-sm text-slate-gray">
                        First admin reply
                      </span>
                    </div>
                    <div className="p-gutter-md rounded-lg border border-border bg-cloud-white/40 flex flex-col gap-gutter-xs">
                      <span className="font-body text-label-md text-slate-gray">
                        Avg Resolution Time
                      </span>
                      <span className="font-headline text-title-lg text-midnight tabular-nums">
                        3h 42m
                      </span>
                      <span className="font-body text-body-sm text-slate-gray">
                        Excl. customer wait
                      </span>
                    </div>
                    <div className="p-gutter-md rounded-lg border border-border bg-cloud-white/40 flex flex-col gap-gutter-xs">
                      <span className="font-body text-label-md text-slate-gray">
                        Saeed Al Nuaimi
                      </span>
                      <span className="font-headline text-title-lg text-deep-navy tabular-nums">
                        {adminWorkload.saeed} active
                      </span>
                      <span className="font-body text-body-sm text-slate-gray">
                        Assigned workload
                      </span>
                    </div>
                    <div className="p-gutter-md rounded-lg border border-border bg-cloud-white/40 flex flex-col gap-gutter-xs">
                      <span className="font-body text-label-md text-slate-gray">
                        Huda Al Kaabi
                      </span>
                      <span className="font-headline text-title-lg text-deep-navy tabular-nums">
                        {adminWorkload.huda} active
                      </span>
                      <span className="font-body text-body-sm text-slate-gray">
                        Assigned workload
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
                    <div className="border border-border rounded-lg p-gutter-md bg-cloud-white/40 flex flex-col gap-gutter-sm">
                      <h3 className="font-headline text-title-md text-midnight">
                        Tickets Created Over Time
                      </h3>
                      <svg
                        viewBox="0 0 420 120"
                        className="w-full h-32"
                        role="img"
                        aria-label="Tickets created trend"
                      >
                        <line
                          x1="20"
                          y1="100"
                          x2="400"
                          y2="100"
                          stroke="#E2E8F0"
                          strokeWidth="1"
                        />
                        {WEEKLY_TREND.map((bar, idx) => {
                          const x = 38 + idx * 60;
                          return (
                            <g key={bar.label}>
                              <motion.rect
                                x={x}
                                width="28"
                                rx="4"
                                fill={bar.highlight ? '#06B6D4' : '#2563EB'}
                                initial={
                                  prefersReducedMotion
                                    ? { height: bar.height, y: bar.y }
                                    : { height: 0, y: 100 }
                                }
                                whileInView={{ height: bar.height, y: bar.y }}
                                viewport={{ once: true, amount: 0.4 }}
                                transition={{ ...chartTransition, delay: idx * 0.05 }}
                              />
                              <text
                                x={x + 14}
                                y="114"
                                textAnchor="middle"
                                fill="#64748B"
                                fontSize="10"
                                fontFamily="Spline Sans Mono, monospace"
                              >
                                {bar.label}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    </div>

                    <div className="border border-border rounded-lg p-gutter-md bg-cloud-white/40 flex flex-col gap-gutter-sm">
                      <h3 className="font-headline text-title-md text-midnight">
                        Tickets by Category
                      </h3>
                      <div className="flex flex-col gap-gutter-xs font-body text-body-sm">
                        {categoryBreakdown.length > 0 ? (
                          categoryBreakdown.map((item) => (
                            <div key={item.category} className="flex justify-between">
                              <span className="text-midnight">{item.category}</span>
                              <span className="font-mono text-midnight tabular-nums">
                                {item.count} ({item.pct}%)
                              </span>
                            </div>
                          ))
                        ) : (
                          <span className="text-slate-gray">No category data for current scope.</span>
                        )}
                      </div>
                    </div>
                  </div>
                </section>
                </motion.div>
              )}
            </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* TICKET DETAILS / CREATE TICKET DRAWER */}
      <AnimatedDrawer
        open={drawerMode !== 'none'}
        onClose={() => setDrawerMode('none')}
        widthClass="md:max-w-2xl"
        panelClassName="bg-pure-white h-full overflow-hidden shadow-xl border-border flex flex-col justify-between"
        ariaLabel={drawerMode === 'create' ? 'Create Support Ticket' : 'Ticket Details Drawer'}
      >
        {drawerMode !== 'none' && (
          <>
            <div className="p-gutter-lg border-b border-border flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col min-w-0">
                <span className="font-mono text-label-sm text-slate-gray">
                  {drawerMode === 'create'
                    ? 'NEW SUPPORT REQUEST'
                    : activeTicket
                      ? `${activeTicket.id} · ${activeTicket.category.toUpperCase()}`
                      : 'TICKET'}
                </span>
                <h2 className="font-headline text-title-lg text-midnight truncate">
                  {drawerMode === 'create'
                    ? 'Create Ticket'
                    : activeTicket?.subject || 'Ticket Subject'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerMode('none')}
                aria-label="Close drawer"
                className="w-9 h-9 rounded border border-border text-slate-gray hover:text-midnight hover:bg-cloud-white inline-flex items-center justify-center shrink-0"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            {drawerMode === 'create' ? (
              <form
                id="create-ticket-form"
                onSubmit={submitNewTicket}
                className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-sm"
              >
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="nt-agency" className="font-body text-label-sm text-deep-navy">
                    Agency
                  </label>
                  <select
                    id="nt-agency"
                    value={newAgency}
                    disabled={isAgencyAdmin}
                    onChange={(e) => setNewAgency(e.target.value)}
                    className="h-10 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight disabled:opacity-75"
                  >
                    {AGENCY_LIST.map((ag) => (
                      <option key={ag} value={ag}>
                        {ag}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="nt-req" className="font-body text-label-sm text-deep-navy">
                    Requester
                  </label>
                  <input
                    id="nt-req"
                    type="text"
                    required
                    value={newRequester}
                    onChange={(e) => setNewRequester(e.target.value)}
                    placeholder="Full name"
                    className="h-10 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="nt-subj" className="font-body text-label-sm text-deep-navy">
                    Subject
                  </label>
                  <input
                    id="nt-subj"
                    type="text"
                    required
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    placeholder="Brief summary of the issue"
                    className="h-10 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="nt-cat" className="font-body text-label-sm text-deep-navy">
                      Category
                    </label>
                    <select
                      id="nt-cat"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as TicketCategory)}
                      className="h-10 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight"
                    >
                      {CATEGORY_LIST.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <label htmlFor="nt-pri" className="font-body text-label-sm text-deep-navy">
                      Priority
                    </label>
                    <select
                      id="nt-pri"
                      value={newPriority}
                      onChange={(e) => setNewPriority(e.target.value as TicketPriority)}
                      className="h-10 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="nt-desc" className="font-body text-label-sm text-deep-navy">
                    Description
                  </label>
                  <textarea
                    id="nt-desc"
                    rows={4}
                    required
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="Steps to reproduce or assistance needed..."
                    className="p-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                  />
                </div>
              </form>
            ) : (
              activeTicket && (
                <div className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                    <div className="p-gutter-sm rounded border border-border bg-cloud-white/40 flex flex-col gap-1">
                      <span className="font-mono text-label-sm text-slate-gray">REQUESTER</span>
                      <span className="font-label text-midnight">
                        {activeTicket.requester} ({activeTicket.reqRole})
                      </span>
                      <span className="font-mono text-body-sm text-slate-gray">
                        {activeTicket.email}
                      </span>
                      <span className="font-body text-body-sm text-deep-navy">
                        {activeTicket.agency} ({activeTicket.agencyId})
                      </span>
                    </div>

                    <div className="p-gutter-sm rounded border border-border bg-cloud-white/40 flex flex-col gap-1">
                      <span className="font-mono text-label-sm text-slate-gray">
                        OWNERSHIP &amp; STATUS
                      </span>
                      <div className="flex items-center justify-between">
                        <span className="text-body-sm text-slate-gray">Assignee:</span>
                        <span className="font-body text-body-sm text-midnight">
                          {activeTicket.assignedTo}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-body-sm text-slate-gray">Priority:</span>
                        <span
                          className={`px-gutter-xs py-0.5 rounded-full font-mono text-label-sm ${priorityBadgeClass(activeTicket.priority)}`}
                        >
                          {activeTicket.priority}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-body-sm text-slate-gray">Status:</span>
                        <span
                          className={`px-gutter-xs py-0.5 rounded-full font-mono text-label-sm ${statusBadgeClass(activeTicket.status)}`}
                        >
                          {activeTicket.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-gutter-md rounded-lg border border-border bg-cloud-white flex flex-col gap-1">
                    <span className="font-body text-label-md text-deep-navy">Description</span>
                    <p className="font-body text-body-sm text-midnight">{activeTicket.desc}</p>
                  </div>

                  {!isAgencyAdmin && (
                    <div className="p-gutter-md rounded-lg border border-border bg-pure-white grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="d-assign"
                          className="font-body text-label-sm text-slate-gray"
                        >
                          Assign Admin
                        </label>
                        <select
                          id="d-assign"
                          value={activeTicket.assignedTo}
                          onChange={(e) =>
                            updateTicketField(activeTicket.id, 'assignedTo', e.target.value)
                          }
                          className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight"
                        >
                          <option value="Saeed Al Nuaimi">Saeed Al Nuaimi</option>
                          <option value="Huda Al Kaabi">Huda Al Kaabi</option>
                          <option value="Unassigned">Unassigned</option>
                        </select>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="d-priority"
                          className="font-body text-label-sm text-slate-gray"
                        >
                          Priority
                        </label>
                        <select
                          id="d-priority"
                          value={activeTicket.priority}
                          onChange={(e) =>
                            updateTicketField(activeTicket.id, 'priority', e.target.value)
                          }
                          className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight"
                        >
                          <option value="Low">Low</option>
                          <option value="Medium">Medium</option>
                          <option value="High">High</option>
                          <option value="Critical">Critical</option>
                        </select>
                      </div>

                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="d-status"
                          className="font-body text-label-sm text-slate-gray"
                        >
                          Update Status
                        </label>
                        <select
                          id="d-status"
                          value={activeTicket.status}
                          onChange={(e) =>
                            updateTicketStatus(activeTicket.id, e.target.value as TicketStatus)
                          }
                          className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight"
                        >
                          <option value="Open">Open</option>
                          <option value="Assigned">Assigned</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Waiting for Customer">Waiting for Customer</option>
                          <option value="Resolved">Resolved</option>
                          <option value="Closed">Closed</option>
                          <option value="Reopened">Reopened</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {/* CONVERSATION */}
                  <div className="flex flex-col gap-gutter-sm">
                    <h3 className="font-headline text-title-md text-midnight">
                      Support Conversation
                    </h3>
                    <div className="flex flex-col gap-gutter-xs">
                      <AnimatePresence initial={false}>
                        {activeTicket.messages
                          .filter((m) => !isAgencyAdmin || !m.internal)
                          .map((m, idx) => (
                            <motion.div
                              key={`${m.ts}-${idx}`}
                              variants={messageBubbleVariants}
                              initial="initial"
                              animate="animate"
                              className={`p-gutter-sm rounded-lg border flex flex-col gap-1 ${
                                m.internal
                                  ? 'bg-warning-tint/60 border-warning-tint'
                                  : 'bg-pure-white border-border'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-gutter-xs">
                                <span className="font-label text-body-sm text-midnight">
                                  {m.sender}{' '}
                                  <span className="text-slate-gray font-body">({m.role})</span>
                                </span>
                                <div className="flex items-center gap-gutter-xs">
                                  {m.internal && (
                                    <span className="px-gutter-xs py-0.5 rounded bg-warning-tint text-on-warning-tint font-mono text-label-sm">
                                      INTERNAL NOTE
                                    </span>
                                  )}
                                  <span className="font-mono text-label-sm text-slate-gray tabular-nums">
                                    {m.ts}
                                  </span>
                                </div>
                              </div>
                              <p className="font-body text-body-sm text-midnight">{m.text}</p>
                            </motion.div>
                          ))}
                      </AnimatePresence>
                    </div>

                    <form
                      onSubmit={(e) => sendTicketMessage(e, activeTicket.id)}
                      className="flex flex-col gap-gutter-xs pt-gutter-xs"
                    >
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="msg-input"
                          className="font-body text-label-sm text-deep-navy"
                        >
                          Add Message
                        </label>
                        {!isAgencyAdmin && (
                          <select
                            aria-label="Message visibility"
                            value={replyVisibility}
                            onChange={(e) =>
                              setReplyVisibility(e.target.value as 'public' | 'internal')
                            }
                            className="h-8 px-gutter-sm rounded border border-border bg-cloud-white font-body text-label-sm text-deep-navy"
                          >
                            <option value="public">Public Reply (Visible to Agency)</option>
                            <option value="internal">Internal Note (Admin Only)</option>
                          </select>
                        )}
                      </div>
                      <textarea
                        id="msg-input"
                        rows={2}
                        required
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Write a reply or resolution update..."
                        className="p-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                      />
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="h-9 px-gutter-md rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover transition-colors"
                        >
                          Send Reply
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* TIMELINE */}
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-headline text-title-md text-midnight">Activity Timeline</h3>
                    <div className="flex flex-col divide-y divide-border border border-border rounded-lg">
                      {activeTicket.timeline.map((ev, idx) => (
                        <div
                          key={`${ev.ts}-${idx}`}
                          className="p-gutter-sm flex items-center justify-between gap-gutter-sm font-body text-body-sm"
                        >
                          <span className="text-midnight">
                            {ev.event} <span className="text-slate-gray">· {ev.user}</span>
                          </span>
                          <span className="font-mono text-label-sm text-slate-gray tabular-nums">
                            {ev.ts}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )
            )}

            <div className="p-gutter-lg border-t border-border bg-cloud-white flex items-center justify-end gap-gutter-sm">
              {drawerMode === 'create' ? (
                <>
                  <button
                    type="button"
                    onClick={() => setDrawerMode('none')}
                    className="h-10 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    form="create-ticket-form"
                    className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                  >
                    Create Ticket
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setDrawerMode('none')}
                  className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                >
                  Close
                </button>
              )}
            </div>
          </>
        )}
      </AnimatedDrawer>
    </PlatformAdminShell>
  );
};
