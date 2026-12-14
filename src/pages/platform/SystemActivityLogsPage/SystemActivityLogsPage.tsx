import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PlatformAdminShell } from '../../../components/Shell/PlatformAdminShell';
import { useApp } from '../../../context/AppContext';
import { AnimatedDrawer } from '../../../components/motion/AnimatedDrawer';
import { AnimatedDropdown } from '../../../components/motion/AnimatedDropdown';
import { AnimatedNumber } from '../../../components/motion/AnimatedNumber';
import { SkeletonShimmer } from '../../../components/motion/SkeletonShimmer';
import { StaggerContainer, StaggerItem } from '../../../components/motion/StaggerContainer';
import { microTransition, pageExitTransition, pageTransition } from '../../../animations/transitions';
import { collapseVariants } from '../../../animations/variants';

type RoleModeOption = 'PLATFORM_ADMIN' | 'AGENCY_ADMIN' | 'SALES_MANAGER' | 'AGENT_BLOCKED';
type AuditModeOption = 'ALL' | 'SECURITY';
type ViewStateOption = 'ready' | 'loading' | 'empty-system' | 'error';

interface AuditEvent {
  id: string;
  userId: string;
  user: string;
  email: string;
  role: 'Platform Admin' | 'Agency Admin' | 'Manager' | 'Agent' | 'System';
  agency: string;
  activity: string;
  category:
    | 'Authentication'
    | 'User Management'
    | 'Agency Management'
    | 'Lead Management'
    | 'AI Management'
    | 'Integration Management'
    | 'Security'
    | 'System Operations';
  module: string;
  ip: string;
  ts: string;
  severity: 'Info' | 'Warning' | 'High' | 'Critical';
  status: 'Success' | 'Failed' | 'Blocked';
  targetType: string;
  targetId: string;
  ua: string;
  corrId: string;
  prev: string | null;
  next: string | null;
  reason: string | null;
}

