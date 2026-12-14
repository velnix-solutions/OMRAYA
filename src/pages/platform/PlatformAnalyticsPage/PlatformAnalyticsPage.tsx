import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PlatformAdminShell } from '../../../components/Shell/PlatformAdminShell';
import { useApp } from '../../../context/AppContext';
import { AnimatedDrawer } from '../../../components/motion/AnimatedDrawer';
import { AnimatedDropdown } from '../../../components/motion/AnimatedDropdown';
import { AnimatedNumber } from '../../../components/motion/AnimatedNumber';
import { FadeIn } from '../../../components/motion/FadeIn';
import { SkeletonShimmer } from '../../../components/motion/SkeletonShimmer';
import { StaggerContainer, StaggerItem } from '../../../components/motion/StaggerContainer';
import { chartTransition } from '../../../animations/transitions';

interface AgencyTelemetry {
  id: string;
  name: string;
  status: 'Active' | 'Trial' | 'Suspended';
  users: number;
  activeUsers: number;
  leads: number;
  qualified: number;
  assigned: number;
  followups: number;
  aiReq: number;
  sources: {
    web: number;
    bot: number;
    wa: number;
  };
}

interface ChartPoint {
  label: string;
  value: number;
}

type DateRangeOption = 'today' | '7d' | '30d' | '90d' | 'custom';
type ViewStateOption = 'ready' | 'loading' | 'empty' | 'error';
type GranularityOption = 'daily' | 'weekly' | 'monthly';
type SortKeyOption = 'name' | 'users' | 'leads' | 'qualified';

