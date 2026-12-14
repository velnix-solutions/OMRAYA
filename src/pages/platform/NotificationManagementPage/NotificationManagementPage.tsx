import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PlatformAdminShell } from '../../../components/Shell/PlatformAdminShell';
import { useApp } from '../../../context/AppContext';
import { AnimatedDrawer } from '../../../components/motion/AnimatedDrawer';
import { AnimatedNumber } from '../../../components/motion/AnimatedNumber';
import { SkeletonShimmer } from '../../../components/motion/SkeletonShimmer';
import { StaggerContainer, StaggerItem } from '../../../components/motion/StaggerContainer';
import { pageExitTransition, pageTransition } from '../../../animations/transitions';
import { collapseVariants } from '../../../animations/variants';

type RoleModeOption = 'PLATFORM_ADMIN' | 'AGENCY_ADMIN' | 'AGENT_BLOCKED';
type ViewStateOption = 'ready' | 'loading' | 'empty';

type NotificationChannel = 'In-App' | 'Email';
type NotificationCategory = 'Account' | 'Agency' | 'Security' | 'Integration' | 'Support' | 'System';
type NotificationPriority = 'Normal' | 'High' | 'Critical';
type NotificationStatus = 'Delivered' | 'Sent' | 'Processing' | 'Queued' | 'Failed';
type NotificationReadState = 'Unread' | 'Read' | 'N/A';

interface PlatformNotification {
  id: string;
  title: string;
  recipient: string;
  userId: string;
  agency: string;
  category: NotificationCategory;
  channel: NotificationChannel;
  priority: NotificationPriority;
  status: NotificationStatus;
  read: NotificationReadState;
  created: string;
  by: string;
  sentTs: string;
  deliveredTs: string;
  readTs: string;
  failReason?: string | null;
  msg: string;
}

interface NotificationTemplate {
  id: string;
  name: string;
  cat: NotificationCategory;
  channel: string;
  vars: string;
  active: boolean;
  body: string;
}

const INITIAL_NOTIFICATIONS: PlatformNotification[] = [
  {
    id: 'NTF-4012',
    title: 'Scheduled Maintenance Window',
    recipient: 'All Agencies',
    userId: 'ALL',
    agency: 'All Agencies',
    category: 'System',
    channel: 'In-App',
    priority: 'High',
    status: 'Delivered',
    read: 'Unread',
    created: '2026-12-13 10:20',
    by: 'Saeed Al Nuaimi',
    sentTs: '10:20:02 UTC',
    deliveredTs: '10:20:03 UTC',
    readTs: '—',
    msg: 'Scheduled maintenance on Dec 14 from 02:00 to 03:00 UTC.',
  },
  {
    id: 'NTF-4011',
    title: 'WhatsApp Integration Token Alert',
    recipient: 'Rami Al Mansoor',
    userId: 'USR-109',
    agency: 'Oasis Realty Group',
    category: 'Integration',
    channel: 'Email',
    priority: 'Critical',
    status: 'Failed',
    read: 'N/A',
    created: '2026-12-13 09:46',
    by: 'System',
    sentTs: '09:46:01 UTC',
    deliveredTs: '—',
    readTs: '—',
    failReason: 'Recipient mailbox soft-bounced (451 temporary deferral).',
    msg: 'Your WhatsApp Business token expired and requires re-authorization.',
  },
  {
    id: 'NTF-4010',
    title: 'Support Ticket Reply (TKT-2041)',
    recipient: 'Rami Al Mansoor',
    userId: 'USR-109',
    agency: 'Oasis Realty Group',
    category: 'Support',
    channel: 'In-App',
    priority: 'Normal',
    status: 'Delivered',
    read: 'Read',
    created: '2026-12-13 10:04',
    by: 'Saeed Al Nuaimi',
    sentTs: '10:04:00 UTC',
    deliveredTs: '10:04:01 UTC',
    readTs: '10:06:12 UTC',
    msg: 'Platform Admin replied to your support request TKT-2041.',
  },
  {
    id: 'NTF-4009',
    title: 'Security Policy Updated',
    recipient: 'Platform Administrators',
    userId: 'GRP-ADMIN',
    agency: 'Platform',
    category: 'Security',
    channel: 'Email',
    priority: 'High',
    status: 'Delivered',
    read: 'N/A',
    created: '2026-12-13 10:34',
    by: 'System',
    sentTs: '10:34:19 UTC',
    deliveredTs: '10:34:24 UTC',
    readTs: '—',
    msg: 'Admin session TTL was updated to 12 hours.',
  },
  {
    id: 'NTF-4008',
    title: 'New Agency Activated',
    recipient: 'Mona Al Suwaidi',
    userId: 'USR-201',
    agency: 'Desert Rose Estates',
    category: 'Agency',
    channel: 'Email',
    priority: 'Normal',
    status: 'Sent',
    read: 'N/A',
    created: '2026-12-13 09:31',
    by: 'Saeed Al Nuaimi',
    sentTs: '09:31:04 UTC',
    deliveredTs: 'Pending callback',
    readTs: '—',
    msg: 'Your Desert Rose Estates workspace is now active.',
  },
  {
    id: 'NTF-4007',
    title: 'User Invitation Sent',
    recipient: 'Tariq Hassan',
    userId: 'USR-021',
    agency: 'Skyline Properties',
    category: 'Account',
    channel: 'In-App',
    priority: 'Normal',
    status: 'Delivered',
    read: 'Unread',
    created: '2026-12-12 15:10',
    by: 'Tariq Hassan',
    sentTs: '15:10:00 UTC',
    deliveredTs: '15:10:01 UTC',
    readTs: '—',
    msg: 'Agent invitation sent to nadia@skyline.ae.',
  },
];