const AUDIT_EVENTS: AuditEvent[] = [
  {
    id: 'AUD-88412',
    userId: 'USR-001',
    user: 'Saeed Al Nuaimi',
    email: 'saeed@omraya.io',
    role: 'Platform Admin',
    agency: 'Platform',
    activity: 'Security Policy Updated',
    category: 'Security',
    module: 'Security',
    ip: '185.44.12.9',
    ts: '2026-12-13 10:34:18',
    severity: 'High',
    status: 'Success',
    targetType: 'Policy',
    targetId: 'POL-SESSION-TTL',
    ua: 'Chrome 131 · macOS',
    corrId: 'req_9f2a8c',
    prev: 'Session TTL: 24h',
    next: 'Session TTL: 12h',
    reason: 'Enforce stricter platform admin session rotation',
  },
  {
    id: 'AUD-88411',
    userId: 'USR-109',
    user: 'Unknown Actor',
    email: 'admin-ops@oasisrealty.ae',
    role: 'Agency Admin',
    agency: 'Oasis Realty Group',
    activity: 'Failed Login',
    category: 'Authentication',
    module: 'Authentication',
    ip: '91.204.88.14',
    ts: '2026-12-13 10:29:04',
    severity: 'High',
    status: 'Failed',
    targetType: 'AuthSession',
    targetId: 'SESS-ERR-401',
    ua: 'Firefox 133 · Windows',
    corrId: 'req_7b11e0',
    prev: null,
    next: null,
    reason: 'Invalid MFA verification code (3rd attempt)',
  },
  {
    id: 'AUD-88410',
    userId: 'USR-044',
    user: 'Nadia Al Mansoor',
    email: 'nadia@skyline.ae',
    role: 'Agent',
    agency: 'Skyline Properties',
    activity: 'Permission Denied',
    category: 'Security',
    module: 'Security',
    ip: '192.168.14.22',
    ts: '2026-12-13 10:21:55',
    severity: 'Warning',
    status: 'Blocked',
    targetType: 'PlatformAuditLog',
    targetId: 'AUD-ALL',
    ua: 'Safari 18 · iOS',
    corrId: 'req_6c90a1',
    prev: null,
    next: null,
    reason: 'Agent role attempted to access platform-wide audit endpoint',
  },
  {
    id: 'AUD-88409',
    userId: 'USR-001',
    user: 'Saeed Al Nuaimi',
    email: 'saeed@omraya.io',
    role: 'Platform Admin',
    agency: 'Platform',
    activity: 'AI Provider Configuration Updated',
    category: 'AI Management',
    module: 'AI Management',
    ip: '185.44.12.9',
    ts: '2026-12-13 10:15:30',
    severity: 'Warning',
    status: 'Success',
    targetType: 'AIProvider',
    targetId: 'PROV-OPENAI',
    ua: 'Chrome 131 · macOS',
    corrId: 'req_5a44b2',
    prev: 'Timeout: 8000ms',
    next: 'Timeout: 10000ms',
    reason: 'Mitigate peak-hour gateway timeouts',
  },
  {
    id: 'AUD-88408',
    userId: 'USR-021',
    user: 'Tariq Hassan',
    email: 'tariq@skyline.ae',
    role: 'Agency Admin',
    agency: 'Skyline Properties',
    activity: 'User Role Changed',
    category: 'User Management',
    module: 'User Management',
    ip: '86.98.41.102',
    ts: '2026-12-13 09:58:12',
    severity: 'High',
    status: 'Success',
    targetType: 'UserAccount',
    targetId: 'USR-214',
    ua: 'Chrome 131 · Windows',
    corrId: 'req_4d21f8',
    prev: 'Role: Agent',
    next: 'Role: Manager',
    reason: 'Promoted to Dubai Marina team lead',
  },
  {
    id: 'AUD-88407',
    userId: 'SYS-000',
    user: 'OMRAYA Scheduler',
    email: 'system@omraya.io',
    role: 'System',
    agency: 'Platform',
    activity: 'Background Job Failed',
    category: 'System Operations',
    module: 'System Operations',
    ip: '10.0.4.18',
    ts: '2026-12-13 09:45:00',
    severity: 'Critical',
    status: 'Failed',
    targetType: 'Integration',
    targetId: 'INT-104',
    ua: 'Worker/Node20',
    corrId: 'job_33901a',
    prev: 'Token: Active',
    next: 'Token: Expired',
    reason: 'WhatsApp Business OAuth refresh returned HTTP 401',
  },
  {
    id: 'AUD-88406',
    userId: 'USR-001',
    user: 'Saeed Al Nuaimi',
    email: 'saeed@omraya.io',
    role: 'Platform Admin',
    agency: 'Desert Rose Estates',
    activity: 'Agency Activated',
    category: 'Agency Management',
    module: 'Agency Management',
    ip: '185.44.12.9',
    ts: '2026-12-13 09:30:41',
    severity: 'Info',
    status: 'Success',
    targetType: 'Agency',
    targetId: 'AG-042',
    ua: 'Chrome 131 · macOS',
    corrId: 'req_2c88d4',
    prev: 'Status: Pending',
    next: 'Status: Active',
    reason: 'Onboarding verification completed',
  },
  {
    id: 'AUD-88405',
    userId: 'USR-033',
    user: 'Lina Farooq',
    email: 'lina@marinacrest.ae',
    role: 'Manager',
    agency: 'Marina Crest Homes',
    activity: 'Lead Assigned',
    category: 'Lead Management',
    module: 'Lead Management',
    ip: '94.200.19.77',
    ts: '2026-12-13 09:12:09',
    severity: 'Info',
    status: 'Success',
    targetType: 'Lead',
    targetId: 'LD-4491',
    ua: 'Edge 131 · Windows',
    corrId: 'req_1e77c9',
    prev: 'Assignee: Unassigned',
    next: 'Assignee: Omar Zayed',
    reason: 'Round-robin assignment rule',
  },
  {
    id: 'AUD-88404',
    userId: 'USR-021',
    user: 'Tariq Hassan',
    email: 'tariq@skyline.ae',
    role: 'Agency Admin',
    agency: 'Skyline Properties',
    activity: 'User Login',
    category: 'Authentication',
    module: 'Authentication',
    ip: '86.98.41.102',
    ts: '2026-12-13 08:55:02',
    severity: 'Info',
    status: 'Success',
    targetType: 'AuthSession',
    targetId: 'SESS-8812',
    ua: 'Chrome 131 · Windows',
    corrId: 'req_0b12a3',
    prev: null,
    next: null,
    reason: null,
  },
  {
    id: 'AUD-88403',
    userId: 'USR-001',
    user: 'Saeed Al Nuaimi',
    email: 'saeed@omraya.io',
    role: 'Platform Admin',
    agency: 'Platform',
    activity: 'Webhook Updated',
    category: 'Integration Management',
    module: 'Integration Management',
    ip: '185.44.12.9',
    ts: '2026-12-12 18:40:22',
    severity: 'Warning',
    status: 'Success',
    targetType: 'Webhook',
    targetId: 'WH-02',
    ua: 'Chrome 131 · macOS',
    corrId: 'req_9a00e1',
    prev: 'Replay Window: 600s',
    next: 'Replay Window: 300s',
    reason: 'Hardened webhook replay protection',
  },
];

function severityBadgeClass(sev: AuditEvent['severity']): string {
  if (sev === 'Critical') return 'bg-error text-on-error';
  if (sev === 'High') return 'bg-warning-tint text-on-warning-tint';
  if (sev === 'Warning') return 'bg-blue-tint text-on-blue-tint';
  return 'bg-cloud-white text-deep-navy border border-border';
}

function statusBadgeClass(st: AuditEvent['status']): string {
  if (st === 'Success') return 'bg-success-tint text-on-success-tint';
  if (st === 'Blocked') return 'bg-warning-tint text-on-warning-tint';
  return 'bg-error text-on-error';
}