const AGENCIES_TELEMETRY: AgencyTelemetry[] = [
  {
    id: 'A1',
    name: 'Skyline Properties',
    status: 'Active',
    users: 86,
    activeUsers: 74,
    leads: 1640,
    qualified: 742,
    assigned: 1510,
    followups: 890,
    aiReq: 12450,
    sources: { web: 510, bot: 780, wa: 350 },
  },
  {
    id: 'A2',
    name: 'Oasis Realty Group',
    status: 'Active',
    users: 72,
    activeUsers: 61,
    leads: 1380,
    qualified: 590,
    assigned: 1290,
    followups: 740,
    aiReq: 10200,
    sources: { web: 420, bot: 640, wa: 320 },
  },
  {
    id: 'A3',
    name: 'Marina Crest Homes',
    status: 'Active',
    users: 64,
    activeUsers: 55,
    leads: 1120,
    qualified: 495,
    assigned: 1045,
    followups: 620,
    aiReq: 8940,
    sources: { web: 360, bot: 520, wa: 240 },
  },
  {
    id: 'A4',
    name: 'Desert Rose Estates',
    status: 'Trial',
    users: 38,
    activeUsers: 31,
    leads: 620,
    qualified: 245,
    assigned: 580,
    followups: 340,
    aiReq: 4680,
    sources: { web: 210, bot: 290, wa: 120 },
  },
  {
    id: 'A5',
    name: 'Al Noor Brokerage',
    status: 'Active',
    users: 94,
    activeUsers: 79,
    leads: 1490,
    qualified: 638,
    assigned: 1395,
    followups: 810,
    aiReq: 9410,
    sources: { web: 490, bot: 680, wa: 320 },
  },
  {
    id: 'A6',
    name: 'Pearl Harbor Realty',
    status: 'Suspended',
    users: 58,
    activeUsers: 38,
    leads: 590,
    qualified: 205,
    assigned: 510,
    followups: 331,
    aiReq: 3240,
    sources: { web: 220, bot: 250, wa: 120 },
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
  'Platform Overview Report',
  'Agency Performance Report',
  'Lead Analytics Report',
  'AI Usage Report',
  'User Activity Report',
] as const;

const SvgLineChart: React.FC<{
  points: ChartPoint[];
  strokeColor: string;
  fillColor: string;
  ariaLabel: string;
}> = ({ points, strokeColor, fillColor, ariaLabel }) => {
  const prefersReduced = useReducedMotion();
  const w = 420;
  const h = 140;
  const padX = 24;
  const padY = 18;
  const maxVal = Math.max(...points.map((p) => p.value), 1);
  const stepX = (w - padX * 2) / Math.max(points.length - 1, 1);

  const coords = points.map((p, i) => ({
    x: padX + i * stepX,
    y: h - padY - (p.value / maxVal) * (h - padY * 2),
    label: p.label,
    value: p.value,
  }));

  const linePath = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    coords.length > 0
      ? `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${h - padY} L${coords[0].x.toFixed(1)},${h - padY} Z`
      : '';

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" role="img" aria-label={ariaLabel}>
      <line x1={padX} y1={h - padY} x2={w - padX} y2={h - padY} stroke="#E2E8F0" strokeWidth={1} />
      <line
        x1={padX}
        y1={padY}
        x2={w - padX}
        y2={padY}
        stroke="#E2E8F0"
        strokeDasharray="3 3"
        strokeWidth={1}
      />
      {areaPath && (
        <motion.path
          key={areaPath}
          d={areaPath}
          fill={fillColor}
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 0.18 }}
          transition={chartTransition}
        />
      )}
      {linePath && (
        <motion.path
          key={linePath}
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={prefersReduced ? false : { pathLength: 0, opacity: 0.4 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={chartTransition}
        />
      )}
      {coords.map((c) => (
        <g key={c.label}>
          <circle
            cx={c.x}
            cy={c.y}
            r={3.5}
            fill="#FFFFFF"
            stroke={strokeColor}
            strokeWidth={2}
          />
          <text
            x={c.x}
            y={h - 4}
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
  );
};

const SvgBarChart: React.FC<{
  points: ChartPoint[];
  barColor: string;
  ariaLabel: string;
}> = ({ points, barColor, ariaLabel }) => {
  const prefersReduced = useReducedMotion();
  const w = 420;
  const h = 130;
  const padX = 20;
  const padY = 18;
  const maxVal = Math.max(...points.map((p) => p.value), 1);
  const slot = (w - padX * 2) / Math.max(points.length, 1);
  const barW = Math.min(28, slot * 0.58);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" role="img" aria-label={ariaLabel}>
      <line x1={padX} y1={h - padY} x2={w - padX} y2={h - padY} stroke="#E2E8F0" strokeWidth={1} />
      {points.map((p, i) => {
        const barH = Math.max(4, (p.value / maxVal) * (h - padY * 2));
        const x = padX + i * slot + (slot - barW) / 2;
        const y = h - padY - barH;
        return (
          <g key={p.label}>
            <motion.rect
              x={x}
              width={barW}
              rx={4}
              fill={barColor}
              initial={prefersReduced ? false : { height: 0, y: h - padY }}
              animate={{ height: barH, y }}
              transition={{ ...chartTransition, delay: i * 0.03 }}
            />
            <text
              x={x + barW / 2}
              y={h - 4}
              textAnchor="middle"
              fill="#64748B"
              fontSize={10}
              fontFamily="Spline Sans Mono, monospace"
            >
              {p.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

const SvgProgressBar: React.FC<{
  percent: number;
  fillHex: string;
  trackBgClass?: string;
}> = ({ percent, fillHex, trackBgClass = 'bg-cloud-white' }) => {
  const prefersReduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className={`h-2 rounded-full ${trackBgClass} overflow-hidden border border-border`}>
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

export const PlatformAnalyticsPage: React.FC = () => {
  const { navigate, showToast, downloadCsv } = useApp();
  const prefersReduced = useReducedMotion();

  const [search, setSearch] = useState('');
  const [dateRange, setDateRange] = useState<DateRangeOption>('30d');
  const [customStart, setCustomStart] = useState('2026-11-13');
  const [customEnd, setCustomEnd] = useState('2026-12-13');
  const [compareEnabled, setCompareEnabled] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);
  const [reportType, setReportType] = useState<string>(REPORT_TYPES[0]);
  const [viewState, setViewState] = useState<ViewStateOption>('ready');
  const [lastRefreshed, setLastRefreshed] = useState('10:30 UTC');
  const [granularity, setGranularity] = useState<GranularityOption>('weekly');

  // 7 Global Filters
  const [agencyFilter, setAgencyFilter] = useState('ALL');
  const [agencyStatusFilter, setAgencyStatusFilter] = useState('ALL');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [leadStatusFilter, setLeadStatusFilter] = useState('ALL');
  const [leadSourceFilter, setLeadSourceFilter] = useState('ALL');
  const [aiProviderFilter, setAiProviderFilter] = useState('ALL');
  const [reqStatusFilter, setReqStatusFilter] = useState('ALL');

  // Table Sorting & Pagination
  const [sortKey, setSortKey] = useState<SortKeyOption>('leads');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  // Slide-over Drawer
  const [drawerAgency, setDrawerAgency] = useState<AgencyTelemetry | null>(null);

  const exportWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (exportWrapRef.current && !exportWrapRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExportOpen(false);
        setDrawerAgency(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const activeFilterCount = useMemo(() => {
    return [
      agencyFilter,
      agencyStatusFilter,
      userRoleFilter,
      leadStatusFilter,
      leadSourceFilter,
      aiProviderFilter,
      reqStatusFilter,
    ].filter((v) => v !== 'ALL').length;
  }, [
    agencyFilter,
    agencyStatusFilter,
    userRoleFilter,
    leadStatusFilter,
    leadSourceFilter,
    aiProviderFilter,
    reqStatusFilter,
  ]);

  const filterScale = useMemo(() => {
    let scale = RANGE_SCALE[dateRange] ?? 1;
    if (leadStatusFilter !== 'ALL') scale *= 0.28;
    if (leadSourceFilter !== 'ALL') scale *= 0.36;
    if (aiProviderFilter !== 'ALL') scale *= 0.42;
    if (reqStatusFilter === 'Failed') scale *= 0.04;
    if (userRoleFilter !== 'ALL') scale *= 0.45;
    return scale;
  }, [
    dateRange,
    leadStatusFilter,
    leadSourceFilter,
    aiProviderFilter,
    reqStatusFilter,
    userRoleFilter,
  ]);

  const filteredAgencies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return AGENCIES_TELEMETRY.filter((a) => {
      if (agencyFilter !== 'ALL' && a.id !== agencyFilter) return false;
      if (agencyStatusFilter !== 'ALL' && a.status !== agencyStatusFilter) return false;
      if (q && !a.name.toLowerCase().includes(q) && !a.status.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [agencyFilter, agencyStatusFilter, search]);

  const sortedAgencies = useMemo(() => {
    const copy = [...filteredAgencies];
    copy.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'string' && typeof bv === 'string') {
        return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortDir === 'asc' ? Number(av) - Number(bv) : Number(bv) - Number(av);
    });
    return copy;
  }, [filteredAgencies, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedAgencies.length / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedAgencies = sortedAgencies.slice((safePage - 1) * pageSize, safePage * pageSize);

  // KPI computations
  const kpiMetrics = useMemo(() => {
    const isFullFleet = filteredAgencies.length === AGENCIES_TELEMETRY.length;
    const totalAgencies = isFullFleet ? 48 : filteredAgencies.length;
    const activeAgencies = isFullFleet
      ? 41
      : filteredAgencies.filter((a) => a.status === 'Active').length;
    const totalUsers = filteredAgencies.reduce((s, a) => s + a.users, 0);
    const totalLeads = Math.round(
      filteredAgencies.reduce((s, a) => s + a.leads, 0) * filterScale,
    );
    const qualifiedLeads = Math.round(
      filteredAgencies.reduce((s, a) => s + a.qualified, 0) * filterScale,
    );
    const aiRequests = Math.round(
      filteredAgencies.reduce((s, a) => s + a.aiReq, 0) * filterScale,
    );
    const qualRate = totalLeads > 0 ? ((qualifiedLeads / totalLeads) * 100).toFixed(1) : '0.0';
    return {
      totalAgencies,
      activeAgencies,
      totalUsers,
      totalLeads,
      qualifiedLeads,
      aiRequests,
      qualRate,
    };
  }, [filteredAgencies, filterScale]);

  // Trend chart series
  const chartSeries = useMemo(() => {
    const labels =
      granularity === 'daily'
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : granularity === 'weekly'
          ? ['W1', 'W2', 'W3', 'W4', 'W5', 'W6']
          : ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const mult = granularity === 'daily' ? 0.25 : granularity === 'weekly' ? 1 : 3.2;

    const agencyPts: ChartPoint[] = labels.map((label, i) => ({
      label,
      value: Math.round((2 + (i % 3) + i * 0.4) * Math.max(filterScale, 0.4)),
    }));
    const userPts: ChartPoint[] = labels.map((label, i) => ({
      label,
      value: Math.round((12 + i * 4.5) * mult * Math.max(filterScale, 0.4)),
    }));
    const leadPts: ChartPoint[] = labels.map((label, i) => ({
      label,
      value: Math.round((820 + i * 165) * mult * filterScale),
    }));
    const activePts: ChartPoint[] = labels.map((label, i) => ({
      label,
      value: Math.round(31 + i * 2),
    }));
    const aiTrendPts: ChartPoint[] = labels.map((label, i) => ({
      label,
      value: Math.round((6200 + i * 950) * filterScale),
    }));
    const userActivityPts: ChartPoint[] = labels.map((label, i) => ({
      label,
      value: Math.round((260 + i * 14) * Math.max(filterScale, 0.5)),
    }));
    const followupPts: ChartPoint[] = labels.map((label, i) => ({
      label,
      value: Math.round((310 + i * 38) * filterScale),
    }));

    return {
      agencyPts,
      userPts,
      leadPts,
      activePts,
      aiTrendPts,
      userActivityPts,
      followupPts,
    };
  }, [granularity, filterScale]);

  // Lead status & breakdown
  const leadAnalytics = useMemo(() => {
    const total = Math.max(1, kpiMetrics.totalLeads);
    const statuses = [
      { name: 'New', pct: 18, hex: '#2563EB' },
      { name: 'Contacted', pct: 14, hex: '#102A43' },
      { name: 'In Qualification', pct: 11, hex: '#06B6D4' },
      { name: 'Qualified', pct: 19, hex: '#059669' },
      { name: 'Assigned', pct: 13, hex: '#2563EB' },
      { name: 'Follow-up Scheduled', pct: 10, hex: '#102A43' },
      { name: 'Converted', pct: 8, hex: '#059669' },
      { name: 'Unqualified', pct: 4, hex: '#64748B' },
      { name: 'Lost', pct: 3, hex: '#BA1A1A' },
    ].map((s) => ({
      ...s,
      count: Math.round((total * s.pct) / 100),
      barWidthPct: Math.min(100, s.pct * 3.5),
    }));

    const priorities = [
      {
        label: 'High',
        pct: '34%',
        count: Math.round(total * 0.34),
        badgeClass: 'bg-warning-tint text-on-warning-tint',
      },
      {
        label: 'Medium',
        pct: '46%',
        count: Math.round(total * 0.46),
        badgeClass: 'bg-blue-tint text-on-blue-tint',
      },
      {
        label: 'Low',
        pct: '20%',
        count: Math.round(total * 0.2),
        badgeClass: 'bg-cloud-white text-slate-gray',
      },
    ];

    const sources = [
      { label: 'AI Chatbot', count: Math.round(total * 0.46), pct: '46%' },
      { label: 'Website Form', count: Math.round(total * 0.32), pct: '32%' },
      { label: 'WhatsApp', count: Math.round(total * 0.22), pct: '22%' },
    ];

    return { statuses, priorities, sources };
  }, [kpiMetrics.totalLeads]);

  // AI usage, user activity, follow-up analytics
  const operationalMetrics = useMemo(() => {
    const totalAi = kpiMetrics.aiRequests;
    const failedAi = Math.round(totalAi * 0.015);
    const successAi = Math.max(0, totalAi - failedAi);
    const tokensM = ((totalAi * 376) / 1_000_000).toFixed(1);

    const providers = [
      {
        name: 'OpenAI',
        pct: 54,
        tokens: ((totalAi * 0.54 * 380) / 1_000_000).toFixed(1),
      },
      {
        name: 'Anthropic',
        pct: 31,
        tokens: ((totalAi * 0.31 * 390) / 1_000_000).toFixed(1),
      },
      {
        name: 'Google Gemini',
        pct: 15,
        tokens: ((totalAi * 0.15 * 340) / 1_000_000).toFixed(1),
      },
    ];

    const regUsers = filteredAgencies.reduce((s, a) => s + a.users, 0);
    const actUsers = filteredAgencies.reduce((s, a) => s + a.activeUsers, 0);
    const newUsers = regUsers > 0 ? Math.max(1, Math.round(regUsers * 0.07)) : 0;

    const roleDist = [
      { role: 'Agents', count: Math.round(regUsers * 0.68) },
      { role: 'Sales Managers', count: Math.round(regUsers * 0.18) },
      { role: 'Agency Admins', count: Math.round(regUsers * 0.14) },
    ];

    const fuBase = filteredAgencies.reduce((s, a) => s + a.followups, 0) * filterScale;
    const followups = {
      scheduled: Math.round(fuBase * 0.33),
      completed: Math.round(fuBase * 0.59),
      overdue: Math.round(fuBase * 0.05),
      cancelled: Math.round(fuBase * 0.03),
    };

    return {
      totalAi,
      successAi,
      failedAi,
      tokensM,
      providers,
      regUsers,
      actUsers,
      newUsers,
      roleDist,
      followups,
    };
  }, [filteredAgencies, filterScale, kpiMetrics.aiRequests]);

  const handleSort = (key: SortKeyOption) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const resetFilters = () => {
    setAgencyFilter('ALL');
    setAgencyStatusFilter('ALL');
    setUserRoleFilter('ALL');
    setLeadStatusFilter('ALL');
    setLeadSourceFilter('ALL');
    setAiProviderFilter('ALL');
    setReqStatusFilter('ALL');
    setSearch('');
    setDateRange('30d');
    setViewState('ready');
    setCurrentPage(1);
    showToast('Filters reset to platform defaults.', 'info');
  };

  const refreshAnalytics = () => {
    setViewState('loading');
    window.setTimeout(() => {
      setViewState('ready');
      const now = new Date();
      const hh = String(now.getUTCHours()).padStart(2, '0');
      const mm = String(now.getUTCMinutes()).padStart(2, '0');
      setLastRefreshed(`${hh}:${mm} UTC`);
      showToast('Platform analytics refreshed.', 'success');
    }, 350);
  };

  const handleExport = (format: 'CSV' | 'PDF') => {
    setExportOpen(false);
    if (format === 'CSV') {
      const headers = [
        'Agency',
        'Status',
        'Total Users',
        'Active Users',
        'Total Leads',
        'Qualified Leads',
        'Assigned Leads',
        'Follow-ups',
        'AI Requests',
      ];
      const rows = sortedAgencies.map((a) => [
        a.name,
        a.status,
        a.users,
        a.activeUsers,
        Math.round(a.leads * filterScale),
        Math.round(a.qualified * filterScale),
        Math.round(a.assigned * filterScale),
        Math.round(a.followups * filterScale),
        Math.round(a.aiReq * filterScale),
      ]);
      const slug = reportType.toLowerCase().replace(/\s+/g, '-');
      downloadCsv(`omraya-${slug}.csv`, headers, rows);
    }
    showToast(`Exported ${reportType} (${format}) for current filters.`, 'success');
  };

  return (
    <PlatformAdminShell
      breadcrumb="Platform Analytics"
      searchValue={search}
      onSearchChange={(val) => {
        setSearch(val);
        setCurrentPage(1);
      }}
      searchPlaceholder="Search agencies in performance table..."
    >
      <div className="max-w-[1440px] mx-auto pb-16 flex flex-col gap-gutter-lg">
        {/* 3. PAGE HEADER */}
        <section className="flex flex-col xl:flex-row xl:items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <h1 className="font-headline text-headline-md text-midnight">Platform Analytics</h1>
              <span className="px-gutter-sm py-gutter-xs rounded-full bg-cyan-tint text-on-cyan-tint font-mono text-label-sm">
                DEMO WORKSPACE
              </span>
              <span className="font-mono text-label-sm text-slate-gray">
                Updated {lastRefreshed}
              </span>
            </div>
            <p className="font-body text-body-md text-slate-gray">
              Monitor platform growth, agency activity, user adoption, and lead processing
              performance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            {/* Date Range Selector */}
            <div className="flex items-center gap-gutter-xs">
              <label htmlFor="date-range-select" className="sr-only">
                Date Range
              </label>
              <select
                id="date-range-select"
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
            </div>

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

            {/* Compare Period Toggle */}
            <button
              type="button"
              aria-pressed={compareEnabled}
              onClick={() => setCompareEnabled((v) => !v)}
              className={`h-10 px-gutter-md rounded border font-body text-label-md inline-flex items-center gap-gutter-xs transition-colors ${
                compareEnabled
                  ? 'bg-blue-tint border-royal-blue text-on-blue-tint'
                  : 'bg-pure-white border-border text-deep-navy hover:bg-cloud-white'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                compare_arrows
              </span>
              <span>Compare Period</span>
            </button>

            {/* Export Report Dropdown */}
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
                <span>Export Report</span>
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
                    htmlFor="export-report-type"
                    className="font-body text-label-md text-deep-navy"
                  >
                    Report Type
                  </label>
                  <select
                    id="export-report-type"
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
              onClick={refreshAnalytics}
              className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md inline-flex items-center gap-gutter-xs hover:bg-royal-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                refresh
              </span>
              <span>Refresh Data</span>
            </button>
          </div>
        </section>

        {/* GLOBAL ANALYTICS FILTERS */}
        <section
          aria-label="Global Analytics Filters"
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
              <h2 className="font-headline text-title-md text-midnight">Global Filters</h2>
              <span className="px-gutter-sm py-gutter-xs rounded-full bg-cloud-white border border-border font-mono text-label-sm text-slate-gray">
                {activeFilterCount} active
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <label htmlFor="view-state-select" className="font-body text-body-sm text-slate-gray">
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
                <option value="empty">Empty / Insufficient Data</option>
                <option value="error">API Error</option>
              </select>
              <button
                type="button"
                onClick={resetFilters}
                className="h-9 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white transition-colors"
              >
                Reset Filters
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-gutter-sm">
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
                {AGENCIES_TELEMETRY.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="f-agency-status" className="font-body text-label-sm text-slate-gray">
                Agency Status
              </label>
              <select
                id="f-agency-status"
                value={agencyStatusFilter}
                onChange={(e) => {
                  setAgencyStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Trial">Trial</option>
                <option value="Suspended">Suspended</option>
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="f-user-role" className="font-body text-label-sm text-slate-gray">
                User Role
              </label>
              <select
                id="f-user-role"
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
              >
                <option value="ALL">All Roles</option>
                <option value="Agency Admin">Agency Admin</option>
                <option value="Manager">Manager</option>
                <option value="Agent">Agent</option>
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="f-lead-status" className="font-body text-label-sm text-slate-gray">
                Lead Status
              </label>
              <select
                id="f-lead-status"
                value={leadStatusFilter}
                onChange={(e) => setLeadStatusFilter(e.target.value)}
                className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
              >
                <option value="ALL">All Lead Statuses</option>
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="In Qualification">In Qualification</option>
                <option value="Qualified">Qualified</option>
                <option value="Assigned">Assigned</option>
                <option value="Follow-up Scheduled">Follow-up Scheduled</option>
                <option value="Converted">Converted</option>
                <option value="Unqualified">Unqualified</option>
                <option value="Lost">Lost</option>
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="f-lead-source" className="font-body text-label-sm text-slate-gray">
                Lead Source
              </label>
              <select
                id="f-lead-source"
                value={leadSourceFilter}
                onChange={(e) => setLeadSourceFilter(e.target.value)}
                className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
              >
                <option value="ALL">All Sources</option>
                <option value="Website Form">Website Form</option>
                <option value="AI Chatbot">AI Chatbot</option>
                <option value="WhatsApp">WhatsApp</option>
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="f-ai-provider" className="font-body text-label-sm text-slate-gray">
                AI Provider
              </label>
              <select
                id="f-ai-provider"
                value={aiProviderFilter}
                onChange={(e) => setAiProviderFilter(e.target.value)}
                className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
              >
                <option value="ALL">All Providers</option>
                <option value="OpenAI">OpenAI</option>
                <option value="Anthropic">Anthropic</option>
                <option value="Google Gemini">Google Gemini</option>
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="f-req-status" className="font-body text-label-sm text-slate-gray">
                AI Request Status
              </label>
              <select
                id="f-req-status"
                value={reqStatusFilter}
                onChange={(e) => setReqStatusFilter(e.target.value)}
                className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
              >
                <option value="ALL">All Requests</option>
                <option value="Success">Success</option>
                <option value="Failed">Failed</option>
              </select>
            </div>
          </div>
        </section>

        <AnimatePresence mode="wait">
          {/* LOADING STATE */}
          {viewState === 'loading' && (
            <motion.section
              key="analytics-loading"
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md"
              aria-live="polite"
            >
              <SkeletonShimmer count={3} itemClassName="h-36 rounded-lg border border-border" />
            </motion.section>
          )}

          {/* EMPTY / INSUFFICIENT DATA STATE */}
          {viewState === 'empty' && (
            <motion.section
              key="analytics-empty"
              initial={prefersReduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-pure-white border border-border rounded-lg p-gutter-xl flex flex-col items-center justify-center gap-gutter-md text-center"
            >
              <div className="w-12 h-12 rounded-full bg-cloud-white border border-border text-slate-gray flex items-center justify-center">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  query_stats
                </span>
              </div>
              <h2 className="font-headline text-title-lg text-midnight">
                Insufficient Data for Selected Filters
              </h2>
              <p className="font-body text-body-md text-slate-gray max-w-md">
                No recorded platform events match the current filter combination and date range.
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
              key="analytics-error"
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
                Unable to Load Platform Telemetry
              </h2>
              <p className="font-body text-body-md text-slate-gray max-w-md">
                The analytics aggregation service timed out while querying cross-agency metrics.
                Please retry.
              </p>
              <button
                type="button"
                onClick={refreshAnalytics}
                className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover transition-colors"
              >
                Retry Query
              </button>
            </motion.section>
          )}

          {/* READY CONTENT */}
          {viewState === 'ready' && (
            <motion.div
              key="analytics-ready"
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-gutter-lg"
            >
              {/* 4. SIX PLATFORM KPI CARDS */}
              <section aria-label="Platform KPIs">
                <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-gutter-md">
                  <StaggerItem>
                    <div className="omraya-card-hover h-full p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-body text-label-md text-slate-gray">Total Agencies</span>
                        <span
                          className="material-symbols-outlined text-title-md text-royal-blue"
                          aria-hidden="true"
                        >
                          apartment
                        </span>
                      </div>
                      <span className="font-headline text-headline-md text-midnight tabular-nums">
                        <AnimatedNumber value={kpiMetrics.totalAgencies} />
                      </span>
                      {compareEnabled && (
                        <div className="flex items-center gap-gutter-xs">
                          <span className="px-gutter-xs py-0.5 rounded bg-success-tint text-on-success-tint font-mono text-label-sm">
                            +4 vs prev
                          </span>
                          <span className="font-body text-body-sm text-slate-gray">44 prior</span>
                        </div>
                      )}
                    </div>
                  </StaggerItem>

                  <StaggerItem>
                    <div className="omraya-card-hover h-full p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-body text-label-md text-slate-gray">Active Agencies</span>
                        <span
                          className="material-symbols-outlined text-title-md text-on-success-tint"
                          aria-hidden="true"
                        >
                          verified
                        </span>
                      </div>
                      <span className="font-headline text-headline-md text-midnight tabular-nums">
                        <AnimatedNumber value={kpiMetrics.activeAgencies} />
                      </span>
                      {compareEnabled && (
                        <div className="flex items-center gap-gutter-xs">
                          <span className="px-gutter-xs py-0.5 rounded bg-success-tint text-on-success-tint font-mono text-label-sm">
                            +3 vs prev
                          </span>
                          <span className="font-body text-body-sm text-slate-gray">38 prior</span>
                        </div>
                      )}
                    </div>
                  </StaggerItem>

                  <StaggerItem>
                    <div className="omraya-card-hover h-full p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-body text-label-md text-slate-gray">Total Users</span>
                        <span
                          className="material-symbols-outlined text-title-md text-royal-blue"
                          aria-hidden="true"
                        >
                          group
                        </span>
                      </div>
                      <span className="font-headline text-headline-md text-midnight tabular-nums">
                        <AnimatedNumber value={kpiMetrics.totalUsers} />
                      </span>
                      {compareEnabled && (
                        <div className="flex items-center gap-gutter-xs">
                          <span className="px-gutter-xs py-0.5 rounded bg-success-tint text-on-success-tint font-mono text-label-sm">
                            +29 vs prev
                          </span>
                          <span className="font-body text-body-sm text-slate-gray">383 prior</span>
                        </div>
                      )}
                    </div>
                  </StaggerItem>

                  <StaggerItem>
                    <div className="omraya-card-hover h-full p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-body text-label-md text-slate-gray">Total Leads</span>
                        <span
                          className="material-symbols-outlined text-title-md text-deep-navy"
                          aria-hidden="true"
                        >
                          contacts
                        </span>
                      </div>
                      <span className="font-headline text-headline-md text-midnight tabular-nums">
                        <AnimatedNumber value={kpiMetrics.totalLeads} />
                      </span>
                      {compareEnabled && (
                        <div className="flex items-center gap-gutter-xs">
                          <span className="px-gutter-xs py-0.5 rounded bg-success-tint text-on-success-tint font-mono text-label-sm">
                            +14.2%
                          </span>
                          <span className="font-body text-body-sm text-slate-gray">5,990 prior</span>
                        </div>
                      )}
                    </div>
                  </StaggerItem>

                  <StaggerItem>
                    <div className="omraya-card-hover h-full p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-body text-label-md text-slate-gray">Qualified Leads</span>
                        <span
                          className="material-symbols-outlined text-title-md text-on-cyan-tint"
                          aria-hidden="true"
                        >
                          task_alt
                        </span>
                      </div>
                      <span className="font-headline text-headline-md text-midnight tabular-nums">
                        <AnimatedNumber value={kpiMetrics.qualifiedLeads} />
                      </span>
                      {compareEnabled && (
                        <div className="flex items-center gap-gutter-xs">
                          <span className="px-gutter-xs py-0.5 rounded bg-blue-tint text-on-blue-tint font-mono text-label-sm">
                            {kpiMetrics.qualRate}% rate
                          </span>
                          <span className="font-body text-body-sm text-slate-gray">2,480 prior</span>
                        </div>
                      )}
                    </div>
                  </StaggerItem>

                  <StaggerItem>
                    <div className="omraya-card-hover h-full p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-body text-label-md text-slate-gray">AI Requests</span>
                        <span
                          className="material-symbols-outlined text-title-md text-royal-blue"
                          aria-hidden="true"
                        >
                          smart_toy
                        </span>
                      </div>
                      <span className="font-headline text-headline-md text-midnight tabular-nums">
                        <AnimatedNumber value={kpiMetrics.aiRequests} />
                      </span>
                      {compareEnabled && (
                        <div className="flex items-center gap-gutter-xs">
                          <span className="px-gutter-xs py-0.5 rounded bg-success-tint text-on-success-tint font-mono text-label-sm">
                            +18.4%
                          </span>
                          <span className="font-body text-body-sm text-slate-gray">41,310 prior</span>
                        </div>
                      )}
                    </div>
                  </StaggerItem>
                </StaggerContainer>
              </section>

            {/* 5. PLATFORM GROWTH ANALYTICS */}
            <section
              aria-label="Platform Growth Analytics"
              className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm border-b border-border pb-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <h2 className="font-headline text-title-lg text-midnight">
                    Platform Growth Analytics
                  </h2>
                  <p className="font-body text-body-sm text-slate-gray">
                    Registration, user adoption, lead intake, and active workspace trends across the
                    selected interval.
                  </p>
                </div>
                <div
                  className="inline-flex rounded border border-border bg-cloud-white p-1 self-start"
                  role="group"
                  aria-label="Trend granularity"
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
                            layoutId="platform-analytics-granularity"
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
                <div className="border border-border rounded-lg p-gutter-md bg-cloud-white/40 flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between">
                    <h3 className="font-headline text-title-md text-midnight">
                      Agency Registration Trend
                    </h3>
                    <span className="font-mono text-label-md text-royal-blue tabular-nums">
                      +12 agencies
                    </span>
                  </div>
                  <div className="w-full h-44">
                    <SvgLineChart
                      points={chartSeries.agencyPts}
                      strokeColor="#2563EB"
                      fillColor="#2563EB"
                      ariaLabel="Agency Registration Trend"
                    />
                  </div>
                </div>

                <div className="border border-border rounded-lg p-gutter-md bg-cloud-white/40 flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between">
                    <h3 className="font-headline text-title-md text-midnight">User Growth Trend</h3>
                    <span className="font-mono text-label-md text-royal-blue tabular-nums">
                      +84 users
                    </span>
                  </div>
                  <div className="w-full h-44">
                    <SvgLineChart
                      points={chartSeries.userPts}
                      strokeColor="#06B6D4"
                      fillColor="#06B6D4"
                      ariaLabel="User Growth Trend"
                    />
                  </div>
                </div>

                <div className="border border-border rounded-lg p-gutter-md bg-cloud-white/40 flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between">
                    <h3 className="font-headline text-title-md text-midnight">Lead Growth Trend</h3>
                    <span className="font-mono text-label-md text-deep-navy tabular-nums">
                      {kpiMetrics.totalLeads.toLocaleString()} leads
                    </span>
                  </div>
                  <div className="w-full h-44">
                    <SvgLineChart
                      points={chartSeries.leadPts}
                      strokeColor="#102A43"
                      fillColor="#102A43"
                      ariaLabel="Lead Growth Trend"
                    />
                  </div>
                </div>

                <div className="border border-border rounded-lg p-gutter-md bg-cloud-white/40 flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between">
                    <h3 className="font-headline text-title-md text-midnight">
                      Active Workspace Trend
                    </h3>
                    <span className="font-mono text-label-md text-on-success-tint tabular-nums">
                      {kpiMetrics.activeAgencies} active
                    </span>
                  </div>
                  <div className="w-full h-44">
                    <SvgLineChart
                      points={chartSeries.activePts}
                      strokeColor="#059669"
                      fillColor="#059669"
                      ariaLabel="Active Workspace Trend"
                    />
                  </div>
                  <p className="font-body text-body-sm text-slate-gray">
                    Active workspace = agency with ≥1 user login, lead update, or AI request in the
                    period.
                  </p>
                </div>
              </div>
            </section>

            {/* 6. AGENCY PERFORMANCE OVERVIEW TABLE */}
            <section
              aria-label="Agency Performance Overview"
              className="bg-pure-white border border-border rounded-lg shadow-sm overflow-hidden flex flex-col"
            >
              <div className="p-gutter-lg border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <h2 className="font-headline text-title-lg text-midnight">
                    Agency Performance Overview
                  </h2>
                  <p className="font-body text-body-sm text-slate-gray">
                    Aggregate agency productivity metrics. Customer conversations and private lead
                    records remain isolated.
                  </p>
                </div>
                <div className="flex items-center gap-gutter-sm">
                  <span className="font-mono text-label-sm text-slate-gray">
                    Showing {sortedAgencies.length}{' '}
                    {sortedAgencies.length === 1 ? 'agency' : 'agencies'}
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-cloud-white border-b border-border">
                    <tr>
                      <th scope="col" className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy">
                        <button
                          type="button"
                          onClick={() => handleSort('name')}
                          className="inline-flex items-center gap-1 hover:text-royal-blue"
                        >
                          Agency{' '}
                          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                            unfold_more
                          </span>
                        </button>
                      </th>
                      <th
                        scope="col"
                        className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy text-right"
                      >
                        <button
                          type="button"
                          onClick={() => handleSort('users')}
                          className="inline-flex items-center gap-1 hover:text-royal-blue"
                        >
                          Total Users{' '}
                          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                            unfold_more
                          </span>
                        </button>
                      </th>
                      <th
                        scope="col"
                        className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy text-right"
                      >
                        <button
                          type="button"
                          onClick={() => handleSort('leads')}
                          className="inline-flex items-center gap-1 hover:text-royal-blue"
                        >
                          Total Leads{' '}
                          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                            unfold_more
                          </span>
                        </button>
                      </th>
                      <th
                        scope="col"
                        className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy text-right"
                      >
                        <button
                          type="button"
                          onClick={() => handleSort('qualified')}
                          className="inline-flex items-center gap-1 hover:text-royal-blue"
                        >
                          Qualified Leads{' '}
                          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                            unfold_more
                          </span>
                        </button>
                      </th>
                      <th
                        scope="col"
                        className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy text-right"
                      >
                        Assigned Leads
                      </th>
                      <th
                        scope="col"
                        className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy text-right"
                      >
                        Follow-ups
                      </th>
                      <th
                        scope="col"
                        className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                      >
                        Agency Status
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
                          colSpan={8}
                          className="py-gutter-lg px-gutter-md text-center text-slate-gray"
                        >
                          No agencies match the current search or status filter.
                        </td>
                      </tr>
                    ) : (
                      paginatedAgencies.map((a) => {
                        const badgeClass =
                          a.status === 'Active'
                            ? 'bg-success-tint text-on-success-tint'
                            : a.status === 'Trial'
                              ? 'bg-blue-tint text-on-blue-tint'
                              : 'bg-warning-tint text-on-warning-tint';
                        return (
                          <tr key={a.id} className="hover:bg-cloud-white/60 transition-colors">
                            <td className="py-gutter-sm px-gutter-md font-label text-midnight">
                              {a.name}
                            </td>
                            <td className="py-gutter-sm px-gutter-md text-right font-mono tabular-nums">
                              {a.users}
                            </td>
                            <td className="py-gutter-sm px-gutter-md text-right font-mono tabular-nums">
                              {Math.round(a.leads * filterScale).toLocaleString()}
                            </td>
                            <td className="py-gutter-sm px-gutter-md text-right font-mono tabular-nums">
                              {Math.round(a.qualified * filterScale).toLocaleString()}
                            </td>
                            <td className="py-gutter-sm px-gutter-md text-right font-mono tabular-nums">
                              {Math.round(a.assigned * filterScale).toLocaleString()}
                            </td>
                            <td className="py-gutter-sm px-gutter-md text-right font-mono tabular-nums">
                              {Math.round(a.followups * filterScale).toLocaleString()}
                            </td>
                            <td className="py-gutter-sm px-gutter-md">
                              <span
                                className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm ${badgeClass}`}
                              >
                                {a.status}
                              </span>
                            </td>
                            <td className="py-gutter-sm px-gutter-md text-right">
                              <button
                                type="button"
                                onClick={() => setDrawerAgency(a)}
                                className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white transition-colors"
                              >
                                View Details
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

            {/* 7. LEAD ANALYTICS */}
            <section
              aria-label="Lead Analytics"
              className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
            >
              <div className="flex flex-col gap-gutter-xs border-b border-border pb-gutter-md">
                <h2 className="font-headline text-title-lg text-midnight">Lead Analytics</h2>
                <p className="font-body text-body-sm text-slate-gray">
                  Platform-wide lead lifecycle distribution, priority mix, acquisition channels, and
                  intake volume.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
                {/* Lead Status Distribution (9 statuses) */}
                <div className="flex flex-col gap-gutter-sm">
                  <h3 className="font-headline text-title-md text-midnight">
                    Lead Status Distribution
                  </h3>
                  <div className="flex flex-col gap-gutter-xs">
                    {leadAnalytics.statuses.map((s) => (
                      <div key={s.name} className="flex flex-col gap-1">
                        <div className="flex justify-between font-body text-body-sm">
                          <span className="text-midnight">{s.name}</span>
                          <span className="font-mono text-slate-gray tabular-nums">
                            {s.count.toLocaleString()} ({s.pct}%)
                          </span>
                        </div>
                        <SvgProgressBar percent={s.barWidthPct} fillHex={s.hex} />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Priority + Source + Creation Trend */}
                <div className="flex flex-col gap-gutter-md">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    <div className="border border-border rounded-lg p-gutter-md bg-cloud-white/40 flex flex-col gap-gutter-sm">
                      <h3 className="font-headline text-title-md text-midnight">Lead Priority</h3>
                      <div className="flex flex-col gap-gutter-xs">
                        {leadAnalytics.priorities.map((p) => (
                          <div key={p.label} className="flex items-center justify-between py-1">
                            <span
                              className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm ${p.badgeClass}`}
                            >
                              {p.label}
                            </span>
                            <span className="font-mono text-body-sm text-midnight tabular-nums">
                              {p.count.toLocaleString()} ({p.pct})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="border border-border rounded-lg p-gutter-md bg-cloud-white/40 flex flex-col gap-gutter-sm">
                      <h3 className="font-headline text-title-md text-midnight">Lead Source</h3>
                      <div className="flex flex-col gap-gutter-xs">
                        {leadAnalytics.sources.map((s) => (
                          <div key={s.label} className="flex items-center justify-between py-1">
                            <span className="font-body text-body-sm text-midnight">{s.label}</span>
                            <span className="font-mono text-body-sm text-deep-navy tabular-nums">
                              {s.count.toLocaleString()} ({s.pct})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="border border-border rounded-lg p-gutter-md bg-cloud-white/40 flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between">
                      <h3 className="font-headline text-title-md text-midnight">
                        Lead Creation Trend
                      </h3>
                      <span className="font-mono text-label-sm text-slate-gray">Daily intake</span>
                    </div>
                    <div className="w-full h-36">
                      <SvgBarChart
                        points={chartSeries.leadPts}
                        barColor="#2563EB"
                        ariaLabel="Lead Creation Trend"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 8. AI USAGE ANALYTICS */}
            <section
              id="sec-ai-usage"
              aria-label="AI Usage Analytics"
              className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm border-b border-border pb-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <h2 className="font-headline text-title-lg text-midnight">AI Usage Analytics</h2>
                  <p className="font-body text-body-sm text-slate-gray">
                    Provider-reported request volume, status outcomes, and token consumption.
                    Prompts and credentials are never logged here.
                  </p>
                </div>
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-cyan-tint text-on-cyan-tint font-mono text-label-sm self-start">
                  TELEMETRY ONLY
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
                <div className="p-gutter-md rounded-lg border border-border bg-cloud-white/40 flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">Total AI Requests</span>
                  <span className="font-headline text-title-lg text-midnight tabular-nums">
                    {operationalMetrics.totalAi.toLocaleString()}
                  </span>
                </div>
                <div className="p-gutter-md rounded-lg border border-border bg-cloud-white/40 flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">
                    Successful Requests
                  </span>
                  <span className="font-headline text-title-lg text-on-success-tint tabular-nums">
                    {operationalMetrics.successAi.toLocaleString()} (98.5%)
                  </span>
                </div>
                <div className="p-gutter-md rounded-lg border border-border bg-cloud-white/40 flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">Failed Requests</span>
                  <span className="font-headline text-title-lg text-error tabular-nums">
                    {operationalMetrics.failedAi.toLocaleString()} (1.5%)
                  </span>
                </div>
                <div className="p-gutter-md rounded-lg border border-border bg-cloud-white/40 flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">
                    Token Usage (Reported)
                  </span>
                  <span className="font-headline text-title-lg text-royal-blue tabular-nums">
                    {operationalMetrics.tokensM}M
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md">
                <div className="border border-border rounded-lg p-gutter-md bg-cloud-white/40 flex flex-col gap-gutter-sm">
                  <h3 className="font-headline text-title-md text-midnight">AI Request Trend</h3>
                  <div className="w-full h-40">
                    <SvgBarChart
                      points={chartSeries.aiTrendPts}
                      barColor="#06B6D4"
                      ariaLabel="AI Request Trend"
                    />
                  </div>
                </div>

                <div className="border border-border rounded-lg p-gutter-md bg-cloud-white/40 flex flex-col gap-gutter-sm">
                  <h3 className="font-headline text-title-md text-midnight">
                    Provider Usage Breakdown
                  </h3>
                  <div className="flex flex-col gap-gutter-sm">
                    {operationalMetrics.providers.map((p) => (
                      <div key={p.name} className="flex flex-col gap-1">
                        <div className="flex justify-between font-body text-body-sm">
                          <span className="text-midnight">{p.name}</span>
                          <span className="font-mono text-slate-gray tabular-nums">
                            {p.pct}% · {p.tokens}M tok
                          </span>
                        </div>
                        <SvgProgressBar
                          percent={p.pct}
                          fillHex="#2563EB"
                          trackBgClass="bg-pure-white"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border border-border rounded-lg p-gutter-md bg-cloud-white/40 flex flex-col gap-gutter-sm">
                  <h3 className="font-headline text-title-md text-midnight">
                    Usage by Agency (Top 5)
                  </h3>
                  <div className="flex flex-col gap-gutter-xs">
                    {filteredAgencies.slice(0, 5).map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between py-1 border-b border-border last:border-b-0"
                      >
                        <span className="font-body text-body-sm text-midnight truncate">
                          {a.name}
                        </span>
                        <span className="font-mono text-body-sm text-deep-navy tabular-nums">
                          {Math.round(a.aiReq * filterScale).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* 9 & 10. USER ACTIVITY & FOLLOW-UP ANALYTICS */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter-lg">
              {/* User Activity Analytics */}
              <section
                aria-label="User Activity Analytics"
                className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-xs border-b border-border pb-gutter-md">
                  <h2 className="font-headline text-title-lg text-midnight">
                    User Activity Analytics
                  </h2>
                  <p className="font-body text-body-sm text-slate-gray">
                    Active users = accounts with ≥1 successful login or recorded workspace action
                    in the selected period.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-gutter-sm">
                  <div className="p-gutter-sm rounded border border-border bg-cloud-white/40 flex flex-col">
                    <span className="font-body text-label-sm text-slate-gray">
                      Registered Users
                    </span>
                    <span className="font-headline text-title-lg text-midnight tabular-nums">
                      {operationalMetrics.regUsers.toLocaleString()}
                    </span>
                  </div>
                  <div className="p-gutter-sm rounded border border-border bg-cloud-white/40 flex flex-col">
                    <span className="font-body text-label-sm text-slate-gray">Active Users</span>
                    <span className="font-headline text-title-lg text-on-success-tint tabular-nums">
                      {operationalMetrics.actUsers.toLocaleString()}
                    </span>
                  </div>
                  <div className="p-gutter-sm rounded border border-border bg-cloud-white/40 flex flex-col">
                    <span className="font-body text-label-sm text-slate-gray">
                      New Registrations
                    </span>
                    <span className="font-headline text-title-lg text-royal-blue tabular-nums">
                      {operationalMetrics.newUsers.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="border border-border rounded-lg p-gutter-md bg-cloud-white/40 flex flex-col gap-gutter-sm">
                  <h3 className="font-headline text-title-md text-midnight">User Activity Trend</h3>
                  <div className="w-full h-36">
                    <SvgLineChart
                      points={chartSeries.userActivityPts}
                      strokeColor="#2563EB"
                      fillColor="#06B6D4"
                      ariaLabel="User Activity Trend"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-headline text-title-md text-midnight">Role Distribution</h3>
                    <div className="flex flex-col gap-gutter-xs">
                      {operationalMetrics.roleDist.map((item) => (
                        <div
                          key={item.role}
                          className="flex justify-between font-body text-body-sm py-0.5"
                        >
                          <span className="text-slate-gray">{item.role}</span>
                          <span className="font-mono text-midnight tabular-nums">
                            {item.count.toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-headline text-title-md text-midnight">
                      Agency User Distribution
                    </h3>
                    <div className="flex flex-col gap-gutter-xs">
                      {filteredAgencies.slice(0, 3).map((a) => (
                        <div
                          key={a.id}
                          className="flex justify-between font-body text-body-sm py-0.5"
                        >
                          <span className="text-slate-gray truncate">{a.name}</span>
                          <span className="font-mono text-midnight tabular-nums">{a.users}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              {/* Follow-up Analytics */}
              <section
                aria-label="Follow-up Analytics"
                className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-xs border-b border-border pb-gutter-md">
                  <h2 className="font-headline text-title-lg text-midnight">Follow-up Analytics</h2>
                  <p className="font-body text-body-sm text-slate-gray">
                    Platform-level aggregate follow-up counts only. Private notes and customer
                    messages remain isolated.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
                  <div className="p-gutter-sm rounded border border-border bg-cloud-white/40 flex flex-col">
                    <span className="font-body text-label-sm text-slate-gray">Scheduled</span>
                    <span className="font-headline text-title-lg text-royal-blue tabular-nums">
                      {operationalMetrics.followups.scheduled.toLocaleString()}
                    </span>
                  </div>
                  <div className="p-gutter-sm rounded border border-border bg-cloud-white/40 flex flex-col">
                    <span className="font-body text-label-sm text-slate-gray">Completed</span>
                    <span className="font-headline text-title-lg text-on-success-tint tabular-nums">
                      {operationalMetrics.followups.completed.toLocaleString()}
                    </span>
                  </div>
                  <div className="p-gutter-sm rounded border border-border bg-cloud-white/40 flex flex-col">
                    <span className="font-body text-label-sm text-slate-gray">Overdue</span>
                    <span className="font-headline text-title-lg text-on-warning-tint tabular-nums">
                      {operationalMetrics.followups.overdue.toLocaleString()}
                    </span>
                  </div>
                  <div className="p-gutter-sm rounded border border-border bg-cloud-white/40 flex flex-col">
                    <span className="font-body text-label-sm text-slate-gray">Cancelled</span>
                    <span className="font-headline text-title-lg text-slate-gray tabular-nums">
                      {operationalMetrics.followups.cancelled.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="border border-border rounded-lg p-gutter-md bg-cloud-white/40 flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between">
                    <h3 className="font-headline text-title-md text-midnight">
                      Follow-up Completion Trend
                    </h3>
                    <span className="px-gutter-sm py-0.5 rounded-full bg-success-tint text-on-success-tint font-mono text-label-sm">
                      85.6% on-time
                    </span>
                  </div>
                  <div className="w-full h-36">
                    <SvgBarChart
                      points={chartSeries.followupPts}
                      barColor="#102A43"
                      ariaLabel="Follow-up Completion Trend"
                    />
                  </div>
                </div>

                <div className="p-gutter-md rounded-lg border border-border bg-cloud-white flex items-start gap-gutter-sm">
                  <span
                    className="material-symbols-outlined text-title-md text-deep-navy shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    shield_lock
                  </span>
                  <p className="font-body text-body-sm text-slate-gray">
                    Data Isolation Enforced: Platform Admin analytics aggregates status counts per
                    workspace without querying customer contact details, call transcripts, or
                    follow-up notes.
                  </p>
                </div>
              </section>
            </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* AGENCY PERFORMANCE DETAILS DRAWER */}
      <AnimatedDrawer
        open={Boolean(drawerAgency)}
        onClose={() => setDrawerAgency(null)}
        widthClass="max-w-md"
        panelClassName="bg-pure-white h-full overflow-hidden shadow-xl border-border flex flex-col justify-between"
        ariaLabel="Agency Aggregate Details"
      >
        {drawerAgency && (
          <>
            <div className="p-gutter-lg border-b border-border flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col">
                <span className="font-mono text-label-sm text-slate-gray">AGGREGATE TELEMETRY</span>
                <h2 className="font-headline text-title-lg text-midnight">{drawerAgency.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerAgency(null)}
                aria-label="Close drawer"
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
                  privacy_tip
                </span>
                <p className="font-body text-body-sm text-slate-gray">
                  Aggregate workspace metrics only. Private customer conversations, notes, and
                  credentials are isolated.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <div className="p-gutter-sm rounded border border-border">
                  <span className="font-body text-label-sm text-slate-gray">Total Users</span>
                  <div className="font-headline text-title-lg text-midnight tabular-nums">
                    {drawerAgency.users}
                  </div>
                </div>
                <div className="p-gutter-sm rounded border border-border">
                  <span className="font-body text-label-sm text-slate-gray">Active Users</span>
                  <div className="font-headline text-title-lg text-on-success-tint tabular-nums">
                    {drawerAgency.activeUsers}
                  </div>
                </div>
                <div className="p-gutter-sm rounded border border-border">
                  <span className="font-body text-label-sm text-slate-gray">Total Leads</span>
                  <div className="font-headline text-title-lg text-midnight tabular-nums">
                    {Math.round(drawerAgency.leads * filterScale).toLocaleString()}
                  </div>
                </div>
                <div className="p-gutter-sm rounded border border-border">
                  <span className="font-body text-label-sm text-slate-gray">Qualified Leads</span>
                  <div className="font-headline text-title-lg text-royal-blue tabular-nums">
                    {Math.round(drawerAgency.qualified * filterScale).toLocaleString()}
                  </div>
                </div>
                <div className="p-gutter-sm rounded border border-border">
                  <span className="font-body text-label-sm text-slate-gray">Follow-ups</span>
                  <div className="font-headline text-title-lg text-midnight tabular-nums">
                    {Math.round(drawerAgency.followups * filterScale).toLocaleString()}
                  </div>
                </div>
                <div className="p-gutter-sm rounded border border-border">
                  <span className="font-body text-label-sm text-slate-gray">AI Requests</span>
                  <div className="font-headline text-title-lg text-midnight tabular-nums">
                    {Math.round(drawerAgency.aiReq * filterScale).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-title-md text-midnight">Lead Source Mix</h3>
                <div className="flex justify-between font-body text-body-sm py-1 border-b border-border">
                  <span>AI Chatbot</span>
                  <span className="font-mono tabular-nums">
                    {Math.round(drawerAgency.sources.bot * filterScale).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between font-body text-body-sm py-1 border-b border-border">
                  <span>Website Form</span>
                  <span className="font-mono tabular-nums">
                    {Math.round(drawerAgency.sources.web * filterScale).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between font-body text-body-sm py-1">
                  <span>WhatsApp</span>
                  <span className="font-mono tabular-nums">
                    {Math.round(drawerAgency.sources.wa * filterScale).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-gutter-lg border-t border-border bg-cloud-white flex items-center justify-between gap-gutter-sm">
              <button
                type="button"
                onClick={() => {
                  setDrawerAgency(null);
                  navigate('platform-agencies');
                }}
                className="h-10 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy inline-flex items-center hover:bg-cloud-white"
              >
                Open in Agency Mgmt
              </button>
              <button
                type="button"
                onClick={() => setDrawerAgency(null)}
                className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
              >
                Done
              </button>
            </div>
          </>
        )}
      </AnimatedDrawer>
    </PlatformAdminShell>
  );
};