const INITIAL_TEMPLATES: NotificationTemplate[] = [
  {
    id: 'TPL-1',
    name: 'Agency Registration Confirmation',
    cat: 'Agency',
    channel: 'Email',
    vars: '{{agency_name}}, {{admin_name}}',
    active: true,
    body: 'Welcome to OMRAYA, {{admin_name}}. Your brokerage workspace for {{agency_name}} has been provisioned and is ready for verification.',
  },
  {
    id: 'TPL-2',
    name: 'Security Alert',
    cat: 'Security',
    channel: 'Email & In-App',
    vars: '{{event_name}}, {{timestamp}}',
    active: true,
    body: 'Security notification: {{event_name}} was recorded on your OMRAYA account at {{timestamp}}.',
  },
  {
    id: 'TPL-3',
    name: 'Maintenance Announcement',
    cat: 'System',
    channel: 'In-App',
    vars: '{{start_utc}}, {{end_utc}}',
    active: true,
    body: 'Scheduled platform maintenance will occur between {{start_utc}} and {{end_utc}}. Zero lead ingestion downtime is expected.',
  },
];

function statusBadgeClass(s: NotificationStatus): string {
  if (s === 'Delivered') return 'bg-success-tint text-on-success-tint';
  if (s === 'Sent' || s === 'Processing' || s === 'Queued')
    return 'bg-blue-tint text-on-blue-tint';
  return 'bg-error text-on-error';
}

function priorityBadgeClass(p: NotificationPriority): string {
  if (p === 'Critical') return 'bg-error text-on-error';
  if (p === 'High') return 'bg-warning-tint text-on-warning-tint';
  return 'bg-cloud-white text-slate-gray border border-border';
}