export const SystemActivityLogsPage: React.FC = () => {
  const { navigate, showToast, downloadCsv } = useApp();

  const [search, setSearch] = useState('');
  const [roleMode, setRoleMode] = useState<RoleModeOption>('PLATFORM_ADMIN');
  const [auditMode, setAuditMode] = useState<AuditModeOption>('ALL');
  const [viewState, setViewState] = useState<ViewStateOption>('ready');

  // Filter fields
  const [rangeFilter, setRangeFilter] = useState<'30d' | '7d' | 'today'>('30d');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [agencyFilter, setAgencyFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  // Export Menu
  const [exportOpen, setExportOpen] = useState(false);
  const [exportScope, setExportScope] = useState('Current Filters');
  const exportWrapRef = useRef<HTMLDivElement | null>(null);
  const filtersPanelRef = useRef<HTMLElement | null>(null);

  // Slide-over Drawer
  const [selectedEvent, setSelectedEvent] = useState<AuditEvent | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (exportWrapRef.current && !exportWrapRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExportOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = AUDIT_EVENTS.filter((e) => {
      if (roleMode === 'AGENCY_ADMIN' && e.agency !== 'Skyline Properties') return false;
      if (
        roleMode === 'SALES_MANAGER' &&
        e.category !== 'Lead Management' &&
        e.category !== 'Authentication'
      ) {
        return false;
      }
      if (
        auditMode === 'SECURITY' &&
        e.category !== 'Security' &&
        e.activity !== 'Failed Login' &&
        e.activity !== 'User Role Changed'
      ) {
        return false;
      }
      if (rangeFilter === 'today' && !e.ts.startsWith('2026-12-13')) return false;
      if (roleFilter !== 'ALL' && e.role !== roleFilter) return false;
      if (agencyFilter !== 'ALL' && e.agency !== agencyFilter) return false;
      if (categoryFilter !== 'ALL' && e.category !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && e.status !== statusFilter) return false;
      if (severityFilter !== 'ALL' && e.severity !== severityFilter) return false;
      if (
        q &&
        !e.id.toLowerCase().includes(q) &&
        !e.user.toLowerCase().includes(q) &&
        !e.email.toLowerCase().includes(q) &&
        !e.activity.toLowerCase().includes(q) &&
        !e.agency.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) =>
      sortOrder === 'newest' ? b.ts.localeCompare(a.ts) : a.ts.localeCompare(b.ts),
    );
  }, [
    roleMode,
    auditMode,
    rangeFilter,
    roleFilter,
    agencyFilter,
    categoryFilter,
    statusFilter,
    severityFilter,
    search,
    sortOrder,
  ]);

  const summary = useMemo(() => {
    return {
      total: filteredEvents.length,
      userActivities: filteredEvents.filter(
        (e) => e.category === 'Authentication' || e.category === 'Lead Management',
      ).length,
      securityEvents: filteredEvents.filter(
        (e) => e.category === 'Security' || e.activity === 'Failed Login',
      ).length,
      adminActions: filteredEvents.filter(
        (e) => e.role === 'Platform Admin' || e.role === 'Agency Admin',
      ).length,
      failedEvents: filteredEvents.filter((e) => e.status === 'Failed' || e.status === 'Blocked')
        .length,
    };
  }, [filteredEvents]);

  const activeChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; value: string; clear: () => void }> = [];
    if (roleFilter !== 'ALL') {
      chips.push({
        key: 'role',
        label: 'Role',
        value: roleFilter,
        clear: () => {
          setRoleFilter('ALL');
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
    if (severityFilter !== 'ALL') {
      chips.push({
        key: 'severity',
        label: 'Severity',
        value: severityFilter,
        clear: () => {
          setSeverityFilter('ALL');
          setCurrentPage(1);
        },
      });
    }
    return chips;
  }, [roleFilter, agencyFilter, categoryFilter, statusFilter, severityFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedEvents = filteredEvents.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleRoleChange = (mode: RoleModeOption) => {
    setRoleMode(mode);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setRoleFilter('ALL');
    setAgencyFilter('ALL');
    setCategoryFilter('ALL');
    setStatusFilter('ALL');
    setSeverityFilter('ALL');
    setRangeFilter('30d');
    setSortOrder('newest');
    setSearch('');
    setAuditMode('ALL');
    setCurrentPage(1);
  };

  const refreshLogs = () => {
    setViewState('loading');
    window.setTimeout(() => {
      setViewState('ready');
      showToast('Activity logs refreshed.', 'success');
    }, 350);
  };

  const handleExport = (format: 'CSV' | 'PDF') => {
    setExportOpen(false);
    showToast(`Exporting audit logs (${format} · ${exportScope})...`, 'info');
    if (format === 'CSV') {
      const headers = [
        'Event ID',
        'User',
        'Email',
        'Role',
        'Agency',
        'Activity',
        'Category',
        'IP Address',
        'Timestamp (UTC)',
        'Severity',
        'Status',
      ];
      const rowsToExport =
        exportScope === 'All Authorized Results' ? AUDIT_EVENTS : filteredEvents;
      const rows = rowsToExport.map((e) => [
        e.id,
        e.user,
        e.email,
        e.role,
        e.agency,
        e.activity,
        e.category,
        e.ip,
        e.ts,
        e.severity,
        e.status,
      ]);
      downloadCsv('omraya-system-activity-logs.csv', headers, rows);
    }
    window.setTimeout(() => {
      showToast(`Audit export completed (${format}). Access recorded in audit trail.`, 'success');
    }, 450);
  };

  return (
    <PlatformAdminShell
      breadcrumb="System Activity Logs"
      searchValue={search}
      onSearchChange={(val) => {
        setSearch(val);
        setCurrentPage(1);
      }}
      searchPlaceholder="Search Event ID, user, email, activity, or agency..."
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
                Real Estate Agents do not have permission to access platform-wide audit logs or
                security event trails.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => navigate('dashboard')}
                  className="h-10 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy inline-flex items-center hover:bg-cloud-white"
                >
                  Return to Agency Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => handleRoleChange('PLATFORM_ADMIN')}
                  className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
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
              {/* SCOPED ROLE BANNER */}
              <AnimatePresence>
                {(roleMode === 'AGENCY_ADMIN' || roleMode === 'SALES_MANAGER') && (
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
                          {roleMode === 'AGENCY_ADMIN'
                            ? 'Scoped Audit View (Agency Admin): Showing authorized activity for Skyline Properties only.'
                            : 'Scoped Audit View (Sales Manager): Showing team-level lead and login activity only.'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRoleChange('PLATFORM_ADMIN')}
                        className="font-body text-label-md text-on-blue-tint underline"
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
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <h1 className="font-headline text-headline-md text-midnight">
                    System Activity Logs
                  </h1>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-cyan-tint text-on-cyan-tint font-mono text-label-sm">
                    DEMO WORKSPACE
                  </span>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-cloud-white border border-border font-mono text-label-sm text-deep-navy">
                    APPEND-ONLY AUDIT TRAIL
                  </span>
                </div>
                <p className="font-body text-body-md text-slate-gray">
                  Monitor platform activities, review administrative actions, and investigate
                  important system events.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() =>
                    filtersPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="h-10 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy inline-flex items-center gap-gutter-xs hover:bg-cloud-white transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    tune
                  </span>
                  <span>Configure Log Filters</span>
                </button>

                <button
                  type="button"
                  onClick={refreshLogs}
                  className="h-10 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy inline-flex items-center gap-gutter-xs hover:bg-cloud-white transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    refresh
                  </span>
                  <span>Refresh</span>
                </button>

                {/* Export Logs Dropdown */}
                <div ref={exportWrapRef} className="relative">
                  <button
                    type="button"
                    aria-expanded={exportOpen}
                    aria-haspopup="true"
                    onClick={() => setExportOpen((v) => !v)}
                    className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md inline-flex items-center gap-gutter-xs hover:bg-royal-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan transition-colors"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      download
                    </span>
                    <span>Export Logs</span>
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      expand_more
                    </span>
                  </button>
                  <AnimatedDropdown
                    open={exportOpen}
                    className="right-0 mt-2 w-72 bg-pure-white border border-border rounded-lg shadow-lg p-gutter-md z-40 flex flex-col gap-gutter-sm"
                  >
                    <div className="flex flex-col gap-gutter-xs">
                      <label
                        htmlFor="export-scope"
                        className="font-body text-label-md text-deep-navy"
                      >
                        Export Scope
                      </label>
                      <select
                        id="export-scope"
                        value={exportScope}
                        onChange={(e) => setExportScope(e.target.value)}
                        className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                      >
                        <option value="Current Filters">Current Filters</option>
                        <option value="Selected Date Range">Selected Date Range</option>
                        <option value="All Authorized Results">All Authorized Results</option>
                      </select>
                    </div>
                    <p className="font-body text-body-sm text-slate-gray">
                      Includes export timestamp, active filters, and redacted metadata. Log exports
                      are recorded in the audit trail.
                    </p>
                    <div className="flex items-center gap-gutter-sm pt-gutter-xs">
                      <button
                        type="button"
                        onClick={() => handleExport('CSV')}
                        className="flex-1 h-9 rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover transition-colors"
                      >
                        Export CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExport('PDF')}
                        className="flex-1 h-9 rounded bg-pure-white border border-border text-deep-navy font-body text-label-md hover:bg-cloud-white transition-colors"
                      >
                        Export PDF
                      </button>
                    </div>
                  </AnimatedDropdown>
                </div>
              </div>
            </section>

            {/* 4. FIVE ACTIVITY SUMMARY CARDS */}
            <StaggerContainer
              aria-label="Activity Summary"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md"
            >
              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">Total Events</span>
                  <span className="font-headline text-headline-md text-midnight tabular-nums">
                    <AnimatedNumber value={summary.total} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">Selected period</span>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">User Activities</span>
                  <span className="font-headline text-headline-md text-royal-blue tabular-nums">
                    <AnimatedNumber value={summary.userActivities} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">
                    Auth &amp; lead actions
                  </span>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">Security Events</span>
                  <span className="font-headline text-headline-md text-on-warning-tint tabular-nums">
                    <AnimatedNumber value={summary.securityEvents} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">
                    Auth failures &amp; blocks
                  </span>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">Admin Actions</span>
                  <span className="font-headline text-headline-md text-deep-navy tabular-nums">
                    <AnimatedNumber value={summary.adminActions} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">
                    Platform &amp; agency ops
                  </span>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">Failed Events</span>
                  <span className="font-headline text-headline-md text-error tabular-nums">
                    <AnimatedNumber value={summary.failedEvents} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">Failed or blocked</span>
                </div>
              </StaggerItem>
            </StaggerContainer>

            {/* 10. SECURITY MONITORING TABS + 6. FILTER TOOLBAR */}
            <section
              ref={filtersPanelRef}
              aria-label="Audit Filters"
              className="bg-pure-white border border-border rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-md"
            >
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-border pb-gutter-sm">
                <div
                  className="flex flex-wrap items-center gap-gutter-xs"
                  role="tablist"
                  aria-label="Event view mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={auditMode === 'ALL'}
                    onClick={() => {
                      setAuditMode('ALL');
                      setCurrentPage(1);
                    }}
                    className={`relative h-9 px-gutter-md rounded font-body text-label-md transition-colors ${
                      auditMode === 'ALL'
                        ? 'text-on-deep-navy'
                        : 'text-slate-gray hover:bg-cloud-white'
                    }`}
                  >
                    {auditMode === 'ALL' && (
                      <motion.span
                        layoutId="audit-mode-pill"
                        transition={microTransition}
                        className="absolute inset-0 rounded bg-deep-navy"
                      />
                    )}
                    <span className="relative z-10">All Activity Events</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={auditMode === 'SECURITY'}
                    onClick={() => {
                      setAuditMode('SECURITY');
                      setCurrentPage(1);
                    }}
                    className={`relative h-9 px-gutter-md rounded font-body text-label-md inline-flex items-center gap-gutter-xs transition-colors ${
                      auditMode === 'SECURITY'
                        ? 'text-on-deep-navy'
                        : 'text-slate-gray hover:bg-cloud-white'
                    }`}
                  >
                    {auditMode === 'SECURITY' && (
                      <motion.span
                        layoutId="audit-mode-pill"
                        transition={microTransition}
                        className="absolute inset-0 rounded bg-deep-navy"
                      />
                    )}
                    <span className="material-symbols-outlined text-title-md relative z-10" aria-hidden="true">
                      security
                    </span>
                    <span className="relative z-10">Security Event Monitoring</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <label
                    htmlFor="audit-role-preview"
                    className="font-body text-body-sm text-slate-gray"
                  >
                    Permission View:
                  </label>
                  <select
                    id="audit-role-preview"
                    value={roleMode}
                    onChange={(e) => handleRoleChange(e.target.value as RoleModeOption)}
                    className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-deep-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                  >
                    <option value="PLATFORM_ADMIN">Role: Platform Admin</option>
                    <option value="AGENCY_ADMIN">Role: Agency Admin (Scoped)</option>
                    <option value="SALES_MANAGER">Role: Sales Manager (Team)</option>
                    <option value="AGENT_BLOCKED">Role: Real Estate Agent (403)</option>
                  </select>

                  <label
                    htmlFor="audit-view-state-select"
                    className="font-body text-body-sm text-slate-gray"
                  >
                    State:
                  </label>
                  <select
                    id="audit-view-state-select"
                    value={viewState}
                    onChange={(e) => setViewState(e.target.value as ViewStateOption)}
                    className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-deep-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                  >
                    <option value="ready">Live Data</option>
                    <option value="loading">Loading</option>
                    <option value="empty-system">No Activity Recorded</option>
                    <option value="error">Failed Log Retrieval</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="f-range" className="font-body text-label-sm text-slate-gray">
                    Date Range
                  </label>
                  <select
                    id="f-range"
                    value={rangeFilter}
                    onChange={(e) => {
                      setRangeFilter(e.target.value as '30d' | '7d' | 'today');
                      setCurrentPage(1);
                    }}
                    className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                  >
                    <option value="30d">Last 30 Days</option>
                    <option value="7d">Last 7 Days</option>
                    <option value="today">Today</option>
                  </select>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="f-role" className="font-body text-label-sm text-slate-gray">
                    Role
                  </label>
                  <select
                    id="f-role"
                    value={roleFilter}
                    onChange={(e) => {
                      setRoleFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                  >
                    <option value="ALL">All Roles</option>
                    <option value="Platform Admin">Platform Admin</option>
                    <option value="Agency Admin">Agency Admin</option>
                    <option value="Manager">Manager</option>
                    <option value="Agent">Agent</option>
                    <option value="System">System</option>
                  </select>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="f-agency" className="font-body text-label-sm text-slate-gray">
                    Agency
                  </label>
                  <select
                    id="f-agency"
                    value={agencyFilter}
                    onChange={(e) => {
                      setAgencyFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                  >
                    <option value="ALL">All Agencies</option>
                    <option value="Platform">Platform</option>
                    <option value="Skyline Properties">Skyline Properties</option>
                    <option value="Oasis Realty Group">Oasis Realty Group</option>
                    <option value="Marina Crest Homes">Marina Crest Homes</option>
                    <option value="Desert Rose Estates">Desert Rose Estates</option>
                    <option value="Al Noor Brokerage">Al Noor Brokerage</option>
                  </select>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="f-category" className="font-body text-label-sm text-slate-gray">
                    Category
                  </label>
                  <select
                    id="f-category"
                    value={categoryFilter}
                    onChange={(e) => {
                      setCategoryFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                  >
                    <option value="ALL">All Categories</option>
                    <option value="Authentication">Authentication</option>
                    <option value="User Management">User Management</option>
                    <option value="Agency Management">Agency Management</option>
                    <option value="Lead Management">Lead Management</option>
                    <option value="AI Management">AI Management</option>
                    <option value="Integration Management">Integration Management</option>
                    <option value="Security">Security</option>
                    <option value="System Operations">System Operations</option>
                  </select>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="f-status" className="font-body text-label-sm text-slate-gray">
                    Event Status
                  </label>
                  <select
                    id="f-status"
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="Success">Success</option>
                    <option value="Failed">Failed</option>
                    <option value="Blocked">Blocked</option>
                  </select>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="f-severity" className="font-body text-label-sm text-slate-gray">
                    Severity
                  </label>
                  <select
                    id="f-severity"
                    value={severityFilter}
                    onChange={(e) => {
                      setSeverityFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                  >
                    <option value="ALL">All Severities</option>
                    <option value="Info">Info</option>
                    <option value="Warning">Warning</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <label htmlFor="f-sort" className="font-body text-label-sm text-slate-gray">
                    Sort Order
                  </label>
                  <select
                    id="f-sort"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
                    className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                  </select>
                </div>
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
                    className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-sm text-deep-navy hover:bg-cloud-white"
                  >
                    Clear Filters
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentPage(1);
                      showToast('Filters applied.', 'info');
                    }}
                    className="h-8 px-gutter-sm rounded bg-royal-blue text-on-royal-blue font-body text-label-sm hover:bg-royal-blue-hover"
                  >
                    Apply Filters
                  </button>
                </div>
              </div>
            </section>

            {/* LOADING / EMPTY / ERROR / READY STATES */}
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
                  <SkeletonShimmer count={4} className="flex flex-col gap-gutter-sm" itemClassName="h-10 rounded" />
                </motion.section>
              )}

              {viewState === 'empty-system' && (
                <motion.section
                  key="empty-system"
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
                    receipt_long
                  </span>
                  <h2 className="font-headline text-title-lg text-midnight">
                    No Activity Recorded
                  </h2>
                  <p className="font-body text-body-md text-slate-gray max-w-md">
                    No audit events have been recorded in this workspace for the configured retention
                    window.
                  </p>
                </motion.section>
              )}

              {viewState === 'error' && (
                <motion.section
                  key="error"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={pageTransition}
                  className="bg-pure-white border border-error rounded-lg p-gutter-xl flex flex-col items-center justify-center gap-gutter-md text-center"
                >
                  <span
                    className="material-symbols-outlined text-headline-lg text-error"
                    aria-hidden="true"
                  >
                    cloud_off
                  </span>
                  <h2 className="font-headline text-title-lg text-midnight">
                    Failed Log Retrieval
                  </h2>
                  <p className="font-body text-body-md text-slate-gray max-w-md">
                    The audit log store could not be queried. Retry to fetch the latest
                    tamper-resistant event stream.
                  </p>
                  <button
                    type="button"
                    onClick={refreshLogs}
                    className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                  >
                    Retry Query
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
                  className="flex flex-col gap-gutter-md"
                >
                {filteredEvents.length === 0 ? (
                  <section className="bg-pure-white border border-border rounded-lg p-gutter-xl flex flex-col items-center justify-center gap-gutter-md text-center">
                    <span
                      className="material-symbols-outlined text-headline-lg text-slate-gray"
                      aria-hidden="true"
                    >
                      filter_alt_off
                    </span>
                    <h2 className="font-headline text-title-lg text-midnight">
                      No Matching Filter Results
                    </h2>
                    <p className="font-body text-body-md text-slate-gray max-w-md">
                      No audit events match your current search or filter criteria.
                    </p>
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                    >
                      Clear Filters
                    </button>
                  </section>
                ) : (
                  <>
                    {/* 5. ACTIVITY LOG TABLE (Desktop & Tablet) */}
                    <section
                      aria-label="System Activity Table"
                      className="hidden md:flex bg-pure-white border border-border rounded-lg shadow-sm overflow-hidden flex-col"
                    >
                      <div className="px-gutter-lg py-gutter-md border-b border-border flex items-center justify-between">
                        <span className="font-body text-label-md text-deep-navy">
                          Showing {filteredEvents.length}{' '}
                          {filteredEvents.length === 1 ? 'event' : 'events'}
                        </span>
                        <span className="font-mono text-label-sm text-slate-gray">
                          Tamper-resistant append-only store · UTC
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
                                Event ID
                              </th>
                              <th
                                scope="col"
                                className="py-gutter-sm px-gutter-sm font-body text-label-md text-deep-navy"
                              >
                                User
                              </th>
                              <th
                                scope="col"
                                className="py-gutter-sm px-gutter-sm font-body text-label-md text-deep-navy"
                              >
                                Role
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
                                Activity
                              </th>
                              <th
                                scope="col"
                                className="py-gutter-sm px-gutter-sm font-body text-label-md text-deep-navy"
                              >
                                Module
                              </th>
                              <th
                                scope="col"
                                className="py-gutter-sm px-gutter-sm font-body text-label-md text-deep-navy"
                              >
                                IP Address
                              </th>
                              <th
                                scope="col"
                                className="py-gutter-sm px-gutter-sm font-body text-label-md text-deep-navy"
                              >
                                Timestamp
                              </th>
                              <th
                                scope="col"
                                className="py-gutter-sm px-gutter-sm font-body text-label-md text-deep-navy"
                              >
                                Severity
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
                            {paginatedEvents.map((e) => (
                              <tr
                                key={e.id}
                                className="hover:bg-cloud-white/60 transition-colors"
                              >
                                <td className="py-gutter-sm px-gutter-sm font-mono text-label-sm text-royal-blue">
                                  {e.id}
                                </td>
                                <td className="py-gutter-sm px-gutter-sm font-label text-midnight">
                                  {e.user}
                                </td>
                                <td className="py-gutter-sm px-gutter-sm text-slate-gray">
                                  {e.role}
                                </td>
                                <td className="py-gutter-sm px-gutter-sm text-deep-navy">
                                  {e.agency}
                                </td>
                                <td className="py-gutter-sm px-gutter-sm text-midnight">
                                  {e.activity}
                                </td>
                                <td className="py-gutter-sm px-gutter-sm text-slate-gray">
                                  {e.module}
                                </td>
                                <td className="py-gutter-sm px-gutter-sm font-mono text-label-sm text-slate-gray">
                                  {e.ip}
                                </td>
                                <td className="py-gutter-sm px-gutter-sm font-mono text-label-sm text-slate-gray">
                                  {e.ts}
                                </td>
                                <td className="py-gutter-sm px-gutter-sm">
                                  <span
                                    className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm ${severityBadgeClass(e.severity)}`}
                                  >
                                    {e.severity}
                                  </span>
                                </td>
                                <td className="py-gutter-sm px-gutter-sm">
                                  <span
                                    className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm ${statusBadgeClass(e.status)}`}
                                  >
                                    {e.status}
                                  </span>
                                </td>
                                <td className="py-gutter-sm px-gutter-sm text-right">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedEvent(e)}
                                    className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-sm text-deep-navy hover:bg-cloud-white transition-colors"
                                  >
                                    View Details
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="px-gutter-lg py-gutter-sm border-t border-border bg-cloud-white/50 flex items-center justify-between gap-gutter-sm">
                        <span className="font-body text-body-sm text-slate-gray">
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

                    {/* MOBILE STACKED CARDS */}
                    <section
                      aria-label="Activity Log Cards"
                      className="md:hidden flex flex-col gap-gutter-sm"
                    >
                      {paginatedEvents.map((e) => (
                        <article
                          key={e.id}
                          className="bg-pure-white border border-border rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-xs"
                        >
                          <div className="flex items-center justify-between gap-gutter-xs">
                            <span className="font-mono text-label-sm text-royal-blue">{e.id}</span>
                            <div className="flex items-center gap-gutter-xs">
                              <span
                                className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm ${severityBadgeClass(e.severity)}`}
                              >
                                {e.severity}
                              </span>
                              <span
                                className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm ${statusBadgeClass(e.status)}`}
                              >
                                {e.status}
                              </span>
                            </div>
                          </div>
                          <h3 className="font-headline text-title-md text-midnight">
                            {e.activity}
                          </h3>
                          <p className="font-body text-body-sm text-slate-gray">
                            {e.user} ({e.role}) · {e.agency}
                          </p>
                          <div className="flex items-center justify-between pt-gutter-xs border-t border-border">
                            <span className="font-mono text-label-sm text-slate-gray">{e.ts}</span>
                            <button
                              type="button"
                              onClick={() => setSelectedEvent(e)}
                              className="h-8 px-gutter-sm rounded border border-border bg-cloud-white font-body text-label-sm text-deep-navy"
                            >
                              View Details
                            </button>
                          </div>
                        </article>
                      ))}
                    </section>
                  </>
                )}
                </motion.div>
              )}
            </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 8. ACTIVITY DETAILS DRAWER */}
      <AnimatedDrawer
        open={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        widthClass="md:max-w-lg"
        panelClassName="bg-pure-white h-full overflow-hidden shadow-xl border-border flex flex-col justify-between"
        ariaLabel="Activity Details"
      >
        {selectedEvent && (
          <>
            <div className="p-gutter-lg border-b border-border flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col">
                <span className="font-mono text-label-sm text-slate-gray">
                  {selectedEvent.id} · {selectedEvent.category.toUpperCase()}
                </span>
                <h2 className="font-headline text-title-lg text-midnight">
                  {selectedEvent.activity}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Close details drawer"
                className="w-9 h-9 rounded border border-border text-slate-gray hover:text-midnight hover:bg-cloud-white inline-flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md">
              <div className="p-gutter-md rounded-lg border border-border bg-cloud-white flex items-start gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-title-md text-deep-navy shrink-0"
                  aria-hidden="true"
                >
                  verified_user
                </span>
                <p className="font-body text-body-sm text-slate-gray">
                  Append-only audit record. Passwords, API keys, and private customer payloads are
                  redacted.
                </p>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-title-md text-midnight">Event Information</h3>
                <div className="flex flex-col divide-y divide-border border border-border rounded-lg font-body text-body-sm">
                  <div className="p-gutter-sm flex justify-between">
                    <span className="text-slate-gray">Event ID</span>
                    <span className="font-mono text-midnight">{selectedEvent.id}</span>
                  </div>
                  <div className="p-gutter-sm flex justify-between">
                    <span className="text-slate-gray">Category</span>
                    <span className="text-midnight">{selectedEvent.category}</span>
                  </div>
                  <div className="p-gutter-sm flex justify-between">
                    <span className="text-slate-gray">Severity / Status</span>
                    <span className="font-mono text-midnight">
                      {selectedEvent.severity} · {selectedEvent.status}
                    </span>
                  </div>
                  <div className="p-gutter-sm flex justify-between">
                    <span className="text-slate-gray">Timestamp (UTC)</span>
                    <span className="font-mono text-slate-gray">{selectedEvent.ts}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-title-md text-midnight">User Information</h3>
                <div className="flex flex-col divide-y divide-border border border-border rounded-lg font-body text-body-sm">
                  <div className="p-gutter-sm flex justify-between">
                    <span className="text-slate-gray">User ID</span>
                    <span className="font-mono text-midnight">{selectedEvent.userId}</span>
                  </div>
                  <div className="p-gutter-sm flex justify-between">
                    <span className="text-slate-gray">User Name</span>
                    <span className="text-midnight">{selectedEvent.user}</span>
                  </div>
                  <div className="p-gutter-sm flex justify-between">
                    <span className="text-slate-gray">Email</span>
                    <span className="font-mono text-midnight">{selectedEvent.email}</span>
                  </div>
                  <div className="p-gutter-sm flex justify-between">
                    <span className="text-slate-gray">Assigned Role</span>
                    <span className="text-midnight">{selectedEvent.role}</span>
                  </div>
                  <div className="p-gutter-sm flex justify-between">
                    <span className="text-slate-gray">Associated Agency</span>
                    <span className="text-midnight">{selectedEvent.agency}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-title-md text-midnight">Event Context</h3>
                <div className="flex flex-col divide-y divide-border border border-border rounded-lg font-body text-body-sm">
                  <div className="p-gutter-sm flex justify-between">
                    <span className="text-slate-gray">Module</span>
                    <span className="text-midnight">{selectedEvent.module}</span>
                  </div>
                  <div className="p-gutter-sm flex justify-between">
                    <span className="text-slate-gray">Target Resource</span>
                    <span className="font-mono text-midnight">
                      {selectedEvent.targetType} ({selectedEvent.targetId})
                    </span>
                  </div>
                  <div className="p-gutter-sm flex justify-between">
                    <span className="text-slate-gray">Source IP</span>
                    <span className="font-mono text-midnight">{selectedEvent.ip}</span>
                  </div>
                  <div className="p-gutter-sm flex justify-between">
                    <span className="text-slate-gray">Device / Browser</span>
                    <span className="text-midnight">{selectedEvent.ua}</span>
                  </div>
                  <div className="p-gutter-sm flex justify-between">
                    <span className="text-slate-gray">Correlation ID</span>
                    <span className="font-mono text-slate-gray">{selectedEvent.corrId}</span>
                  </div>
                </div>
              </div>

              {(selectedEvent.prev || selectedEvent.next || selectedEvent.reason) && (
                <div className="flex flex-col gap-gutter-xs">
                  <h3 className="font-headline text-title-md text-midnight">Change Details</h3>
                  <div className="flex flex-col divide-y divide-border border border-border rounded-lg font-body text-body-sm">
                    {selectedEvent.prev && (
                      <div className="p-gutter-sm flex justify-between">
                        <span className="text-slate-gray">Previous Value</span>
                        <span className="font-mono text-midnight">{selectedEvent.prev}</span>
                      </div>
                    )}
                    {selectedEvent.next && (
                      <div className="p-gutter-sm flex justify-between">
                        <span className="text-slate-gray">Updated Value</span>
                        <span className="font-mono text-on-success-tint">{selectedEvent.next}</span>
                      </div>
                    )}
                    {selectedEvent.reason && (
                      <div className="p-gutter-sm flex flex-col gap-1">
                        <span className="text-slate-gray">Recorded Reason</span>
                        <span className="text-midnight">{selectedEvent.reason}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="p-gutter-lg border-t border-border bg-cloud-white flex items-center justify-between gap-gutter-sm">
              <span className="font-mono text-label-sm text-slate-gray">Immutable Record</span>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
              >
                Close
              </button>
            </div>
          </>
        )}
      </AnimatedDrawer>
    </PlatformAdminShell>
  );
};
