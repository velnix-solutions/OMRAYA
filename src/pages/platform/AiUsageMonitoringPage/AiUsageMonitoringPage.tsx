import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PlatformAdminShell } from '../../../components/Shell/PlatformAdminShell';
import { useApp } from '../../../context/AppContext';
import { AnimatedDrawer } from '../../../components/motion/AnimatedDrawer';
import { AnimatedDropdown } from '../../../components/motion/AnimatedDropdown';
import { AnimatedNumber } from '../../../components/motion/AnimatedNumber';
import { SkeletonShimmer } from '../../../components/motion/SkeletonShimmer';
import { StaggerContainer, StaggerItem } from '../../../components/motion/StaggerContainer';
import { chartTransition } from '../../../animations/transitions';

type DateRangeOption = 'today' | '7d' | '30d' | '90d' | 'custom';
type ViewStateOption = 'ready' | 'loading' | 'empty' | 'error' | 'provider-unavailable';
type RoleModeOption = 'PLATFORM_ADMIN' | 'AGENCY_ADMIN' | 'AGENT_BLOCKED';
type GranularityOption = 'daily' | 'weekly' | 'monthly';
type AgencySortKey = 'total' | 'inputTokens';

interface ProviderInfo {
  id: string;
  name: string;
  model: string;
  status: 'Operational' | 'Degraded' | 'Unavailable';
  total: number;
  failed: number;
  avgSec: string;
  lastCheck: string;
  inputM: number;
  outputM: number;
}

interface AgencyUsageRow {
  agency: string;
  provider: string;
  total: number;
  success: number;
  failed: number;
  inputTokens: number;
  outputTokens: number;
  avgSec: string;
  lastActivity: string;
}

interface RequestLogRow {
  id: string;
  agency: string;
  provider: string;
  model: string;
  type: 'Chatbot' | 'Qualification' | 'Summary';
  inTok: number;
  outTok: number;
  time: string;
  status: 'Success' | 'Failed' | 'Timeout';
  ts: string;
}

interface FailureEvent {
  reqId: string;
  provider: string;
  category: string;
  ts: string;
  retry: string;
  msg: string;
}

type DrawerTarget =
  | { kind: 'agency'; data: AgencyUsageRow }
  | { kind: 'provider'; data: ProviderInfo }
  | { kind: 'metadata'; data: RequestLogRow }
  | null;

const PROVIDERS: ProviderInfo[] = [
  {
    id: 'OpenAI',
    name: 'OpenAI',
    model: 'gpt-4o-mini',
    status: 'Operational',
    total: 26420,
    failed: 318,
    avgSec: '1.12s',
    lastCheck: '2026-12-13 10:32 UTC',
    inputM: 6.8,
    outputM: 3.1,
  },
  {
    id: 'Anthropic',
    name: 'Anthropic',
    model: 'claude-3-5-sonnet',
    status: 'Operational',
    total: 15165,
    failed: 242,
    avgSec: '1.38s',
    lastCheck: '2026-12-13 10:32 UTC',
    inputM: 4.1,
    outputM: 1.9,
  },
  {
    id: 'Google Gemini',
    name: 'Google Gemini',
    model: 'gemini-2.0-flash',
    status: 'Degraded',
    total: 7335,
    failed: 174,
    avgSec: '1.46s',
    lastCheck: '2026-12-13 10:31 UTC',
    inputM: 1.7,
    outputM: 0.8,
  },
];

const AGENCY_USAGE: AgencyUsageRow[] = [
  {
    agency: 'Skyline Properties',
    provider: 'OpenAI',
    total: 12450,
    success: 12310,
    failed: 140,
    inputTokens: 3420000,
    outputTokens: 1580000,
    avgSec: '1.08s',
    lastActivity: '2026-12-13 10:31',
  },
  {
    agency: 'Oasis Realty Group',
    provider: 'Anthropic',
    total: 10200,
    success: 10040,
    failed: 160,
    inputTokens: 2810000,
    outputTokens: 1320000,
    avgSec: '1.31s',
    lastActivity: '2026-12-13 10:29',
  },
  {
    agency: 'Al Noor Brokerage',
    provider: 'OpenAI',
    total: 9410,
    success: 9295,
    failed: 115,
    inputTokens: 2590000,
    outputTokens: 1190000,
    avgSec: '1.15s',
    lastActivity: '2026-12-13 10:25',
  },
  {
    agency: 'Marina Crest Homes',
    provider: 'Google Gemini',
    total: 8940,
    success: 8780,
    failed: 160,
    inputTokens: 2150000,
    outputTokens: 980000,
    avgSec: '1.42s',
    lastActivity: '2026-12-13 10:22',
  },
  {
    agency: 'Desert Rose Estates',
    provider: 'Anthropic',
    total: 4680,
    success: 4595,
    failed: 85,
    inputTokens: 1120000,
    outputTokens: 510000,
    avgSec: '1.35s',
    lastActivity: '2026-12-13 09:54',
  },
  {
    agency: 'Pearl Harbor Realty',
    provider: 'OpenAI',
    total: 3240,
    success: 3166,
    failed: 74,
    inputTokens: 510000,
    outputTokens: 220000,
    avgSec: '1.21s',
    lastActivity: '2026-12-12 18:10',
  },
];

const REQUEST_LOGS: RequestLogRow[] = [
  {
    id: 'REQ-94821',
    agency: 'Skyline Properties',
    provider: 'OpenAI',
    model: 'gpt-4o-mini',
    type: 'Chatbot',
    inTok: 412,
    outTok: 184,
    time: '0.94s',
    status: 'Success',
    ts: '2026-12-13 10:31:42',
  },
  {
    id: 'REQ-94820',
    agency: 'Oasis Realty Group',
    provider: 'Anthropic',
    model: 'claude-3-5-sonnet',
    type: 'Qualification',
    inTok: 685,
    outTok: 240,
    time: '1.28s',
    status: 'Success',
    ts: '2026-12-13 10:30:19',
  },
  {
    id: 'REQ-94819',
    agency: 'Marina Crest Homes',
    provider: 'Google Gemini',
    model: 'gemini-2.0-flash',
    type: 'Summary',
    inTok: 520,
    outTok: 0,
    time: '8.00s',
    status: 'Timeout',
    ts: '2026-12-13 10:28:05',
  },
  {
    id: 'REQ-94818',
    agency: 'Al Noor Brokerage',
    provider: 'OpenAI',
    model: 'gpt-4o-mini',
    type: 'Chatbot',
    inTok: 390,
    outTok: 175,
    time: '1.05s',
    status: 'Success',
    ts: '2026-12-13 10:25:44',
  },
  {
    id: 'REQ-94817',
    agency: 'Desert Rose Estates',
    provider: 'Anthropic',
    model: 'claude-3-5-sonnet',
    type: 'Qualification',
    inTok: 610,
    outTok: 0,
    time: '0.62s',
    status: 'Failed',
    ts: '2026-12-13 10:21:11',
  },
  {
    id: 'REQ-94816',
    agency: 'Skyline Properties',
    provider: 'OpenAI',
    model: 'gpt-4o-mini',
    type: 'Summary',
    inTok: 890,
    outTok: 310,
    time: '1.19s',
    status: 'Success',
    ts: '2026-12-13 10:18:03',
  },
];

const FAILURES: FailureEvent[] = [
  {
    reqId: 'REQ-94819',
    provider: 'Google Gemini',
    category: 'Gateway Timeout (504)',
    ts: '2026-12-13 10:28 UTC',
    retry: 'Retried · Succeeded',
    msg: 'Upstream inference exceeded 8000ms deadline.',
  },
  {
    reqId: 'REQ-94817',
    provider: 'Anthropic',
    category: 'Rate Limit (429)',
    ts: '2026-12-13 10:21 UTC',
    retry: 'Queued for Backoff',
    msg: 'Provider concurrency quota temporarily reached.',
  },
  {
    reqId: 'REQ-94792',
    provider: 'OpenAI',
    category: 'Transient Network Error',
    ts: '2026-12-13 09:47 UTC',
    retry: 'Retried · Succeeded',
    msg: 'Connection reset before response header.',
  },
];

const RANGE_SCALE: Record<DateRangeOption, number> = {
  today: 0.08,
  '7d': 0.28,
  '30d': 1,
  '90d': 2.75,
  custom: 0.85,
};

const REPORT_TYPES = [
  'AI Usage Summary',
  'Agency Usage Report',
  'Provider Performance Report',
  'Request Logs',
  'Failure Report',
] as const;