export const NotificationManagementPage: React.FC = () => {
  const { navigate, showToast } = useApp();

  const [notifications, setNotifications] = useState<PlatformNotification[]>(INITIAL_NOTIFICATIONS);
  const [templates, setTemplates] = useState<NotificationTemplate[]>(INITIAL_TEMPLATES);

  const [search, setSearch] = useState('');
  const [roleMode, setRoleMode] = useState<RoleModeOption>('PLATFORM_ADMIN');
  const [viewState, setViewState] = useState<ViewStateOption>('ready');

  // Filter controls
  const [channelFilter, setChannelFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [readFilter, setReadFilter] = useState('ALL');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  // Settings controls
  const [emailProvider, setEmailProvider] = useState('SendGrid (Active)');
  const [retryPolicy, setRetryPolicy] = useState('3 Retries · Exponential Backoff');
  const [announceEnabled, setAnnounceEnabled] = useState(true);
  const [failureAlertsEnabled, setFailureAlertsEnabled] = useState(true);

  const settingsSectionRef = useRef<HTMLElement | null>(null);

  // Drawer state
  const [drawerMode, setDrawerMode] = useState<
    'none' | 'detail' | 'create-notification' | 'create-template' | 'preview-template'
  >('none');
  const [activeNotifId, setActiveNotifId] = useState<string | null>(null);
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);

  // Create Notification Form
  const [newTitle, setNewTitle] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [newCategory, setNewCategory] = useState<NotificationCategory>('System');
  const [newPriority, setNewPriority] = useState<NotificationPriority>('Normal');
  const [newChannel, setNewChannel] = useState<NotificationChannel>('In-App');
  const [newRecipient, setNewRecipient] = useState('All Agencies');
  const [newSchedule, setNewSchedule] = useState('');

  // Create Template Form
  const [tplName, setTplName] = useState('');
  const [tplCat, setTplCat] = useState<NotificationCategory>('System');
  const [tplChannel, setTplChannel] = useState('Email');
  const [tplVars, setTplVars] = useState('{{agency_name}}');
  const [tplBody, setTplBody] = useState('');
  const prefersReducedMotion = useReducedMotion();

  const activeNotif = useMemo(
    () => notifications.find((n) => n.id === activeNotifId) ?? null,
    [notifications, activeNotifId],
  );

  const activeTemplate = useMemo(
    () => templates.find((t) => t.id === activeTemplateId) ?? null,
    [templates, activeTemplateId],
  );

  const filteredNotifications = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = notifications.filter((n) => {
      if (
        roleMode === 'AGENCY_ADMIN' &&
        n.agency !== 'Skyline Properties' &&
        n.agency !== 'All Agencies'
      ) {
        return false;
      }
      if (channelFilter !== 'ALL' && n.channel !== channelFilter) return false;
      if (categoryFilter !== 'ALL' && n.category !== categoryFilter) return false;
      if (priorityFilter !== 'ALL' && n.priority !== priorityFilter) return false;
      if (statusFilter !== 'ALL' && n.status !== statusFilter) return false;
      if (readFilter !== 'ALL' && n.read !== readFilter) return false;
      if (
        q &&
        !n.id.toLowerCase().includes(q) &&
        !n.title.toLowerCase().includes(q) &&
        !n.recipient.toLowerCase().includes(q) &&
        !n.agency.toLowerCase().includes(q)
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
    notifications,
    roleMode,
    channelFilter,
    categoryFilter,
    priorityFilter,
    statusFilter,
    readFilter,
    search,
    sortOrder,
  ]);

  const summary = useMemo(() => {
    return {
      total: filteredNotifications.length,
      sent: filteredNotifications.filter(
        (n) => n.status === 'Sent' || n.status === 'Delivered',
      ).length,
      delivered: filteredNotifications.filter((n) => n.status === 'Delivered').length,
      failed: filteredNotifications.filter((n) => n.status === 'Failed').length,
      unread: filteredNotifications.filter((n) => n.read === 'Unread').length,
    };
  }, [filteredNotifications]);

  const totalPages = Math.max(1, Math.ceil(filteredNotifications.length / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedNotifications = filteredNotifications.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  const handleRoleChange = (mode: RoleModeOption) => {
    setRoleMode(mode);
    setCurrentPage(1);
    setDrawerMode('none');
  };

  const clearFilters = () => {
    setChannelFilter('ALL');
    setCategoryFilter('ALL');
    setPriorityFilter('ALL');
    setStatusFilter('ALL');
    setReadFilter('ALL');
    setSortOrder('newest');
    setSearch('');
    setViewState('ready');
    setCurrentPage(1);
  };

  const refreshNotifications = () => {
    setViewState('loading');
    window.setTimeout(() => {
      setViewState('ready');
      showToast('Notification delivery status refreshed.', 'success');
    }, 350);
  };

  const toggleTemplate = (id: string) => {
    const target = templates.find((t) => t.id === id);
    if (!target) return;
    setTemplates((prev) => prev.map((t) => (t.id === id ? { ...t, active: !t.active } : t)));
    showToast(`${target.name} ${target.active ? 'disabled' : 'enabled'}.`, 'info');
  };

  const openDetailsDrawer = (id: string) => {
    setActiveNotifId(id);
    setDrawerMode('detail');
  };

  const openCreateDrawer = () => {
    setNewTitle('');
    setNewMessage('');
    setNewCategory('System');
    setNewPriority('Normal');
    setNewChannel('In-App');
    setNewRecipient(roleMode === 'AGENCY_ADMIN' ? 'Skyline Properties' : 'All Agencies');
    setNewSchedule('');
    setDrawerMode('create-notification');
  };

  const openCreateTemplateDrawer = () => {
    setTplName('');
    setTplCat('System');
    setTplChannel('Email');
    setTplVars('{{agency_name}}, {{timestamp}}');
    setTplBody('');
    setDrawerMode('create-template');
  };

  const retryDelivery = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === id
          ? {
              ...n,
              status: 'Sent',
              failReason: null,
              sentTs: '10:48:00 UTC',
              deliveredTs: 'Pending callback',
            }
          : n,
      ),
    );
    setDrawerMode('none');
    showToast(`Re-queued ${id} for delivery.`, 'success');
  };

  const markRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === id ? { ...n, read: 'Read', readTs: '10:49:10 UTC' } : n,
      ),
    );
    showToast(`Marked ${id} as read.`, 'success');
  };

  const submitNotification = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    const msg = newMessage.trim();
    if (!title || !msg) {
      showToast('Please enter Notification Title and Message.', 'error');
      return;
    }
    const newId = `NTF-${4013 + notifications.length}`;
    const createdItem: PlatformNotification = {
      id: newId,
      title,
      recipient: newRecipient,
      userId: newRecipient === 'All Agencies' ? 'ALL' : 'GRP-TARGET',
      agency: newRecipient,
      category: newCategory,
      channel: newChannel,
      priority: newPriority,
      status: newSchedule ? 'Queued' : 'Sent',
      read: newChannel === 'In-App' ? 'Unread' : 'N/A',
      created: '2026-12-13 10:48',
      by: 'Saeed Al Nuaimi',
      sentTs: newSchedule ? `Scheduled ${newSchedule.replace('T', ' ')}` : '10:48:00 UTC',
      deliveredTs: 'Pending callback',
      readTs: '—',
      msg,
    };

    setNotifications((prev) => [createdItem, ...prev]);
    setCurrentPage(1);
    setDrawerMode('none');
    showToast(`Notification ${newId} submitted and recorded in audit logs.`, 'success');
  };

  const submitTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplName.trim() || !tplBody.trim()) {
      showToast('Please enter Template Name and Message Body.', 'error');
      return;
    }
    const createdTpl: NotificationTemplate = {
      id: `TPL-${templates.length + 1}`,
      name: tplName.trim(),
      cat: tplCat,
      channel: tplChannel,
      vars: tplVars.trim() || '{{agency_name}}',
      active: true,
      body: tplBody.trim(),
    };
    setTemplates((prev) => [createdTpl, ...prev]);
    setDrawerMode('none');
    showToast(`Template "${createdTpl.name}" created.`, 'success');
  };

  return (
    <PlatformAdminShell
      breadcrumb="Notification Management"
      searchValue={search}
      onSearchChange={(val) => {
        setSearch(val);
        setCurrentPage(1);
      }}
      searchPlaceholder="Search Notification ID, title, recipient, or agency..."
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
                Sales Managers and Real Estate Agents cannot manage platform-wide notifications or
                templates.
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
                {roleMode === 'AGENCY_ADMIN' && (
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
                          Scoped View (Agency Admin): Showing notifications delivered to{' '}
                          <strong>Skyline Properties</strong> only.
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
                  Notification Management
                </h1>
                <p className="font-body text-body-md text-slate-gray">
                  Manage platform notifications, monitor delivery activity, and review important
                  alerts.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={refreshNotifications}
                  className="h-10 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy inline-flex items-center gap-gutter-xs hover:bg-cloud-white transition-colors whitespace-nowrap shrink-0"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    refresh
                  </span>
                  <span>Refresh</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    settingsSectionRef.current?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    })
                  }
                  className="h-10 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy inline-flex items-center gap-gutter-xs hover:bg-cloud-white transition-colors whitespace-nowrap shrink-0"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    tune
                  </span>
                  <span>Notification Settings</span>
                </button>

                <button
                  type="button"
                  onClick={openCreateDrawer}
                  className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md inline-flex items-center gap-gutter-xs hover:bg-royal-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan transition-colors whitespace-nowrap shrink-0"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    add_alert
                  </span>
                  <span>Create Notification</span>
                </button>
              </div>
            </section>

            {/* 4. FIVE SUMMARY CARDS */}
            <StaggerContainer
              aria-label="Notification Summary"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md"
            >
              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">
                    Total Notifications
                  </span>
                  <span className="font-headline text-headline-md text-midnight tabular-nums">
                    <AnimatedNumber value={summary.total} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">Selected period</span>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">Sent</span>
                  <span className="font-headline text-headline-md text-royal-blue tabular-nums">
                    <AnimatedNumber value={summary.sent} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">
                    Submitted to provider
                  </span>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">Delivered</span>
                  <span className="font-headline text-headline-md text-on-success-tint tabular-nums">
                    <AnimatedNumber value={summary.delivered} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">Provider-confirmed</span>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">Failed</span>
                  <span className="font-headline text-headline-md text-error tabular-nums">
                    <AnimatedNumber value={summary.failed} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">Delivery errors</span>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">Unread</span>
                  <span className="font-headline text-headline-md text-on-warning-tint tabular-nums">
                    <AnimatedNumber value={summary.unread} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">In-App unread</span>
                </div>
              </StaggerItem>
            </StaggerContainer>

            {/* 5. NOTIFICATION CHANNELS */}
            <StaggerContainer
              aria-label="Notification Channels"
              className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md"
              fast
            >
              <StaggerItem>
                <div className="h-full bg-pure-white border border-border rounded-lg p-gutter-md shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-headline text-title-md text-midnight">
                      In-App Notifications
                    </h2>
                    <span className="px-gutter-sm py-0.5 rounded-full bg-success-tint text-on-success-tint font-mono text-label-sm whitespace-nowrap">
                      Operational
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-slate-gray">
                    Platform announcements, account activity, security alerts, integrations, and
                    support updates.
                  </p>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="h-full bg-pure-white border border-border rounded-lg p-gutter-md shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-headline text-title-md text-midnight">
                      Email Notifications
                    </h2>
                    <span className="px-gutter-sm py-0.5 rounded-full bg-success-tint text-on-success-tint font-mono text-label-sm whitespace-nowrap">
                      SendGrid · Active
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-slate-gray">
                    Registration, verification, password reset, agency invites, support replies, and
                    security alerts.
                  </p>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="h-full bg-pure-white border border-border rounded-lg p-gutter-md shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-headline text-title-md text-midnight">
                      WhatsApp Notifications
                    </h2>
                    <span className="px-gutter-sm py-0.5 rounded-full bg-cloud-white border border-border text-slate-gray font-mono text-label-sm whitespace-nowrap">
                      Unavailable
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-slate-gray">
                    Requires authorized WhatsApp Business Platform configuration in Integration
                    Management.
                  </p>
                </div>
              </StaggerItem>
            </StaggerContainer>

            {/* 7. FILTERS */}
            <section
              aria-label="Notification Filters"
              className="bg-pure-white border border-border rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-title-md text-midnight">Filter Notifications</h2>
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <div className="flex items-center gap-gutter-xs">
                    <label
                      htmlFor="notif-role-preview"
                      className="font-body text-body-sm text-slate-gray"
                    >
                      Permission View:
                    </label>
                    <select
                      id="notif-role-preview"
                      value={roleMode}
                      onChange={(e) => handleRoleChange(e.target.value as RoleModeOption)}
                      className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-deep-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                    >
                      <option value="PLATFORM_ADMIN">Role: Platform Admin</option>
                      <option value="AGENCY_ADMIN">Role: Agency Admin (Scoped)</option>
                      <option value="AGENT_BLOCKED">Role: Agent / Manager (Restricted)</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-gutter-xs">
                    <label
                      htmlFor="notif-view-state-select"
                      className="font-body text-body-sm text-slate-gray"
                    >
                      State:
                    </label>
                    <select
                      id="notif-view-state-select"
                      value={viewState}
                      onChange={(e) => setViewState(e.target.value as ViewStateOption)}
                      className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-deep-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                    >
                      <option value="ready">Live Data</option>
                      <option value="loading">Loading</option>
                      <option value="empty">No Notifications</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-gutter-sm">
                <select
                  value={channelFilter}
                  onChange={(e) => {
                    setChannelFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Channel"
                  className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight"
                >
                  <option value="ALL">All Channels</option>
                  <option value="In-App">In-App</option>
                  <option value="Email">Email</option>
                </select>

                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Category"
                  className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight"
                >
                  <option value="ALL">All Categories</option>
                  <option value="Account">Account</option>
                  <option value="Agency">Agency</option>
                  <option value="Security">Security</option>
                  <option value="Integration">Integration</option>
                  <option value="Support">Support</option>
                  <option value="System">System</option>
                </select>

                <select
                  value={priorityFilter}
                  onChange={(e) => {
                    setPriorityFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Priority"
                  className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight"
                >
                  <option value="ALL">All Priorities</option>
                  <option value="Normal">Normal</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Delivery Status"
                  className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Sent">Sent</option>
                  <option value="Processing">Processing</option>
                  <option value="Queued">Queued</option>
                  <option value="Failed">Failed</option>
                </select>

                <select
                  value={readFilter}
                  onChange={(e) => {
                    setReadFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Read Status"
                  className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight"
                >
                  <option value="ALL">All Read States</option>
                  <option value="Unread">Unread</option>
                  <option value="Read">Read</option>
                </select>

                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
                  aria-label="Sort order"
                  className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight"
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                </select>

                <button
                  type="button"
                  onClick={clearFilters}
                  className="h-9 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-sm text-deep-navy hover:bg-cloud-white whitespace-nowrap shrink-0"
                >
                  Clear Filters
                </button>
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
                    notifications_off
                  </span>
                  <h2 className="font-headline text-title-lg text-midnight">
                    No Notifications Available
                  </h2>
                  <p className="font-body text-body-md text-slate-gray max-w-md">
                    No notifications match your current filters.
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
                {/* 6. NOTIFICATION LIST TABLE */}
                <section
                  aria-label="Notification List"
                  className="hidden md:flex bg-pure-white border border-border rounded-lg shadow-sm overflow-hidden flex-col"
                >
                  <div className="px-gutter-lg py-gutter-md border-b border-border flex items-center justify-between">
                    <span className="font-body text-label-md text-deep-navy">
                      Showing {filteredNotifications.length}{' '}
                      {filteredNotifications.length === 1 ? 'notification' : 'notifications'}
                    </span>
                    <span className="font-mono text-label-sm text-slate-gray">
                      Provider callback verified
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
                            ID
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-sm font-body text-label-md text-deep-navy"
                          >
                            Title
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-sm font-body text-label-md text-deep-navy"
                          >
                            Recipient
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
                            Channel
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
                            Status
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-sm font-body text-label-md text-deep-navy"
                          >
                            Created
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
                        {paginatedNotifications.length > 0 ? (
                          paginatedNotifications.map((n) => (
                            <tr key={n.id} className="hover:bg-cloud-white/60 transition-colors">
                              <td className="py-gutter-sm px-gutter-sm font-mono text-label-sm text-royal-blue whitespace-nowrap tabular-nums">
                                {n.id}
                              </td>
                              <td className="py-gutter-sm px-gutter-sm font-label text-midnight">
                                {n.title}
                              </td>
                              <td className="py-gutter-sm px-gutter-sm text-deep-navy whitespace-nowrap">
                                {n.recipient}
                              </td>
                              <td className="py-gutter-sm px-gutter-sm text-slate-gray whitespace-nowrap">
                                {n.category}
                              </td>
                              <td className="py-gutter-sm px-gutter-sm font-mono text-label-sm text-midnight whitespace-nowrap">
                                {n.channel}
                              </td>
                              <td className="py-gutter-sm px-gutter-sm whitespace-nowrap">
                                <span
                                  className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm ${priorityBadgeClass(n.priority)}`}
                                >
                                  {n.priority}
                                </span>
                              </td>
                              <td className="py-gutter-sm px-gutter-sm whitespace-nowrap">
                                <span
                                  className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm ${statusBadgeClass(n.status)}`}
                                >
                                  {n.status}
                                </span>
                              </td>
                              <td className="py-gutter-sm px-gutter-sm font-mono text-label-sm text-slate-gray whitespace-nowrap tabular-nums">
                                {n.created}
                              </td>
                              <td className="py-gutter-sm px-gutter-sm text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => openDetailsDrawer(n.id)}
                                  className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-sm text-deep-navy hover:bg-cloud-white whitespace-nowrap shrink-0"
                                >
                                  View Details
                                </button>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={9} className="py-gutter-lg text-center text-slate-gray">
                              No notifications match the active filters.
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

                {/* MOBILE NOTIFICATION CARDS */}
                <section
                  aria-label="Notification Cards"
                  className="md:hidden flex flex-col gap-gutter-sm"
                >
                  {paginatedNotifications.length > 0 ? (
                    paginatedNotifications.map((n) => (
                      <article
                        key={n.id}
                        className="bg-pure-white border border-border rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-label-sm text-royal-blue tabular-nums">
                            {n.id}
                          </span>
                          <span
                            className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm ${statusBadgeClass(n.status)}`}
                          >
                            {n.status}
                          </span>
                        </div>
                        <h3 className="font-headline text-title-md text-midnight">{n.title}</h3>
                        <p className="font-body text-body-sm text-slate-gray">
                          {n.recipient} · {n.channel}
                        </p>
                        <div className="flex items-center justify-between pt-gutter-xs border-t border-border">
                          <span className="font-mono text-label-sm text-slate-gray tabular-nums">
                            {n.created}
                          </span>
                          <button
                            type="button"
                            onClick={() => openDetailsDrawer(n.id)}
                            className="h-8 px-gutter-sm rounded border border-border bg-cloud-white font-body text-label-sm text-deep-navy"
                          >
                            View Details
                          </button>
                        </div>
                      </article>
                    ))
                  ) : (
                    <div className="bg-pure-white border border-border rounded-lg p-gutter-lg text-center font-body text-body-sm text-slate-gray">
                      No notifications match the active filters.
                    </div>
                  )}
                </section>

                {/* 11. NOTIFICATION TEMPLATES */}
                <section
                  aria-label="Notification Templates"
                  className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
                >
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-border pb-gutter-sm">
                    <div>
                      <h2 className="font-headline text-title-lg text-midnight">
                        Notification Templates
                      </h2>
                      <p className="font-body text-body-sm text-slate-gray">
                        Reusable message templates with validated dynamic variables.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={openCreateTemplateDrawer}
                      className="h-9 px-gutter-md rounded border border-border bg-cloud-white font-body text-label-md text-deep-navy hover:bg-pure-white whitespace-nowrap shrink-0"
                    >
                      Create Template
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-sm">
                    {templates.map((t) => (
                      <div
                        key={t.id}
                        className="p-gutter-md rounded-lg border border-border bg-cloud-white/40 omraya-card-hover flex flex-col justify-between gap-gutter-sm"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-gutter-xs">
                            <h3 className="font-headline text-title-md text-midnight">{t.name}</h3>
                            <span
                              className={`px-2 py-0.5 rounded-full font-mono text-label-sm whitespace-nowrap shrink-0 ${
                                t.active
                                  ? 'bg-success-tint text-on-success-tint'
                                  : 'bg-cloud-white text-slate-gray border border-border'
                              }`}
                            >
                              {t.active ? 'Enabled' : 'Disabled'}
                            </span>
                          </div>
                          <p className="font-mono text-label-sm text-slate-gray mt-1">
                            {t.cat} · {t.channel}
                          </p>
                          <p className="font-mono text-label-sm text-deep-navy mt-1">
                            Vars: {t.vars}
                          </p>
                        </div>
                        <div className="flex gap-gutter-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTemplateId(t.id);
                              setDrawerMode('preview-template');
                            }}
                            className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-sm text-deep-navy hover:bg-cloud-white"
                          >
                            Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleTemplate(t.id)}
                            className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-sm text-deep-navy hover:bg-cloud-white"
                          >
                            {t.active ? 'Disable' : 'Enable'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 12 & 13. DELIVERY MONITORING & NOTIFICATION SETTINGS */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter-lg">
                  <section
                    aria-label="Delivery Monitoring"
                    className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
                  >
                    <div className="border-b border-border pb-gutter-sm">
                      <h2 className="font-headline text-title-lg text-midnight">
                        Delivery Monitoring
                      </h2>
                      <p className="font-body text-body-sm text-slate-gray">
                        Provider callback tracking. Submitted (Sent) is tracked separately from
                        confirmed Delivered.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-sm font-body text-body-sm">
                      <div className="p-gutter-sm rounded border border-border bg-cloud-white/40">
                        <span className="text-slate-gray">Total Attempts</span>
                        <div className="font-headline text-title-lg text-midnight tabular-nums">
                          {(1414 + notifications.length).toLocaleString()}
                        </div>
                      </div>
                      <div className="p-gutter-sm rounded border border-border bg-cloud-white/40">
                        <span className="text-slate-gray">Delivered</span>
                        <div className="font-headline text-title-lg text-on-success-tint tabular-nums">
                          1,384
                        </div>
                      </div>
                      <div className="p-gutter-sm rounded border border-border bg-cloud-white/40">
                        <span className="text-slate-gray">Failed</span>
                        <div className="font-headline text-title-lg text-error tabular-nums">
                          {21 + notifications.filter((n) => n.status === 'Failed').length}
                        </div>
                      </div>
                      <div className="p-gutter-sm rounded border border-border bg-cloud-white/40">
                        <span className="text-slate-gray">Pending / Queued</span>
                        <div className="font-headline text-title-lg text-on-warning-tint tabular-nums">
                          {13 +
                            notifications.filter(
                              (n) => n.status === 'Sent' || n.status === 'Queued',
                            ).length}
                        </div>
                      </div>
                      <div className="p-gutter-sm rounded border border-border bg-cloud-white/40">
                        <span className="text-slate-gray">Retry Attempts</span>
                        <div className="font-headline text-title-lg text-royal-blue tabular-nums">
                          19
                        </div>
                      </div>
                      <div className="p-gutter-sm rounded border border-border bg-cloud-white/40">
                        <span className="text-slate-gray">Cancelled</span>
                        <div className="font-headline text-title-lg text-slate-gray tabular-nums">
                          3
                        </div>
                      </div>
                    </div>
                  </section>

                  <section
                    ref={settingsSectionRef}
                    id="sec-notification-settings"
                    aria-label="Notification Settings"
                    className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-border pb-gutter-sm">
                      <div>
                        <h2 className="font-headline text-title-lg text-midnight">
                          Notification Settings
                        </h2>
                        <p className="font-body text-body-sm text-slate-gray">
                          Global delivery defaults and retry behavior.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('platform-integrations')}
                        className="font-body text-label-md text-royal-blue hover:underline whitespace-nowrap shrink-0"
                      >
                        Email Provider Config
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm font-body text-body-sm">
                      <div className="flex flex-col gap-1">
                        <label htmlFor="ns-email" className="text-label-sm text-deep-navy">
                          Email Provider
                        </label>
                        <select
                          id="ns-email"
                          value={emailProvider}
                          onChange={(e) => setEmailProvider(e.target.value)}
                          className="h-9 px-gutter-sm rounded border border-border bg-cloud-white text-midnight"
                        >
                          <option value="SendGrid (Active)">SendGrid (Active)</option>
                          <option value="Amazon SES (Standby)">Amazon SES (Standby)</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label htmlFor="ns-retry" className="text-label-sm text-deep-navy">
                          Retry Policy
                        </label>
                        <select
                          id="ns-retry"
                          value={retryPolicy}
                          onChange={(e) => setRetryPolicy(e.target.value)}
                          className="h-9 px-gutter-sm rounded border border-border bg-cloud-white text-midnight"
                        >
                          <option value="3 Retries · Exponential Backoff">
                            3 Retries · Exponential Backoff
                          </option>
                          <option value="No Auto-Retry">No Auto-Retry</option>
                        </select>
                      </div>
                      <label className="p-gutter-sm rounded border border-border flex items-center justify-between cursor-pointer">
                        <span>Platform Announcements</span>
                        <input
                          type="checkbox"
                          checked={announceEnabled}
                          onChange={(e) => setAnnounceEnabled(e.target.checked)}
                          className="rounded border-border text-royal-blue"
                        />
                      </label>
                      <label className="p-gutter-sm rounded border border-border flex items-center justify-between cursor-pointer">
                        <span>Delivery Failure Alerts</span>
                        <input
                          type="checkbox"
                          checked={failureAlertsEnabled}
                          onChange={(e) => setFailureAlertsEnabled(e.target.checked)}
                          className="rounded border-border text-royal-blue"
                        />
                      </label>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => showToast('Notification settings saved.', 'success')}
                        className="h-9 px-gutter-md rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover whitespace-nowrap shrink-0"
                      >
                        Save Preferences
                      </button>
                    </div>
                  </section>
                </div>
                </motion.div>
              )}
            </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* RIGHT DRAWER: DETAILS, CREATE NOTIFICATION, CREATE / PREVIEW TEMPLATE */}
      <AnimatedDrawer
        open={drawerMode !== 'none'}
        onClose={() => setDrawerMode('none')}
        widthClass="md:max-w-lg"
        panelClassName="bg-pure-white h-full overflow-hidden shadow-xl border-border flex flex-col justify-between"
        ariaLabel="Notification Drawer"
      >
        {drawerMode !== 'none' && (
          <>
            <div className="p-gutter-lg border-b border-border flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col min-w-0">
                <span className="font-mono text-label-sm text-slate-gray">
                  {drawerMode === 'create-notification'
                    ? 'NEW NOTIFICATION'
                    : drawerMode === 'create-template'
                      ? 'NEW TEMPLATE'
                      : drawerMode === 'preview-template' && activeTemplate
                        ? `${activeTemplate.id} · ${activeTemplate.cat.toUpperCase()}`
                        : activeNotif
                          ? `${activeNotif.id} · ${activeNotif.category.toUpperCase()}`
                          : 'NOTIFICATION'}
                </span>
                <h2 className="font-headline text-title-lg text-midnight truncate">
                  {drawerMode === 'create-notification'
                    ? 'Create Notification'
                    : drawerMode === 'create-template'
                      ? 'Create Template'
                      : drawerMode === 'preview-template'
                        ? activeTemplate?.name || 'Template Preview'
                        : activeNotif?.title || 'Details'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerMode('none')}
                aria-label="Close drawer"
                className="w-9 h-9 rounded border border-border text-slate-gray hover:text-midnight inline-flex items-center justify-center shrink-0"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            {drawerMode === 'create-notification' && (
              <form
                id="create-notif-form"
                onSubmit={submitNotification}
                className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-sm"
              >
                <div className="flex flex-col gap-1">
                  <label htmlFor="cn-title" className="text-label-sm text-deep-navy">
                    Notification Title
                  </label>
                  <input
                    id="cn-title"
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Scheduled Maintenance Notice"
                    className="h-10 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm text-midnight focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="cn-msg" className="text-label-sm text-deep-navy">
                    Notification Message
                  </label>
                  <textarea
                    id="cn-msg"
                    rows={3}
                    required
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Clear, concise announcement..."
                    className="p-gutter-sm rounded border border-border bg-cloud-white text-body-sm text-midnight focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="cn-cat" className="text-label-sm text-deep-navy">
                      Category
                    </label>
                    <select
                      id="cn-cat"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as NotificationCategory)}
                      className="h-10 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm text-midnight"
                    >
                      <option value="System">System</option>
                      <option value="Security">Security</option>
                      <option value="Agency">Agency</option>
                      <option value="Support">Support</option>
                      <option value="Integration">Integration</option>
                      <option value="Account">Account</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="cn-pri" className="text-label-sm text-deep-navy">
                      Priority
                    </label>
                    <select
                      id="cn-pri"
                      value={newPriority}
                      onChange={(e) => setNewPriority(e.target.value as NotificationPriority)}
                      className="h-10 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm text-midnight"
                    >
                      <option value="Normal">Normal</option>
                      <option value="High">High</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="cn-chan" className="text-label-sm text-deep-navy">
                      Channel
                    </label>
                    <select
                      id="cn-chan"
                      value={newChannel}
                      onChange={(e) => setNewChannel(e.target.value as NotificationChannel)}
                      className="h-10 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm text-midnight"
                    >
                      <option value="In-App">In-App</option>
                      <option value="Email">Email</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="cn-rec" className="text-label-sm text-deep-navy">
                      Recipient Type
                    </label>
                    <select
                      id="cn-rec"
                      value={newRecipient}
                      onChange={(e) => setNewRecipient(e.target.value)}
                      className="h-10 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm text-midnight"
                    >
                      <option value="All Agencies">All Agencies</option>
                      <option value="Selected Agencies">Selected Agencies</option>
                      <option value="Platform Administrators">Platform Administrators</option>
                      <option value="Skyline Properties">Skyline Properties</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label htmlFor="cn-sched" className="text-label-sm text-deep-navy">
                    Schedule (Optional)
                  </label>
                  <input
                    id="cn-sched"
                    type="datetime-local"
                    value={newSchedule}
                    onChange={(e) => setNewSchedule(e.target.value)}
                    className="h-10 px-gutter-sm rounded border border-border bg-cloud-white font-mono text-body-sm text-midnight"
                  />
                </div>
              </form>
            )}

            {drawerMode === 'create-template' && (
              <form
                id="create-tpl-form"
                onSubmit={submitTemplate}
                className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-sm"
              >
                <div className="flex flex-col gap-1">
                  <label htmlFor="tpl-name" className="text-label-sm text-deep-navy">
                    Template Name
                  </label>
                  <input
                    id="tpl-name"
                    type="text"
                    required
                    value={tplName}
                    onChange={(e) => setTplName(e.target.value)}
                    placeholder="e.g. Monthly Usage Summary"
                    className="h-10 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm text-midnight"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="tpl-cat" className="text-label-sm text-deep-navy">
                      Category
                    </label>
                    <select
                      id="tpl-cat"
                      value={tplCat}
                      onChange={(e) => setTplCat(e.target.value as NotificationCategory)}
                      className="h-10 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm text-midnight"
                    >
                      <option value="System">System</option>
                      <option value="Security">Security</option>
                      <option value="Agency">Agency</option>
                      <option value="Support">Support</option>
                      <option value="Integration">Integration</option>
                      <option value="Account">Account</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="tpl-chan" className="text-label-sm text-deep-navy">
                      Channel
                    </label>
                    <select
                      id="tpl-chan"
                      value={tplChannel}
                      onChange={(e) => setTplChannel(e.target.value)}
                      className="h-10 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm text-midnight"
                    >
                      <option value="Email">Email</option>
                      <option value="In-App">In-App</option>
                      <option value="Email & In-App">Email &amp; In-App</option>
                    </select>
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="tpl-vars" className="text-label-sm text-deep-navy">
                    Dynamic Variables
                  </label>
                  <input
                    id="tpl-vars"
                    type="text"
                    value={tplVars}
                    onChange={(e) => setTplVars(e.target.value)}
                    className="h-10 px-gutter-sm rounded border border-border bg-cloud-white font-mono text-body-sm text-midnight"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="tpl-body" className="text-label-sm text-deep-navy">
                    Template Body
                  </label>
                  <textarea
                    id="tpl-body"
                    rows={4}
                    required
                    value={tplBody}
                    onChange={(e) => setTplBody(e.target.value)}
                    placeholder="Enter template copy with {{variable}} placeholders..."
                    className="p-gutter-sm rounded border border-border bg-cloud-white text-body-sm text-midnight"
                  />
                </div>
              </form>
            )}

            {drawerMode === 'preview-template' && activeTemplate && (
              <div className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md">
                <div className="p-gutter-md rounded-lg border border-border bg-cloud-white flex flex-col gap-1">
                  <span className="font-body text-label-md text-deep-navy">Template Body</span>
                  <p className="font-body text-body-sm text-midnight">{activeTemplate.body}</p>
                </div>
                <div className="flex flex-col divide-y divide-border border border-border rounded-lg font-body text-body-sm">
                  <div className="p-gutter-sm flex justify-between">
                    <span className="text-slate-gray">Channel</span>
                    <span className="font-mono text-midnight">{activeTemplate.channel}</span>
                  </div>
                  <div className="p-gutter-sm flex justify-between">
                    <span className="text-slate-gray">Variables</span>
                    <span className="font-mono text-midnight">{activeTemplate.vars}</span>
                  </div>
                  <div className="p-gutter-sm flex justify-between">
                    <span className="text-slate-gray">Status</span>
                    <span className="font-mono text-midnight">
                      {activeTemplate.active ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {drawerMode === 'detail' && activeNotif && (
              <div className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md">
                <div className="p-gutter-md rounded-lg border border-border bg-cloud-white flex flex-col gap-1">
                  <span className="font-body text-label-md text-deep-navy">Message</span>
                  <p className="font-body text-body-sm text-midnight">{activeNotif.msg}</p>
                </div>

                <div className="flex flex-col divide-y divide-border border border-border rounded-lg font-body text-body-sm">
                  <div className="p-gutter-sm flex justify-between gap-2">
                    <span className="text-slate-gray">Recipient</span>
                    <span className="text-midnight text-right">
                      {activeNotif.recipient} ({activeNotif.userId})
                    </span>
                  </div>
                  <div className="p-gutter-sm flex justify-between gap-2">
                    <span className="text-slate-gray">Agency</span>
                    <span className="text-midnight text-right">{activeNotif.agency}</span>
                  </div>
                  <div className="p-gutter-sm flex justify-between gap-2">
                    <span className="text-slate-gray">Channel / Priority</span>
                    <span className="font-mono text-midnight">
                      {activeNotif.channel} · {activeNotif.priority}
                    </span>
                  </div>
                  <div className="p-gutter-sm flex justify-between gap-2">
                    <span className="text-slate-gray">Delivery Status</span>
                    <span className="font-mono text-midnight">{activeNotif.status}</span>
                  </div>
                  <div className="p-gutter-sm flex justify-between gap-2">
                    <span className="text-slate-gray">Sent Timestamp</span>
                    <span className="font-mono text-slate-gray tabular-nums">
                      {activeNotif.sentTs}
                    </span>
                  </div>
                  <div className="p-gutter-sm flex justify-between gap-2">
                    <span className="text-slate-gray">Delivered Timestamp</span>
                    <span className="font-mono text-slate-gray tabular-nums">
                      {activeNotif.deliveredTs}
                    </span>
                  </div>
                  <div className="p-gutter-sm flex justify-between gap-2">
                    <span className="text-slate-gray">Read Timestamp</span>
                    <span className="font-mono text-slate-gray tabular-nums">
                      {activeNotif.readTs}
                    </span>
                  </div>
                  {activeNotif.failReason && (
                    <div className="p-gutter-sm flex flex-col gap-1 bg-warning-tint/40">
                      <span className="text-label-sm text-error">Failure Reason</span>
                      <span className="text-midnight">{activeNotif.failReason}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="p-gutter-lg border-t border-border bg-cloud-white flex items-center justify-end gap-gutter-sm">
              {drawerMode === 'create-notification' && (
                <>
                  <button
                    type="button"
                    onClick={() => setDrawerMode('none')}
                    className="h-10 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-deep-navy"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    form="create-notif-form"
                    className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                  >
                    Send Now
                  </button>
                </>
              )}

              {drawerMode === 'create-template' && (
                <>
                  <button
                    type="button"
                    onClick={() => setDrawerMode('none')}
                    className="h-10 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-deep-navy"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    form="create-tpl-form"
                    className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                  >
                    Save Template
                  </button>
                </>
              )}

              {drawerMode === 'preview-template' && (
                <button
                  type="button"
                  onClick={() => setDrawerMode('none')}
                  className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md"
                >
                  Close
                </button>
              )}

              {drawerMode === 'detail' && activeNotif && (
                <>
                  {activeNotif.read === 'Unread' && (
                    <button
                      type="button"
                      onClick={() => markRead(activeNotif.id)}
                      className="h-10 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white"
                    >
                      Mark Read
                    </button>
                  )}
                  {activeNotif.status === 'Failed' && (
                    <button
                      type="button"
                      onClick={() => retryDelivery(activeNotif.id)}
                      className="h-10 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white"
                    >
                      Retry Failed Delivery
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDrawerMode('none')}
                    className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                  >
                    Close
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </AnimatedDrawer>
    </PlatformAdminShell>
  );
};