const SvgProgressBar: React.FC<{
  percent: number;
  fillHex: string;
}> = ({ percent, fillHex }) => {
  const prefersReduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className="h-2 rounded-full bg-pure-white border border-border overflow-hidden">
      <motion.div
        className="h-full rounded-full"
        style={{ backgroundColor: fillHex }}
        initial={prefersReduced ? false : { width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={chartTransition}
      />
    </div>
  );
};

export const AiUsageMonitoringPage: React.FC = () => {
  const { navigate, showToast, downloadCsv } = useApp();
  const prefersReduced = useReducedMotion();

  const [search, setSearch] = useState('');
  const [roleMode, setRoleMode] = useState<RoleModeOption>('PLATFORM_ADMIN');
  const [dateRange, setDateRange] = useState<DateRangeOption>('30d');
  const [customStart, setCustomStart] = useState('2026-11-13');
  const [customEnd, setCustomEnd] = useState('2026-12-13');
  const [providerFilter, setProviderFilter] = useState('ALL');
  const [agencyScope, setAgencyScope] = useState('ALL');
  const [viewState, setViewState] = useState<ViewStateOption>('ready');
  const [lastRefreshed, setLastRefreshed] = useState('10:33 UTC');
  const [granularity, setGranularity] = useState<GranularityOption>('weekly');

  // Export Menu
  const [exportOpen, setExportOpen] = useState(false);
  const [reportType, setReportType] = useState<string>(REPORT_TYPES[0]);
  const exportWrapRef = useRef<HTMLDivElement | null>(null);

  // Tables
  const [agencySortKey, setAgencySortKey] = useState<AgencySortKey>('total');
  const [agencySortDir, setAgencySortDir] = useState<'asc' | 'desc'>('desc');
  const [agencyPage, setAgencyPage] = useState(1);

  const [logModelFilter, setLogModelFilter] = useState('ALL');
  const [logTypeFilter, setLogTypeFilter] = useState('ALL');
  const [logStatusFilter, setLogStatusFilter] = useState('ALL');
  const [logPage, setLogPage] = useState(1);
  const pageSize = 5;

  // Threshold Limits Form
  const [platformLimit, setPlatformLimit] = useState('60000');
  const [agencyLimit, setAgencyLimit] = useState('15000');
  const [tokenThreshold, setTokenThreshold] = useState('25');
  const [alertThreshold, setAlertThreshold] = useState('80');

  // Slide-over Drawer
  const [drawerTarget, setDrawerTarget] = useState<DrawerTarget>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (exportWrapRef.current && !exportWrapRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExportOpen(false);
        setDrawerTarget(null);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const handleRoleModeChange = (mode: RoleModeOption) => {
    setRoleMode(mode);
    if (mode === 'AGENCY_ADMIN') {
      setAgencyScope('Skyline Properties');
    } else if (mode === 'PLATFORM_ADMIN') {
      setAgencyScope('ALL');
    }
    setAgencyPage(1);
    setLogPage(1);
  };

  const scale = RANGE_SCALE[dateRange] ?? 1;

  const filteredAgencyRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return AGENCY_USAGE.filter((r) => {
      if (providerFilter !== 'ALL' && r.provider !== providerFilter) return false;
      if (agencyScope !== 'ALL' && r.agency !== agencyScope) return false;
      if (q && !r.agency.toLowerCase().includes(q) && !r.provider.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    }).sort((a, b) =>
      agencySortDir === 'asc'
        ? a[agencySortKey] - b[agencySortKey]
        : b[agencySortKey] - a[agencySortKey],
    );
  }, [providerFilter, agencyScope, search, agencySortKey, agencySortDir]);

  const agencyTotalPages = Math.max(1, Math.ceil(filteredAgencyRows.length / pageSize));
  const safeAgencyPage = Math.min(Math.max(1, agencyPage), agencyTotalPages);
  const paginatedAgencies = filteredAgencyRows.slice(
    (safeAgencyPage - 1) * pageSize,
    safeAgencyPage * pageSize,
  );

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return REQUEST_LOGS.filter((l) => {
      if (providerFilter !== 'ALL' && l.provider !== providerFilter) return false;
      if (agencyScope !== 'ALL' && l.agency !== agencyScope) return false;
      if (logModelFilter !== 'ALL' && l.model !== logModelFilter) return false;
      if (logTypeFilter !== 'ALL' && l.type !== logTypeFilter) return false;
      if (logStatusFilter !== 'ALL' && l.status !== logStatusFilter) return false;
      if (q && !l.id.toLowerCase().includes(q) && !l.agency.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [
    providerFilter,
    agencyScope,
    logModelFilter,
    logTypeFilter,
    logStatusFilter,
    search,
  ]);

  const logTotalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const safeLogPage = Math.min(Math.max(1, logPage), logTotalPages);
  const paginatedLogs = filteredLogs.slice(
    (safeLogPage - 1) * pageSize,
    safeLogPage * pageSize,
  );

  const kpis = useMemo(() => {
    const total = Math.round(filteredAgencyRows.reduce((s, r) => s + r.total, 0) * scale);
    const success = Math.round(filteredAgencyRows.reduce((s, r) => s + r.success, 0) * scale);
    const failed = Math.max(0, total - success);
    const inTok = Math.round(filteredAgencyRows.reduce((s, r) => s + r.inputTokens, 0) * scale);
    const outTok = Math.round(filteredAgencyRows.reduce((s, r) => s + r.outputTokens, 0) * scale);
    const totalM = ((inTok + outTok) / 1_000_000).toFixed(1);
    const inM = (inTok / 1_000_000).toFixed(1);
    const outM = (outTok / 1_000_000).toFixed(1);
    const sRate = total > 0 ? ((success / total) * 100).toFixed(1) : '0.0';
    const fRate = total > 0 ? ((failed / total) * 100).toFixed(1) : '0.0';
    const fRatePrecise = total > 0 ? ((failed / total) * 100).toFixed(2) : '0.00';

    return {
      total,
      success,
      failed,
      totalM,
      inM,
      outM,
      sRate,
      fRate,
      fRatePrecise,
      timeouts: Math.round(failed * 0.3),
      providerErrors: Math.round(failed * 0.7),
    };
  }, [filteredAgencyRows, scale]);

  const visibleProviders = useMemo(() => {
    const simulateUnavailable = viewState === 'provider-unavailable';
    return PROVIDERS.filter((p) => providerFilter === 'ALL' || p.name === providerFilter).map(
      (p) => ({
        ...p,
        status:
          simulateUnavailable && p.id === 'Google Gemini'
            ? ('Unavailable' as const)
            : p.status,
      }),
    );
  }, [providerFilter, viewState]);

  const activeProviderCount = visibleProviders.filter(
    (p) => p.status === 'Operational' || p.status === 'Degraded',
  ).length;

  const chartData = useMemo(() => {
    const labels =
      granularity === 'daily'
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : granularity === 'weekly'
          ? ['W1', 'W2', 'W3', 'W4', 'W5', 'W6']
          : ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const pts = labels.map((l, i) => ({
      label: l,
      value: Math.round((6400 + i * 780) * scale),
    }));

    const w = 420;
    const h = 140;
    const padX = 24;
    const padY = 18;
    const maxVal = Math.max(...pts.map((p) => p.value), 1);
    const stepX = (w - padX * 2) / Math.max(pts.length - 1, 1);

    const coords = pts.map((p, i) => ({
      x: padX + i * stepX,
      y: h - padY - (p.value / maxVal) * (h - padY * 2),
      label: p.label,
    }));

    const linePath = coords
      .map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
      .join(' ');
    const areaPath =
      coords.length > 0
        ? `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${h - padY} L${coords[0].x.toFixed(1)},${h - padY} Z`
        : '';

    const slot = (w - padX * 2) / labels.length;
    const bw = 14;
    const tokenBars = labels.map((label, i) => {
      const xBase = padX + i * slot + slot / 2;
      const inH = 38 + i * 8;
      const outH = 18 + i * 4;
      return { label, xBase, inH, outH, bw };
    });

    return { labels, w, h, padX, padY, coords, linePath, areaPath, tokenBars };
  }, [granularity, scale]);

  const resetLogFilters = () => {
    setLogModelFilter('ALL');
    setLogTypeFilter('ALL');
    setLogStatusFilter('ALL');
    setLogPage(1);
  };

  const resetFilters = () => {
    setDateRange('30d');
    setProviderFilter('ALL');
    setAgencyScope(roleMode === 'AGENCY_ADMIN' ? 'Skyline Properties' : 'ALL');
    setSearch('');
    setViewState('ready');
    setAgencyPage(1);
    resetLogFilters();
  };

  const refreshMonitoring = () => {
    setViewState('loading');
    window.setTimeout(() => {
      setViewState('ready');
      const now = new Date();
      const hh = String(now.getUTCHours()).padStart(2, '0');
      const mm = String(now.getUTCMinutes()).padStart(2, '0');
      setLastRefreshed(`${hh}:${mm} UTC`);
      showToast('AI usage telemetry refreshed.', 'success');
    }, 350);
  };

  const handleExport = (format: 'CSV' | 'PDF') => {
    setExportOpen(false);
    if (format === 'CSV') {
      if (reportType === 'Request Logs' || reportType === 'Failure Report') {
        const headers = [
          'Request ID',
          'Agency',
          'Provider',
          'Model',
          'Type',
          'Input Tokens',
          'Output Tokens',
          'Response Time',
          'Status',
          'Timestamp',
        ];
        const rows = filteredLogs.map((l) => [
          l.id,
          l.agency,
          l.provider,
          l.model,
          l.type,
          l.inTok,
          l.outTok,
          l.time,
          l.status,
          l.ts,
        ]);
        downloadCsv(
          `omraya-${reportType.toLowerCase().replace(/\s+/g, '-')}.csv`,
          headers,
          rows,
        );
      } else {
        const headers = [
          'Agency',
          'Provider',
          'Total Requests',
          'Successful',
          'Failed',
          'Input Tokens',
          'Output Tokens',
          'Avg Response',
          'Last Activity',
        ];
        const rows = filteredAgencyRows.map((r) => [
          r.agency,
          r.provider,
          Math.round(r.total * scale),
          Math.round(r.success * scale),
          Math.round(r.failed * scale),
          Math.round(r.inputTokens * scale),
          Math.round(r.outputTokens * scale),
          r.avgSec,
          r.lastActivity,
        ]);
        downloadCsv(
          `omraya-${reportType.toLowerCase().replace(/\s+/g, '-')}.csv`,
          headers,
          rows,
        );
      }
    }
    showToast(
      `Generated ${reportType} (${format}) with active filters and redacted payloads.`,
      'success',
    );
  };

  const handleSortAgency = (key: AgencySortKey) => {
    if (agencySortKey === key) {
      setAgencySortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setAgencySortKey(key);
      setAgencySortDir('desc');
    }
  };

  const handleSaveLimits = (e: React.FormEvent) => {
    e.preventDefault();
    showToast('Platform and agency AI usage thresholds saved.', 'success');
  };

  const openMetadataByReqId = (reqId: string) => {
    const match = REQUEST_LOGS.find((x) => x.id === reqId) || {
      id: reqId,
      agency: 'Marina Crest Homes',
      provider: 'Google Gemini',
      model: 'gemini-2.0-flash',
      type: 'Summary' as const,
      inTok: 520,
      outTok: 0,
      time: '8.00s',
      status: 'Timeout' as const,
      ts: '2026-12-13 10:28:05',
    };
    setDrawerTarget({ kind: 'metadata', data: match });
  };

  return (
    <PlatformAdminShell
      breadcrumb="AI Usage Monitoring"
      searchValue={search}
      onSearchChange={(val) => {
        setSearch(val);
        setAgencyPage(1);
        setLogPage(1);
      }}
      searchPlaceholder="Search Request ID or agency..."
    >
      <div className="max-w-[1440px] mx-auto pb-16 flex flex-col gap-gutter-lg">
        {/* 403 ACCESS DENIED STATE (Role Preview: Sales Manager / Agent) */}
        <AnimatePresence mode="wait">
        {roleMode === 'AGENT_BLOCKED' ? (
          <motion.section
            key="ai-role-blocked"
            initial={prefersReduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="bg-pure-white border border-error rounded-lg p-gutter-xl flex flex-col items-center justify-center gap-gutter-md text-center"
          >
            <div className="w-12 h-12 rounded-full bg-error text-on-error flex items-center justify-center">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                gpp_bad
              </span>
            </div>
            <h1 className="font-headline text-headline-md text-midnight">
              403 — Platform AI Monitoring Restricted
            </h1>
            <p className="font-body text-body-md text-slate-gray max-w-lg">
              Sales Managers and Real Estate Agents cannot access platform-wide AI usage monitoring
              or provider telemetry.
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
                onClick={() => handleRoleModeChange('PLATFORM_ADMIN')}
                className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
              >
                Restore Platform Admin
              </button>
            </div>
          </motion.section>
        ) : (
          <motion.div
            key="ai-role-active"
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-gutter-lg"
          >
            {/* AGENCY ADMIN SCOPED BANNER */}
            {roleMode === 'AGENCY_ADMIN' && (
              <div className="bg-blue-tint border border-royal-blue rounded-lg px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm">
                  <span
                    className="material-symbols-outlined text-title-md text-on-blue-tint"
                    aria-hidden="true"
                  >
                    verified_user
                  </span>
                  <span className="font-body text-body-sm text-on-blue-tint">
                    Scoped View: Showing permitted AI usage for <strong>Skyline Properties</strong>{' '}
                    only. Cross-agency metrics and platform limits are hidden.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRoleModeChange('PLATFORM_ADMIN')}
                  className="font-body text-label-md text-on-blue-tint underline"
                >
                  Switch to Platform Admin
                </button>
              </div>
            )}

            {/* 3. PAGE HEADER */}
            <section className="flex flex-col xl:flex-row xl:items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <h1 className="font-headline text-headline-md text-midnight">
                    AI Usage Monitoring
                  </h1>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-cyan-tint text-on-cyan-tint font-mono text-label-sm">
                    DEMO WORKSPACE
                  </span>
                  <span className="font-mono text-label-sm text-slate-gray">
                    Updated {lastRefreshed}
                  </span>
                </div>
                <p className="font-body text-body-md text-slate-gray">
                  Monitor AI requests, provider performance, token consumption, and agency-level
                  usage.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                {/* Date Range Selector */}
                <label htmlFor="ai-date-range-select" className="sr-only">
                  Date Range
                </label>
                <select
                  id="ai-date-range-select"
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value as DateRangeOption)}
                  className="h-10 px-gutter-sm rounded bg-pure-white border border-border font-body text-label-md text-deep-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                >
                  <option value="today">Today</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="90d">Last 90 Days</option>
                  <option value="custom">Custom Range</option>
                </select>

                {/* Custom Date Inputs */}
                {dateRange === 'custom' && (
                  <div className="flex items-center gap-gutter-xs">
                    <input
                      type="date"
                      value={customStart}
                      onChange={(e) => setCustomStart(e.target.value)}
                      aria-label="Start date"
                      className="h-10 px-gutter-sm rounded bg-pure-white border border-border font-mono text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                    />
                    <span className="text-slate-gray font-body text-body-sm">to</span>
                    <input
                      type="date"
                      value={customEnd}
                      onChange={(e) => setCustomEnd(e.target.value)}
                      aria-label="End date"
                      className="h-10 px-gutter-sm rounded bg-pure-white border border-border font-mono text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                    />
                  </div>
                )}

                {/* Provider Filter */}
                <label htmlFor="header-provider-filter" className="sr-only">
                  Provider Filter
                </label>
                <select
                  id="header-provider-filter"
                  value={providerFilter}
                  onChange={(e) => {
                    setProviderFilter(e.target.value);
                    setAgencyPage(1);
                    setLogPage(1);
                  }}
                  className="h-10 px-gutter-sm rounded bg-pure-white border border-border font-body text-label-md text-deep-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                >
                  <option value="ALL">All Providers</option>
                  <option value="OpenAI">OpenAI</option>
                  <option value="Anthropic">Anthropic</option>
                  <option value="Google Gemini">Google Gemini</option>
                </select>

                {/* Export Usage Report Dropdown */}
                <div ref={exportWrapRef} className="relative">
                  <button
                    type="button"
                    aria-expanded={exportOpen}
                    aria-haspopup="true"
                    onClick={() => setExportOpen((v) => !v)}
                    className="h-10 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy inline-flex items-center gap-gutter-xs hover:bg-cloud-white transition-colors"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      download
                    </span>
                    <span>Export Usage Report</span>
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      expand_more
                    </span>
                  </button>
                  <AnimatedDropdown
                    open={exportOpen}
                    className="absolute right-0 mt-2 w-72 bg-pure-white border border-border rounded-lg shadow-lg p-gutter-md z-40 flex flex-col gap-gutter-sm"
                  >
                    <div className="flex flex-col gap-gutter-xs">
                      <label
                        htmlFor="ai-export-report-type"
                        className="font-body text-label-md text-deep-navy"
                      >
                        Report Type
                      </label>
                      <select
                        id="ai-export-report-type"
                        value={reportType}
                        onChange={(e) => setReportType(e.target.value)}
                        className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                      >
                        {REPORT_TYPES.map((rt) => (
                          <option key={rt} value={rt}>
                            {rt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <p className="font-body text-body-sm text-slate-gray">
                      Respects active filters. Excludes API keys and private conversation
                      payloads.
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

                {/* Refresh Data */}
                <button
                  type="button"
                  onClick={refreshMonitoring}
                  className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md inline-flex items-center gap-gutter-xs hover:bg-royal-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    refresh
                  </span>
                  <span>Refresh Data</span>
                </button>
              </div>
            </section>

            {/* STATE PREVIEW, ROLE PREVIEW & AGENCY FILTER STRIP */}
            <section
              aria-label="Monitoring Scope and State"
              className="bg-pure-white border border-border rounded-lg px-gutter-md py-gutter-sm shadow-sm flex flex-wrap items-center justify-between gap-gutter-sm"
            >
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <label
                  htmlFor="scope-agency-filter"
                  className="font-body text-label-md text-deep-navy"
                >
                  Agency Scope:
                </label>
                <select
                  id="scope-agency-filter"
                  value={agencyScope}
                  disabled={roleMode === 'AGENCY_ADMIN'}
                  onChange={(e) => {
                    setAgencyScope(e.target.value);
                    setAgencyPage(1);
                    setLogPage(1);
                  }}
                  className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none disabled:opacity-70"
                >
                  <option value="ALL">All Agencies</option>
                  {AGENCY_USAGE.map((a) => (
                    <option key={a.agency} value={a.agency}>
                      {a.agency}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <label htmlFor="ai-role-preview" className="font-body text-body-sm text-slate-gray">
                  Permission View:
                </label>
                <select
                  id="ai-role-preview"
                  value={roleMode}
                  onChange={(e) => handleRoleModeChange(e.target.value as RoleModeOption)}
                  className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-deep-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                >
                  <option value="PLATFORM_ADMIN">Role: Platform Admin</option>
                  <option value="AGENCY_ADMIN">Role: Agency Admin (Scoped)</option>
                  <option value="AGENT_BLOCKED">Role: Sales Manager / Agent (403)</option>
                </select>

                <label
                  htmlFor="ai-view-state-select"
                  className="font-body text-body-sm text-slate-gray"
                >
                  State:
                </label>
                <select
                  id="ai-view-state-select"
                  value={viewState}
                  onChange={(e) => setViewState(e.target.value as ViewStateOption)}
                  className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-deep-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                >
                  <option value="ready">Live Data</option>
                  <option value="loading">Loading</option>
                  <option value="empty">Empty State</option>
                  <option value="error">API Error</option>
                  <option value="provider-unavailable">Provider Unavailable</option>
                </select>
              </div>
            </section>

            <AnimatePresence mode="wait">
              {/* LOADING STATE */}
              {viewState === 'loading' && (
                <motion.section
                  key="ai-loading"
                  initial={prefersReduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md"
                  aria-live="polite"
                >
                  <SkeletonShimmer count={3} itemClassName="h-32 rounded-lg border border-border" />
                </motion.section>
              )}

              {/* EMPTY STATE */}
              {viewState === 'empty' && (
                <motion.section
                  key="ai-empty"
                  initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="bg-pure-white border border-border rounded-lg p-gutter-xl flex flex-col items-center justify-center gap-gutter-md text-center"
                >
                  <div className="w-12 h-12 rounded-full bg-cloud-white border border-border text-slate-gray flex items-center justify-center">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      smart_toy
                    </span>
                  </div>
                  <h2 className="font-headline text-title-lg text-midnight">No AI Usage Recorded</h2>
                  <p className="font-body text-body-md text-slate-gray max-w-md">
                    No AI requests match the selected date range, provider, or agency scope.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover transition-colors"
                  >
                    Reset Filters
                  </button>
                </motion.section>
              )}

              {/* API ERROR STATE */}
              {viewState === 'error' && (
                <motion.section
                  key="ai-error"
                  initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="bg-pure-white border border-error rounded-lg p-gutter-xl flex flex-col items-center justify-center gap-gutter-md text-center"
                >
                  <div className="w-12 h-12 rounded-full bg-error text-on-error flex items-center justify-center">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      cloud_off
                    </span>
                  </div>
                  <h2 className="font-headline text-title-lg text-midnight">
                    Unable to Retrieve AI Telemetry
                  </h2>
                  <p className="font-body text-body-md text-slate-gray max-w-md">
                    The AI usage instrumentation service failed to respond. Retry to reload provider
                    metrics and request logs.
                  </p>
                  <button
                    type="button"
                    onClick={refreshMonitoring}
                    className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover transition-colors"
                  >
                    Retry
                  </button>
                </motion.section>
              )}

              {/* READY / PROVIDER UNAVAILABLE CONTENT */}
              {(viewState === 'ready' || viewState === 'provider-unavailable') && (
                <motion.div
                  key={`ai-${viewState}`}
                  initial={prefersReduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="flex flex-col gap-gutter-lg"
                >
                  {/* 4. SIX AI USAGE SUMMARY KPI CARDS */}
                  <section aria-label="AI Usage Summary">
                    <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-gutter-md">
                      <StaggerItem>
                        <div className="omraya-card-hover h-full p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm flex flex-col gap-gutter-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-body text-label-md text-slate-gray">
                              Total AI Requests
                            </span>
                            <span
                              className="material-symbols-outlined text-title-md text-royal-blue"
                              aria-hidden="true"
                            >
                              smart_toy
                            </span>
                          </div>
                          <span className="font-headline text-headline-md text-midnight tabular-nums">
                            <AnimatedNumber value={kpis.total} />
                          </span>
                          <span className="font-body text-body-sm text-slate-gray">Selected period</span>
                        </div>
                      </StaggerItem>

                      <StaggerItem>
                        <div className="omraya-card-hover h-full p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm flex flex-col gap-gutter-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-body text-label-md text-slate-gray">
                              Successful Requests
                            </span>
                            <span
                              className="material-symbols-outlined text-title-md text-on-success-tint"
                              aria-hidden="true"
                            >
                              check_circle
                            </span>
                          </div>
                          <span className="font-headline text-headline-md text-on-success-tint tabular-nums">
                            <AnimatedNumber value={kpis.success} />
                          </span>
                          <span className="font-mono text-label-sm text-slate-gray">
                            {kpis.sRate}% completion
                          </span>
                        </div>
                      </StaggerItem>

                      <StaggerItem>
                        <div className="omraya-card-hover h-full p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm flex flex-col gap-gutter-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-body text-label-md text-slate-gray">
                              Failed Requests
                            </span>
                            <span
                              className="material-symbols-outlined text-title-md text-error"
                              aria-hidden="true"
                            >
                              error
                            </span>
                          </div>
                          <span className="font-headline text-headline-md text-error tabular-nums">
                            <AnimatedNumber value={kpis.failed} />
                          </span>
                          <span className="font-mono text-label-sm text-slate-gray">
                            {kpis.fRate}% error rate
                          </span>
                        </div>
                      </StaggerItem>

                      <StaggerItem>
                        <div className="omraya-card-hover h-full p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm flex flex-col gap-gutter-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-body text-label-md text-slate-gray">Total Tokens</span>
                            <span
                              className="material-symbols-outlined text-title-md text-deep-navy"
                              aria-hidden="true"
                            >
                              token
                            </span>
                          </div>
                          <span className="font-headline text-headline-md text-midnight tabular-nums">
                            <AnimatedNumber value={Number(kpis.totalM)} decimals={1} suffix="M" />
                          </span>
                          <span className="font-mono text-label-sm text-slate-gray">
                            {kpis.inM}M in / {kpis.outM}M out
                          </span>
                        </div>
                      </StaggerItem>

                      <StaggerItem>
                        <div className="omraya-card-hover h-full p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm flex flex-col gap-gutter-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-body text-label-md text-slate-gray">
                              Avg Response Time
                            </span>
                            <span
                              className="material-symbols-outlined text-title-md text-royal-blue"
                              aria-hidden="true"
                            >
                              speed
                            </span>
                          </div>
                          <span className="font-headline text-headline-md text-midnight tabular-nums">
                            1.24s
                          </span>
                          <span className="font-body text-body-sm text-slate-gray">
                            Completed requests
                          </span>
                        </div>
                      </StaggerItem>

                      <StaggerItem>
                        <div className="omraya-card-hover h-full p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm flex flex-col gap-gutter-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-body text-label-md text-slate-gray">
                              Active AI Providers
                            </span>
                            <span
                              className="material-symbols-outlined text-title-md text-on-cyan-tint"
                              aria-hidden="true"
                            >
                              dns
                            </span>
                          </div>
                          <span className="font-headline text-headline-md text-midnight tabular-nums">
                            {activeProviderCount} / {visibleProviders.length}
                          </span>
                          <span className="font-body text-body-sm text-slate-gray">
                            {viewState === 'provider-unavailable'
                              ? '1 provider unavailable'
                              : 'Passing health checks'}
                          </span>
                        </div>
                      </StaggerItem>
                    </StaggerContainer>
                  </section>

                {/* 5. AI REQUEST ANALYTICS */}
                <section
                  aria-label="AI Request Analytics"
                  className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm border-b border-border pb-gutter-md">
                    <div className="flex flex-col gap-gutter-xs">
                      <h2 className="font-headline text-title-lg text-midnight">
                        AI Request Analytics
                      </h2>
                      <p className="font-body text-body-sm text-slate-gray">
                        Request volume, outcome status, input/output token consumption, and provider
                        share.
                      </p>
                    </div>
                    <div
                      className="inline-flex rounded border border-border bg-cloud-white p-1 self-start"
                      role="group"
                      aria-label="Chart granularity"
                    >
                      {(['daily', 'weekly', 'monthly'] as GranularityOption[]).map((g) => {
                        const active = granularity === g;
                        const label = g === 'daily' ? 'Daily' : g === 'weekly' ? 'Weekly' : 'Monthly';
                        return (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setGranularity(g)}
                            className={`relative h-8 px-gutter-sm rounded font-body text-label-md transition-colors ${
                              active
                                ? 'text-deep-navy'
                                : 'text-slate-gray hover:text-midnight'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="ai-usage-granularity"
                                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                                className="absolute inset-0 rounded bg-pure-white shadow-sm"
                                aria-hidden="true"
                              />
                            )}
                            <span className="relative z-10">{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
                    {/* AI Request Trend */}
                    <div className="border border-border rounded-lg p-gutter-md bg-cloud-white/40 flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between">
                        <h3 className="font-headline text-title-md text-midnight">
                          AI Request Trend
                        </h3>
                        <span className="font-mono text-label-sm text-royal-blue">
                          {kpis.total.toLocaleString()} requests
                        </span>
                      </div>
                      <div className="w-full h-44">
                        <svg
                          viewBox={`0 0 ${chartData.w} ${chartData.h}`}
                          className="w-full h-full"
                          role="img"
                          aria-label="AI request trend"
                        >
                          <line
                            x1={chartData.padX}
                            y1={chartData.h - chartData.padY}
                            x2={chartData.w - chartData.padX}
                            y2={chartData.h - chartData.padY}
                            stroke="#E2E8F0"
                            strokeWidth={1}
                          />
                          {chartData.areaPath && (
                            <motion.path
                              key={`ai-area-${granularity}-${dateRange}`}
                              d={chartData.areaPath}
                              fill="#2563EB"
                              initial={prefersReduced ? false : { opacity: 0 }}
                              animate={{ opacity: 0.16 }}
                              transition={chartTransition}
                            />
                          )}
                          {chartData.linePath && (
                            <motion.path
                              key={`ai-line-${granularity}-${dateRange}`}
                              d={chartData.linePath}
                              fill="none"
                              stroke="#2563EB"
                              strokeWidth={2.5}
                              strokeLinecap="round"
                              initial={prefersReduced ? false : { pathLength: 0, opacity: 0.4 }}
                              animate={{ pathLength: 1, opacity: 1 }}
                              transition={chartTransition}
                            />
                          )}
                          {chartData.coords.map((c) => (
                            <g key={c.label}>
                              <circle
                                cx={c.x}
                                cy={c.y}
                                r={3.5}
                                fill="#FFFFFF"
                                stroke="#2563EB"
                                strokeWidth={2}
                              />
                              <text
                                x={c.x}
                                y={chartData.h - 4}
                                textAnchor="middle"
                                fill="#64748B"
                                fontSize={10}
                                fontFamily="Spline Sans Mono, monospace"
                              >
                                {c.label}
                              </text>
                            </g>
                          ))}
                        </svg>
                      </div>
                    </div>

                    {/* Token Consumption Trend */}
                    <div className="border border-border rounded-lg p-gutter-md bg-cloud-white/40 flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between">
                        <h3 className="font-headline text-title-md text-midnight">
                          Token Consumption Trend
                        </h3>
                        <div className="flex items-center gap-gutter-sm font-mono text-label-sm">
                          <span className="inline-flex items-center gap-1 text-deep-navy">
                            <span className="w-2.5 h-2.5 rounded-sm bg-royal-blue inline-block" />
                            Input
                          </span>
                          <span className="inline-flex items-center gap-1 text-deep-navy">
                            <span className="w-2.5 h-2.5 rounded-sm bg-electric-cyan inline-block" />
                            Output
                          </span>
                        </div>
                      </div>
                      <div className="w-full h-44">
                        <svg
                          viewBox={`0 0 ${chartData.w} ${chartData.h}`}
                          className="w-full h-full"
                          role="img"
                          aria-label="Token consumption trend"
                        >
                          <line
                            x1={chartData.padX}
                            y1={chartData.h - chartData.padY}
                            x2={chartData.w - chartData.padX}
                            y2={chartData.h - chartData.padY}
                            stroke="#E2E8F0"
                            strokeWidth={1}
                          />
                          {chartData.tokenBars.map((b, i) => (
                            <g key={`${granularity}-${b.label}`}>
                              <motion.rect
                                x={b.xBase - b.bw - 1}
                                width={b.bw}
                                rx={3}
                                fill="#2563EB"
                                initial={
                                  prefersReduced
                                    ? false
                                    : { height: 0, y: chartData.h - chartData.padY }
                                }
                                animate={{
                                  height: b.inH,
                                  y: chartData.h - chartData.padY - b.inH,
                                }}
                                transition={{ ...chartTransition, delay: i * 0.03 }}
                              />
                              <motion.rect
                                x={b.xBase + 1}
                                width={b.bw}
                                rx={3}
                                fill="#06B6D4"
                                initial={
                                  prefersReduced
                                    ? false
                                    : { height: 0, y: chartData.h - chartData.padY }
                                }
                                animate={{
                                  height: b.outH,
                                  y: chartData.h - chartData.padY - b.outH,
                                }}
                                transition={{ ...chartTransition, delay: i * 0.03 + 0.04 }}
                              />
                              <text
                                x={b.xBase}
                                y={chartData.h - 4}
                                textAnchor="middle"
                                fill="#64748B"
                                fontSize={10}
                                fontFamily="Spline Sans Mono, monospace"
                              >
                                {b.label}
                              </text>
                            </g>
                          ))}
                        </svg>
                      </div>
                    </div>

                    {/* Request Status Distribution */}
                    <div className="border border-border rounded-lg p-gutter-md bg-cloud-white/40 flex flex-col gap-gutter-sm">
                      <h3 className="font-headline text-title-md text-midnight">
                        Request Status Distribution
                      </h3>
                      <div className="flex flex-col gap-gutter-xs">
                        {[
                          { name: 'Successful', pct: 97.6, hex: '#059669' },
                          { name: 'Failed', pct: 1.5, hex: '#BA1A1A' },
                          { name: 'Timed Out', pct: 0.6, hex: '#F59E0B' },
                          { name: 'Cancelled', pct: 0.3, hex: '#64748B' },
                        ].map((s) => (
                          <div key={s.name} className="flex flex-col gap-1">
                            <div className="flex justify-between font-body text-body-sm">
                              <span className="text-midnight">{s.name}</span>
                              <span className="font-mono text-slate-gray tabular-nums">
                                {s.pct}%
                              </span>
                            </div>
                            <SvgProgressBar percent={Math.max(4, s.pct)} fillHex={s.hex} />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Provider Usage Distribution */}
                    <div className="border border-border rounded-lg p-gutter-md bg-cloud-white/40 flex flex-col gap-gutter-sm">
                      <h3 className="font-headline text-title-md text-midnight">
                        Provider Usage Distribution
                      </h3>
                      <div className="flex flex-col gap-gutter-sm">
                        {PROVIDERS.map((p) => {
                          const share = Math.round((p.total / 48920) * 100);
                          return (
                            <div key={p.id} className="flex flex-col gap-1">
                              <div className="flex justify-between font-body text-body-sm">
                                <span className="text-midnight">{p.name}</span>
                                <span className="font-mono text-slate-gray tabular-nums">
                                  {share}% · {(p.inputM + p.outputM).toFixed(1)}M tok
                                </span>
                              </div>
                              <SvgProgressBar percent={share} fillHex="#2563EB" />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </section>

                {/* 7. AI PROVIDER MANAGEMENT */}
                <section aria-label="Configured AI Providers" className="flex flex-col gap-gutter-md">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-xs">
                    <div>
                      <h2 className="font-headline text-title-lg text-midnight">
                        Configured AI Providers
                      </h2>
                      <p className="font-body text-body-sm text-slate-gray">
                        Health status and operational telemetry for active OMRAYA providers. API
                        keys and secret credentials are never exposed.
                      </p>
                    </div>
                    <span className="px-gutter-sm py-gutter-xs rounded-full bg-cloud-white border border-border font-mono text-label-sm text-slate-gray self-start">
                      {visibleProviders.length} CONFIGURED
                    </span>
                  </div>

                  <StaggerContainer inView className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
                    {visibleProviders.map((p) => {
                      const badgeCls =
                        p.status === 'Operational'
                          ? 'bg-success-tint text-on-success-tint'
                          : p.status === 'Degraded'
                            ? 'bg-warning-tint text-on-warning-tint'
                            : 'bg-error text-on-error';
                      return (
                        <StaggerItem key={p.id}>
                          <div className="omraya-card-hover h-full bg-pure-white border border-border rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-sm">
                            <div className="flex items-center justify-between gap-gutter-sm">
                              <div className="flex flex-col">
                                <h3 className="font-headline text-title-md text-midnight">
                                  {p.name}
                                </h3>
                                <span className="font-mono text-label-sm text-slate-gray">
                                  {p.model}
                                </span>
                              </div>
                              <span
                                className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm ${badgeCls}`}
                              >
                                {p.status}
                              </span>
                            </div>
                            <div className="grid grid-cols-2 gap-gutter-xs border-y border-border py-gutter-sm font-body text-body-sm">
                              <div>
                                <span className="text-slate-gray">Requests</span>
                                <div className="font-mono text-midnight tabular-nums">
                                  {p.total.toLocaleString()}
                                </div>
                              </div>
                              <div>
                                <span className="text-slate-gray">Avg Response</span>
                                <div className="font-mono text-midnight tabular-nums">{p.avgSec}</div>
                              </div>
                              <div>
                                <span className="text-slate-gray">Failed</span>
                                <div className="font-mono text-error tabular-nums">
                                  {p.failed.toLocaleString()}
                                </div>
                              </div>
                              <div>
                                <span className="text-slate-gray">Health Check</span>
                                <div className="font-mono text-slate-gray text-label-sm">
                                  {p.lastCheck.split(' ')[1]} UTC
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setDrawerTarget({ kind: 'provider', data: p })}
                              className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-label-md text-deep-navy hover:bg-pure-white transition-colors"
                            >
                              View Provider Details
                            </button>
                          </div>
                        </StaggerItem>
                      );
                    })}
                  </StaggerContainer>
                </section>

                {/* 6. AGENCY-LEVEL AI USAGE TABLE */}
                <section
                  aria-label="Agency-Level AI Usage"
                  className="bg-pure-white border border-border rounded-lg shadow-sm overflow-hidden flex flex-col"
                >
                  <div className="p-gutter-lg border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                    <div className="flex flex-col gap-gutter-xs">
                      <h2 className="font-headline text-title-lg text-midnight">
                        Agency-Level AI Usage
                      </h2>
                      <p className="font-body text-body-sm text-slate-gray">
                        Token counts reflect provider-reported consumption only.
                      </p>
                    </div>
                    <span className="font-mono text-label-sm text-slate-gray">
                      Showing {filteredAgencyRows.length}{' '}
                      {filteredAgencyRows.length === 1 ? 'agency' : 'agencies'}
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-cloud-white border-b border-border">
                        <tr>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Agency
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            AI Provider
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy text-right"
                          >
                            <button
                              type="button"
                              onClick={() => handleSortAgency('total')}
                              className="inline-flex items-center gap-1 hover:text-royal-blue"
                            >
                              Total Requests{' '}
                              <span
                                className="material-symbols-outlined text-body-md"
                                aria-hidden="true"
                              >
                                unfold_more
                              </span>
                            </button>
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy text-right"
                          >
                            Successful
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy text-right"
                          >
                            Failed
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy text-right"
                          >
                            <button
                              type="button"
                              onClick={() => handleSortAgency('inputTokens')}
                              className="inline-flex items-center gap-1 hover:text-royal-blue"
                            >
                              Input Tokens{' '}
                              <span
                                className="material-symbols-outlined text-body-md"
                                aria-hidden="true"
                              >
                                unfold_more
                              </span>
                            </button>
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy text-right"
                          >
                            Output Tokens
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy text-right"
                          >
                            Avg Response
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Last Activity
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy text-right"
                          >
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border font-body text-body-sm text-midnight">
                        {paginatedAgencies.length === 0 ? (
                          <tr>
                            <td
                              colSpan={10}
                              className="py-gutter-lg text-center text-slate-gray"
                            >
                              No agency usage records match the current filters.
                            </td>
                          </tr>
                        ) : (
                          paginatedAgencies.map((r) => (
                            <tr
                              key={r.agency}
                              className="hover:bg-cloud-white/60 transition-colors"
                            >
                              <td className="py-gutter-sm px-gutter-md font-label text-midnight">
                                {r.agency}
                              </td>
                              <td className="py-gutter-sm px-gutter-md font-mono text-label-sm text-deep-navy">
                                {r.provider}
                              </td>
                              <td className="py-gutter-sm px-gutter-md text-right font-mono tabular-nums">
                                {Math.round(r.total * scale).toLocaleString()}
                              </td>
                              <td className="py-gutter-sm px-gutter-md text-right font-mono text-on-success-tint tabular-nums">
                                {Math.round(r.success * scale).toLocaleString()}
                              </td>
                              <td className="py-gutter-sm px-gutter-md text-right font-mono text-error tabular-nums">
                                {Math.round(r.failed * scale).toLocaleString()}
                              </td>
                              <td className="py-gutter-sm px-gutter-md text-right font-mono tabular-nums">
                                {Math.round(r.inputTokens * scale).toLocaleString()}
                              </td>
                              <td className="py-gutter-sm px-gutter-md text-right font-mono tabular-nums">
                                {Math.round(r.outputTokens * scale).toLocaleString()}
                              </td>
                              <td className="py-gutter-sm px-gutter-md text-right font-mono tabular-nums">
                                {r.avgSec}
                              </td>
                              <td className="py-gutter-sm px-gutter-md font-mono text-label-sm text-slate-gray">
                                {r.lastActivity}
                              </td>
                              <td className="py-gutter-sm px-gutter-md text-right">
                                <button
                                  type="button"
                                  onClick={() => setDrawerTarget({ kind: 'agency', data: r })}
                                  className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white transition-colors"
                                >
                                  View Details
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="px-gutter-lg py-gutter-sm border-t border-border bg-cloud-white/50 flex items-center justify-between gap-gutter-sm">
                    <span className="font-body text-body-sm text-slate-gray">
                      Page {safeAgencyPage} of {agencyTotalPages}
                    </span>
                    <div className="flex items-center gap-gutter-xs">
                      <button
                        type="button"
                        disabled={safeAgencyPage <= 1}
                        onClick={() => setAgencyPage((p) => Math.max(1, p - 1))}
                        className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white disabled:opacity-50"
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        disabled={safeAgencyPage >= agencyTotalPages}
                        onClick={() =>
                          setAgencyPage((p) => Math.min(agencyTotalPages, p + 1))
                        }
                        className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white disabled:opacity-50"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </section>

                {/* 8. REQUEST LOGS TABLE */}
                <section
                  aria-label="AI Request Logs"
                  className="bg-pure-white border border-border rounded-lg shadow-sm overflow-hidden flex flex-col"
                >
                  <div className="p-gutter-lg border-b border-border flex flex-col gap-gutter-md">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                      <div className="flex flex-col gap-gutter-xs">
                        <h2 className="font-headline text-title-lg text-midnight">Request Logs</h2>
                        <p className="font-body text-body-sm text-slate-gray">
                          Operational metadata only. Customer prompts, conversations, and personal
                          information are excluded.
                        </p>
                      </div>
                      <span className="font-mono text-label-sm text-slate-gray">
                        Showing {filteredLogs.length} logs
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
                      <select
                        value={logModelFilter}
                        onChange={(e) => {
                          setLogModelFilter(e.target.value);
                          setLogPage(1);
                        }}
                        aria-label="Filter by model"
                        className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                      >
                        <option value="ALL">All Models</option>
                        <option value="gpt-4o-mini">gpt-4o-mini</option>
                        <option value="claude-3-5-sonnet">claude-3-5-sonnet</option>
                        <option value="gemini-2.0-flash">gemini-2.0-flash</option>
                      </select>

                      <select
                        value={logTypeFilter}
                        onChange={(e) => {
                          setLogTypeFilter(e.target.value);
                          setLogPage(1);
                        }}
                        aria-label="Filter by request type"
                        className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                      >
                        <option value="ALL">All Request Types</option>
                        <option value="Chatbot">Chatbot</option>
                        <option value="Qualification">Qualification</option>
                        <option value="Summary">Summary</option>
                      </select>

                      <select
                        value={logStatusFilter}
                        onChange={(e) => {
                          setLogStatusFilter(e.target.value);
                          setLogPage(1);
                        }}
                        aria-label="Filter by request status"
                        className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                      >
                        <option value="ALL">All Statuses</option>
                        <option value="Success">Success</option>
                        <option value="Failed">Failed</option>
                        <option value="Timeout">Timeout</option>
                      </select>

                      <button
                        type="button"
                        onClick={resetLogFilters}
                        className="h-9 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white transition-colors"
                      >
                        Clear Log Filters
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-cloud-white border-b border-border">
                        <tr>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Request ID
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Agency
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Provider
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Model
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Type
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy text-right"
                          >
                            In / Out Tokens
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy text-right"
                          >
                            Response Time
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Status
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Timestamp
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy text-right"
                          >
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border font-body text-body-sm text-midnight">
                        {paginatedLogs.length === 0 ? (
                          <tr>
                            <td
                              colSpan={10}
                              className="py-gutter-lg text-center text-slate-gray"
                            >
                              No request logs match the active filters.
                            </td>
                          </tr>
                        ) : (
                          paginatedLogs.map((l) => {
                            const sCls =
                              l.status === 'Success'
                                ? 'bg-success-tint text-on-success-tint'
                                : l.status === 'Timeout'
                                  ? 'bg-warning-tint text-on-warning-tint'
                                  : 'bg-error text-on-error';
                            return (
                              <tr
                                key={l.id}
                                className="hover:bg-cloud-white/60 transition-colors"
                              >
                                <td className="py-gutter-sm px-gutter-md font-mono text-label-sm text-royal-blue">
                                  {l.id}
                                </td>
                                <td className="py-gutter-sm px-gutter-md text-midnight">
                                  {l.agency}
                                </td>
                                <td className="py-gutter-sm px-gutter-md text-deep-navy">
                                  {l.provider}
                                </td>
                                <td className="py-gutter-sm px-gutter-md font-mono text-label-sm text-slate-gray">
                                  {l.model}
                                </td>
                                <td className="py-gutter-sm px-gutter-md">{l.type}</td>
                                <td className="py-gutter-sm px-gutter-md text-right font-mono tabular-nums">
                                  {l.inTok} / {l.outTok}
                                </td>
                                <td className="py-gutter-sm px-gutter-md text-right font-mono tabular-nums">
                                  {l.time}
                                </td>
                                <td className="py-gutter-sm px-gutter-md">
                                  <span
                                    className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm ${sCls}`}
                                  >
                                    {l.status}
                                  </span>
                                </td>
                                <td className="py-gutter-sm px-gutter-md font-mono text-label-sm text-slate-gray">
                                  {l.ts}
                                </td>
                                <td className="py-gutter-sm px-gutter-md text-right">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDrawerTarget({ kind: 'metadata', data: l })
                                    }
                                    className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white transition-colors"
                                  >
                                    View Metadata
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="px-gutter-lg py-gutter-sm border-t border-border bg-cloud-white/50 flex items-center justify-between gap-gutter-sm">
                    <span className="font-body text-body-sm text-slate-gray">
                      Page {safeLogPage} of {logTotalPages}
                    </span>
                    <div className="flex items-center gap-gutter-xs">
                      <button
                        type="button"
                        disabled={safeLogPage <= 1}
                        onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                        className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white disabled:opacity-50"
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        disabled={safeLogPage >= logTotalPages}
                        onClick={() => setLogPage((p) => Math.min(logTotalPages, p + 1))}
                        className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white disabled:opacity-50"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </section>

                {/* 9 & 10. FAILURE MONITORING & USAGE LIMITS */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter-lg">
                  {/* Failure Monitoring Panel */}
                  <section
                    aria-label="Failure Monitoring"
                    className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
                  >
                    <div className="flex flex-col gap-gutter-xs border-b border-border pb-gutter-md">
                      <h2 className="font-headline text-title-lg text-midnight">
                        Failure Monitoring
                      </h2>
                      <p className="font-body text-body-sm text-slate-gray">
                        Safe error diagnostics and retry status. Internal stack traces and payloads
                        are redacted.
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
                      <div className="p-gutter-sm rounded border border-border bg-cloud-white/40 flex flex-col">
                        <span className="font-body text-label-sm text-slate-gray">
                          Failed Count
                        </span>
                        <span className="font-headline text-title-lg text-error tabular-nums">
                          {kpis.failed.toLocaleString()}
                        </span>
                      </div>
                      <div className="p-gutter-sm rounded border border-border bg-cloud-white/40 flex flex-col">
                        <span className="font-body text-label-sm text-slate-gray">
                          Failure Rate
                        </span>
                        <span className="font-headline text-title-lg text-midnight tabular-nums">
                          {kpis.fRatePrecise}%
                        </span>
                      </div>
                      <div className="p-gutter-sm rounded border border-border bg-cloud-white/40 flex flex-col">
                        <span className="font-body text-label-sm text-slate-gray">Timeouts</span>
                        <span className="font-headline text-title-lg text-on-warning-tint tabular-nums">
                          {kpis.timeouts.toLocaleString()}
                        </span>
                      </div>
                      <div className="p-gutter-sm rounded border border-border bg-cloud-white/40 flex flex-col">
                        <span className="font-body text-label-sm text-slate-gray">
                          Provider Errors
                        </span>
                        <span className="font-headline text-title-lg text-midnight tabular-nums">
                          {kpis.providerErrors.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-gutter-xs">
                      <h3 className="font-headline text-title-md text-midnight">
                        Recent Failure Events
                      </h3>
                      <div className="flex flex-col divide-y divide-border border border-border rounded-lg">
                        {FAILURES.map((f) => (
                          <div key={f.reqId} className="p-gutter-sm flex flex-col gap-1">
                            <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                              <div className="flex items-center gap-gutter-xs">
                                <span className="font-mono text-label-sm text-royal-blue">
                                  {f.reqId}
                                </span>
                                <span className="font-body text-label-md text-midnight">
                                  {f.provider}
                                </span>
                                <span className="px-gutter-xs py-0.5 rounded bg-warning-tint text-on-warning-tint font-mono text-label-sm">
                                  {f.category}
                                </span>
                              </div>
                              <span className="font-mono text-label-sm text-slate-gray">
                                {f.ts}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
                              <span className="font-body text-body-sm text-slate-gray">
                                {f.msg}
                              </span>
                              <button
                                type="button"
                                onClick={() => openMetadataByReqId(f.reqId)}
                                className="font-body text-label-sm text-royal-blue hover:underline"
                              >
                                {f.retry} · Diagnostics
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>

                  {/* Usage Limits & Alerts (Hidden in Scoped Agency Admin View) */}
                  {roleMode !== 'AGENCY_ADMIN' && (
                    <section
                      aria-label="Usage Limits and Alerts"
                      className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm border-b border-border pb-gutter-md">
                        <div className="flex flex-col gap-gutter-xs">
                          <h2 className="font-headline text-title-lg text-midnight">
                            Usage Limits &amp; Alerts
                          </h2>
                          <p className="font-body text-body-sm text-slate-gray">
                            Configure platform and agency-level request/token thresholds.
                          </p>
                        </div>
                        <span className="px-gutter-sm py-0.5 rounded-full bg-warning-tint text-on-warning-tint font-mono text-label-sm self-start">
                          82% OF MONTHLY CAP
                        </span>
                      </div>

                      <form
                        onSubmit={handleSaveLimits}
                        className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm"
                      >
                        <div className="flex flex-col gap-gutter-xs">
                          <label
                            htmlFor="lim-platform"
                            className="font-body text-label-sm text-deep-navy"
                          >
                            Platform Monthly Request Limit
                          </label>
                          <input
                            id="lim-platform"
                            type="number"
                            value={platformLimit}
                            onChange={(e) => setPlatformLimit(e.target.value)}
                            className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-mono text-body-sm text-midnight focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                          />
                        </div>
                        <div className="flex flex-col gap-gutter-xs">
                          <label
                            htmlFor="lim-agency"
                            className="font-body text-label-sm text-deep-navy"
                          >
                            Default Agency Limit (Req/mo)
                          </label>
                          <input
                            id="lim-agency"
                            type="number"
                            value={agencyLimit}
                            onChange={(e) => setAgencyLimit(e.target.value)}
                            className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-mono text-body-sm text-midnight focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                          />
                        </div>
                        <div className="flex flex-col gap-gutter-xs">
                          <label
                            htmlFor="lim-token"
                            className="font-body text-label-sm text-deep-navy"
                          >
                            Token Threshold (M/mo)
                          </label>
                          <input
                            id="lim-token"
                            type="number"
                            value={tokenThreshold}
                            onChange={(e) => setTokenThreshold(e.target.value)}
                            className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-mono text-body-sm text-midnight focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                          />
                        </div>
                        <div className="flex flex-col gap-gutter-xs">
                          <label
                            htmlFor="lim-alert"
                            className="font-body text-label-sm text-deep-navy"
                          >
                            Alert Threshold (%)
                          </label>
                          <input
                            id="lim-alert"
                            type="number"
                            min={10}
                            max={100}
                            value={alertThreshold}
                            onChange={(e) => setAlertThreshold(e.target.value)}
                            className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-mono text-body-sm text-midnight focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                          />
                        </div>
                        <div className="sm:col-span-2 flex justify-end pt-gutter-xs">
                          <button
                            type="submit"
                            className="h-9 px-gutter-md rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover transition-colors"
                          >
                            Save Thresholds
                          </button>
                        </div>
                      </form>

                      <div className="flex flex-col gap-gutter-xs">
                        <h3 className="font-headline text-title-md text-midnight">
                          Configured Alert Rules
                        </h3>
                        <div className="flex flex-col gap-gutter-xs font-body text-body-sm">
                          <div className="flex items-center justify-between p-gutter-sm rounded border border-border bg-warning-tint/60">
                            <span className="text-midnight">
                              Usage threshold reached (≥{alertThreshold}% of platform cap)
                            </span>
                            <span className="px-gutter-sm py-0.5 rounded-full bg-warning-tint text-on-warning-tint font-mono text-label-sm">
                              TRIGGERED
                            </span>
                          </div>
                          <div className="flex items-center justify-between p-gutter-sm rounded border border-border bg-cloud-white/50">
                            <span className="text-midnight">
                              Repeated provider failures (&gt;5% in 15m)
                            </span>
                            <span className="px-gutter-sm py-0.5 rounded-full bg-success-tint text-on-success-tint font-mono text-label-sm">
                              ACTIVE · OK
                            </span>
                          </div>
                          <div className="flex items-center justify-between p-gutter-sm rounded border border-border bg-cloud-white/50">
                            <span className="text-midnight">
                              Unusual request volume &amp; high token spike
                            </span>
                            <span className="px-gutter-sm py-0.5 rounded-full bg-success-tint text-on-success-tint font-mono text-label-sm">
                              ACTIVE · OK
                            </span>
                          </div>
                          <div className="flex items-center justify-between p-gutter-sm rounded border border-border bg-cloud-white/50">
                            <span className="text-midnight">
                              Provider unavailable health check
                            </span>
                            <span className="px-gutter-sm py-0.5 rounded-full bg-success-tint text-on-success-tint font-mono text-label-sm">
                              ACTIVE · OK
                            </span>
                          </div>
                        </div>
                      </div>
                    </section>
                  )}
                </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
        </AnimatePresence>
      </div>

      {/* USAGE DETAILS / METADATA DRAWER */}
      <AnimatedDrawer
        open={Boolean(drawerTarget)}
        onClose={() => setDrawerTarget(null)}
        widthClass="max-w-lg"
        panelClassName="bg-pure-white h-full overflow-hidden shadow-xl border-border flex flex-col justify-between"
        ariaLabel="Usage Details"
      >
        {drawerTarget && (
          <>
            <div className="p-gutter-lg border-b border-border flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col">
                <span className="font-mono text-label-sm text-slate-gray">
                  {drawerTarget.kind === 'agency'
                    ? 'AGENCY AI USAGE DETAILS'
                    : drawerTarget.kind === 'provider'
                      ? 'PROVIDER PERFORMANCE DETAILS'
                      : 'OPERATIONAL METADATA'}
                </span>
                <h2 className="font-headline text-title-lg text-midnight">
                  {drawerTarget.kind === 'agency'
                    ? drawerTarget.data.agency
                    : drawerTarget.kind === 'provider'
                      ? `${drawerTarget.data.name} (${drawerTarget.data.model})`
                      : drawerTarget.data.id}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerTarget(null)}
                aria-label="Close details drawer"
                className="w-9 h-9 rounded border border-border text-slate-gray hover:text-midnight hover:bg-cloud-white inline-flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md">
              {drawerTarget.kind === 'agency' && (
                <>
                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <div className="p-gutter-sm rounded border border-border">
                      <span className="font-body text-label-sm text-slate-gray">
                        Total Requests
                      </span>
                      <div className="font-headline text-title-lg text-midnight tabular-nums">
                        {drawerTarget.data.total.toLocaleString()}
                      </div>
                    </div>
                    <div className="p-gutter-sm rounded border border-border">
                      <span className="font-body text-label-sm text-slate-gray">Provider</span>
                      <div className="font-headline text-title-lg text-royal-blue">
                        {drawerTarget.data.provider}
                      </div>
                    </div>
                    <div className="p-gutter-sm rounded border border-border">
                      <span className="font-body text-label-sm text-slate-gray">Input Tokens</span>
                      <div className="font-headline text-title-md text-midnight tabular-nums">
                        {drawerTarget.data.inputTokens.toLocaleString()}
                      </div>
                    </div>
                    <div className="p-gutter-sm rounded border border-border">
                      <span className="font-body text-label-sm text-slate-gray">
                        Output Tokens
                      </span>
                      <div className="font-headline text-title-md text-midnight tabular-nums">
                        {drawerTarget.data.outputTokens.toLocaleString()}
                      </div>
                    </div>
                    <div className="p-gutter-sm rounded border border-border">
                      <span className="font-body text-label-sm text-slate-gray">Successful</span>
                      <div className="font-headline text-title-md text-on-success-tint tabular-nums">
                        {drawerTarget.data.success.toLocaleString()}
                      </div>
                    </div>
                    <div className="p-gutter-sm rounded border border-border">
                      <span className="font-body text-label-sm text-slate-gray">Failed</span>
                      <div className="font-headline text-title-md text-error tabular-nums">
                        {drawerTarget.data.failed.toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <div className="p-gutter-md rounded-lg border border-border bg-cloud-white flex flex-col gap-gutter-xs">
                    <h3 className="font-headline text-title-md text-midnight">
                      Response Time &amp; Failure History
                    </h3>
                    <p className="font-body text-body-sm text-slate-gray">
                      Average latency: <strong>{drawerTarget.data.avgSec}</strong>. Last activity:{' '}
                      <strong>{drawerTarget.data.lastActivity} UTC</strong>.
                    </p>
                    <p className="font-body text-body-sm text-slate-gray">
                      Private conversation transcripts and customer PII are isolated from Platform
                      Admin telemetry.
                    </p>
                  </div>
                </>
              )}

              {drawerTarget.kind === 'provider' && (
                <>
                  <div className="grid grid-cols-2 gap-gutter-sm">
                    <div className="p-gutter-sm rounded border border-border">
                      <span className="font-body text-label-sm text-slate-gray">Status</span>
                      <div className="font-headline text-title-md text-midnight">
                        {drawerTarget.data.status}
                      </div>
                    </div>
                    <div className="p-gutter-sm rounded border border-border">
                      <span className="font-body text-label-sm text-slate-gray">
                        Total Requests
                      </span>
                      <div className="font-headline text-title-md text-midnight tabular-nums">
                        {drawerTarget.data.total.toLocaleString()}
                      </div>
                    </div>
                    <div className="p-gutter-sm rounded border border-border">
                      <span className="font-body text-label-sm text-slate-gray">Avg Response</span>
                      <div className="font-headline text-title-md text-midnight tabular-nums">
                        {drawerTarget.data.avgSec}
                      </div>
                    </div>
                    <div className="p-gutter-sm rounded border border-border">
                      <span className="font-body text-label-sm text-slate-gray">
                        Failed Requests
                      </span>
                      <div className="font-headline text-title-md text-error tabular-nums">
                        {drawerTarget.data.failed.toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <div className="p-gutter-md rounded-lg border border-border bg-cloud-white flex flex-col gap-gutter-xs">
                    <h3 className="font-headline text-title-md text-midnight">
                      Token Consumption (Reported)
                    </h3>
                    <p className="font-body text-body-sm text-slate-gray">
                      Input: <strong>{drawerTarget.data.inputM}M</strong> tokens · Output:{' '}
                      <strong>{drawerTarget.data.outputM}M</strong> tokens
                    </p>
                    <p className="font-body text-body-sm text-slate-gray">
                      Last health check: {drawerTarget.data.lastCheck}. API keys and secret
                      credentials are stored in vault and never exposed.
                    </p>
                  </div>
                </>
              )}

              {drawerTarget.kind === 'metadata' && (
                <>
                  <div className="p-gutter-md rounded-lg border border-border bg-cloud-white flex items-start gap-gutter-sm">
                    <span
                      className="material-symbols-outlined text-title-md text-deep-navy shrink-0"
                      aria-hidden="true"
                    >
                      shield_lock
                    </span>
                    <p className="font-body text-body-sm text-slate-gray">
                      Operational metadata only. Prompt text, customer conversation history, and API
                      credentials are excluded.
                    </p>
                  </div>
                  <div className="flex flex-col divide-y divide-border border border-border rounded-lg font-body text-body-sm">
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Agency</span>
                      <span className="text-midnight">{drawerTarget.data.agency}</span>
                    </div>
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Provider / Model</span>
                      <span className="font-mono text-midnight">
                        {drawerTarget.data.provider} · {drawerTarget.data.model}
                      </span>
                    </div>
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Request Type</span>
                      <span className="text-midnight">{drawerTarget.data.type}</span>
                    </div>
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Tokens (In / Out)</span>
                      <span className="font-mono text-midnight">
                        {drawerTarget.data.inTok} / {drawerTarget.data.outTok}
                      </span>
                    </div>
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Response Time</span>
                      <span className="font-mono text-midnight">{drawerTarget.data.time}</span>
                    </div>
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Status</span>
                      <span className="font-mono text-midnight">{drawerTarget.data.status}</span>
                    </div>
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Timestamp</span>
                      <span className="font-mono text-slate-gray">
                        {drawerTarget.data.ts} UTC
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="p-gutter-lg border-t border-border bg-cloud-white flex items-center justify-end">
              <button
                type="button"
                onClick={() => setDrawerTarget(null)}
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
