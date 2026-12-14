import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AgencyShell } from '../../../components/Shell/AgencyShell';
import { AnimatedDrawer } from '../../../components/motion/AnimatedDrawer';
import { AnimatedModal } from '../../../components/motion/AnimatedModal';
import { AnimatedNumber } from '../../../components/motion/AnimatedNumber';
import { FadeIn } from '../../../components/motion/FadeIn';
import { StaggerContainer, StaggerItem } from '../../../components/motion/StaggerContainer';
import { useApp } from '../../../context/AppContext';
import type { Lead, LeadPriority, LeadStatus } from '../../../types';

const PIPELINE_STAGES: Array<{ key: LeadStatus; label: string }> = [
  { key: 'NEW', label: 'New' },
  { key: 'QUALIFIED', label: 'Qualified' },
  { key: 'CONTACTED', label: 'Contacted' },
  { key: 'VIEWING_SCHEDULED', label: 'Viewing' },
  { key: 'NEGOTIATION', label: 'Negotiation' },
  { key: 'WON', label: 'Converted' },
  { key: 'LOST', label: 'Lost' },
  { key: 'ARCHIVED', label: 'Archived' },
];

export const AgencyDashboardPage: React.FC = () => {
  const {
    user,
    leads,
    setLeads,
    followUps,
    agents,
    globalSearch,
    navigate,
    apiFetch,
    showToast,
    downloadCsv,
  } = useApp();

  const [dateRange, setDateRange] = useState<'7' | '30' | '90'>('30');
  const [chartDays, setChartDays] = useState<'7' | '30' | '90'>('30');
  const [hoveredBar, setHoveredBar] = useState<{
    label: string;
    newCount: number;
    qualCount: number;
    unqualCount: number;
  } | null>(null);

  const [tableSearch, setTableSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [onlyUnassigned, setOnlyUnassigned] = useState(false);
  const [sortField, setSortField] = useState<'name' | 'budgetAed' | 'score'>('score');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const [drawerLead, setDrawerLead] = useState<Lead | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newLeadForm, setNewLeadForm] = useState({
    name: '',
    phone: '',
    email: '',
    propertyType: 'Apartment',
    area: 'Dubai Marina',
    budget: 'AED 3.5M',
    budgetAed: 3500000,
    bedrooms: '2 BR',
    source: 'Property Finder',
    priority: 'HIGH' as LeadPriority,
    agentId: '',
  });
  const [creating, setCreating] = useState(false);
  const prefersReduced = useReducedMotion();

  const firstName = (user?.name || 'Tariq Al Mansoori').split(' ')[0];

  const kpis = useMemo(() => {
    const total = leads.length;
    const qualified = leads.filter((l) => l.aiStatus === 'QUALIFIED').length;
    const newLeads = leads.filter((l) => l.status === 'NEW').length;
    const unassigned = leads.filter((l) => !l.agentId).length;
    return { total, qualified, newLeads, unassigned };
  }, [leads]);

  const filteredLeads = useMemo(() => {
    const q = (tableSearch || globalSearch).trim().toLowerCase();
    return leads
      .filter((l) => {
        if (onlyUnassigned && l.agentId) return false;
        if (statusFilter !== 'ALL' && l.status !== statusFilter) return false;
        if (priorityFilter !== 'ALL' && l.priority !== priorityFilter) return false;
        if (
          q &&
          !l.name.toLowerCase().includes(q) &&
          !l.area.toLowerCase().includes(q) &&
          !l.agentName.toLowerCase().includes(q) &&
          !l.propertyType.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const mult = sortDir === 'asc' ? 1 : -1;
        if (sortField === 'name') return a.name.localeCompare(b.name) * mult;
        return (a[sortField] - b[sortField]) * mult;
      });
  }, [
    leads,
    tableSearch,
    globalSearch,
    onlyUnassigned,
    statusFilter,
    priorityFilter,
    sortField,
    sortDir,
  ]);

  const pageSize = 6;
  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleLeads = filteredLeads.slice((safePage - 1) * pageSize, safePage * pageSize);

  const chartSeries = useMemo(() => {
    if (chartDays === '7') {
      return [
        { label: 'Mon', newCount: 9, qualCount: 6, unqualCount: 3 },
        { label: 'Tue', newCount: 12, qualCount: 8, unqualCount: 2 },
        { label: 'Wed', newCount: 10, qualCount: 7, unqualCount: 3 },
        { label: 'Thu', newCount: 15, qualCount: 11, unqualCount: 4 },
        { label: 'Fri', newCount: 18, qualCount: 13, unqualCount: 2 },
        { label: 'Sat', newCount: 14, qualCount: 9, unqualCount: 3 },
        { label: 'Sun', newCount: 11, qualCount: 8, unqualCount: 2 },
      ];
    }
    if (chartDays === '90') {
      return [
        { label: 'W1-2', newCount: 34, qualCount: 22, unqualCount: 10 },
        { label: 'W3-4', newCount: 42, qualCount: 28, unqualCount: 12 },
        { label: 'W5-6', newCount: 39, qualCount: 27, unqualCount: 9 },
        { label: 'W7-8', newCount: 48, qualCount: 35, unqualCount: 11 },
        { label: 'W9-10', newCount: 54, qualCount: 40, unqualCount: 10 },
        { label: 'W11-12', newCount: 61, qualCount: 46, unqualCount: 12 },
      ];
    }
    return [
      { label: 'W1', newCount: 16, qualCount: 10, unqualCount: 5 },
      { label: 'W2', newCount: 21, qualCount: 14, unqualCount: 6 },
      { label: 'W3', newCount: 19, qualCount: 13, unqualCount: 4 },
      { label: 'W4', newCount: 28, qualCount: 21, unqualCount: 5 },
      { label: 'W5', newCount: 25, qualCount: 19, unqualCount: 4 },
      { label: 'W6', newCount: 31, qualCount: 24, unqualCount: 6 },
    ];
  }, [chartDays]);

  const maxBarVal = Math.max(
    ...chartSeries.map((d) => Math.max(d.newCount, d.qualCount, d.unqualCount)),
    1,
  );

  const toggleSort = (field: 'name' | 'budgetAed' | 'score') => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const handleKpiClick = (mode: 'ALL' | 'QUALIFIED' | 'NEW' | 'UNASSIGNED') => {
    setPage(1);
    if (mode === 'ALL') {
      setStatusFilter('ALL');
      setOnlyUnassigned(false);
    } else if (mode === 'QUALIFIED') {
      setStatusFilter('QUALIFIED');
      setOnlyUnassigned(false);
    } else if (mode === 'NEW') {
      setStatusFilter('NEW');
      setOnlyUnassigned(false);
    } else {
      setStatusFilter('ALL');
      setOnlyUnassigned(true);
    }
    document.getElementById('recent-leads-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await apiFetch<{ lead: Lead }>('/api/leads', {
        method: 'POST',
        body: JSON.stringify(newLeadForm),
      });
      setLeads((prev) => [res.lead, ...prev]);
      setAddModalOpen(false);
      setNewLeadForm({
        name: '',
        phone: '',
        email: '',
        propertyType: 'Apartment',
        area: 'Dubai Marina',
        budget: 'AED 3.5M',
        budgetAed: 3500000,
        bedrooms: '2 BR',
        source: 'Property Finder',
        priority: 'HIGH',
        agentId: '',
      });
      showToast(`Added ${res.lead.name} to pipeline.`, 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleExport = () => {
    downloadCsv(
      `omraya-dashboard-leads-${dateRange}d.csv`,
      ['ID', 'Name', 'Phone', 'Email', 'Area', 'Property Type', 'Budget', 'Score', 'Status', 'Agent'],
      filteredLeads.map((l) => [
        l.id,
        l.name,
        l.phone,
        l.email,
        l.area,
        l.propertyType,
        l.budget,
        l.score,
        l.status,
        l.agentName,
      ]),
    );
  };

  return (
    <AgencyShell breadcrumb="Overview">
      <div className="flex flex-col gap-gutter-lg max-w-[1440px] w-full mx-auto">
        {/* HEADER */}
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <h1 className="font-headline text-headline-md text-midnight">
                Good Morning, {firstName}
              </h1>
              <span className="px-gutter-sm py-gutter-xs rounded-full bg-cyan-tint text-on-cyan-tint font-mono text-label-sm">
                LIVE WORKSPACE
              </span>
            </div>
            <p className="font-body text-body-md text-slate-gray">
              Here&apos;s an overview of your agency&apos;s lead activity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <select
              aria-label="Date range"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as '7' | '30' | '90')}
              className="h-11 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-deep-navy focus:border-royal-blue"
            >
              <option value="7">Last 7 Days</option>
              <option value="30">Last 30 Days</option>
              <option value="90">Last 90 Days</option>
            </select>

            <button
              type="button"
              onClick={handleExport}
              className="h-11 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy inline-flex items-center gap-gutter-xs hover:bg-cloud-white"
            >
              <span className="material-symbols-outlined text-title-md">download</span>
              <span>Export Report</span>
            </button>

            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="h-11 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md inline-flex items-center gap-gutter-xs hover:bg-royal-blue-hover"
            >
              <span className="material-symbols-outlined text-title-md">add</span>
              <span>Add Lead</span>
            </button>
          </div>
        </section>

        {/* KPI SUMMARY CARDS */}
        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
          <StaggerItem>
            <motion.button
              type="button"
              whileHover={prefersReduced ? undefined : { y: -2 }}
              whileTap={prefersReduced ? undefined : { scale: 0.99 }}
              onClick={() => handleKpiClick('ALL')}
              className="w-full h-full text-left p-gutter-lg bg-pure-white border border-border rounded-lg shadow-sm hover:border-royal-blue hover:shadow-md transition-all flex flex-col gap-gutter-sm"
            >
              <div className="flex items-center justify-between w-full">
                <span className="font-body text-label-md text-slate-gray">Total Leads</span>
                <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-blue-tint text-royal-blue">
                  <span className="material-symbols-outlined text-title-md">group</span>
                </span>
              </div>
              <div className="font-headline text-headline-lg-mobile md:text-headline-lg text-midnight tabular-nums">
                <AnimatedNumber value={kpis.total} />
              </div>
              <span className="font-body text-body-sm text-slate-gray">All captured leads</span>
            </motion.button>
          </StaggerItem>

          <StaggerItem>
            <motion.button
              type="button"
              whileHover={prefersReduced ? undefined : { y: -2 }}
              whileTap={prefersReduced ? undefined : { scale: 0.99 }}
              onClick={() => handleKpiClick('QUALIFIED')}
              className="w-full h-full text-left p-gutter-lg bg-pure-white border border-border rounded-lg shadow-sm hover:border-royal-blue hover:shadow-md transition-all flex flex-col gap-gutter-sm"
            >
              <div className="flex items-center justify-between w-full">
                <span className="font-body text-label-md text-slate-gray">Qualified Leads</span>
                <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-success-tint text-on-success-tint">
                  <span className="material-symbols-outlined text-title-md">check_circle</span>
                </span>
              </div>
              <div className="font-headline text-headline-lg-mobile md:text-headline-lg text-midnight tabular-nums">
                <AnimatedNumber value={kpis.qualified} />
              </div>
              <span className="font-body text-body-sm text-slate-gray">
                Leads meeting qualification criteria
              </span>
            </motion.button>
          </StaggerItem>

          <StaggerItem>
            <motion.button
              type="button"
              whileHover={prefersReduced ? undefined : { y: -2 }}
              whileTap={prefersReduced ? undefined : { scale: 0.99 }}
              onClick={() => handleKpiClick('NEW')}
              className="w-full h-full text-left p-gutter-lg bg-pure-white border border-border rounded-lg shadow-sm hover:border-royal-blue hover:shadow-md transition-all flex flex-col gap-gutter-sm"
            >
              <div className="flex items-center justify-between w-full">
                <span className="font-body text-label-md text-slate-gray">New Leads</span>
                <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-cyan-tint text-on-cyan-tint">
                  <span className="material-symbols-outlined text-title-md">person_add</span>
                </span>
              </div>
              <div className="font-headline text-headline-lg-mobile md:text-headline-lg text-midnight tabular-nums">
                <AnimatedNumber value={kpis.newLeads} />
              </div>
              <span className="font-body text-body-sm text-slate-gray">
                Recently received inquiries
              </span>
            </motion.button>
          </StaggerItem>

          <StaggerItem>
            <motion.button
              type="button"
              whileHover={prefersReduced ? undefined : { y: -2 }}
              whileTap={prefersReduced ? undefined : { scale: 0.99 }}
              onClick={() => handleKpiClick('UNASSIGNED')}
              className="w-full h-full text-left p-gutter-lg bg-pure-white border border-border rounded-lg shadow-sm hover:border-royal-blue hover:shadow-md transition-all flex flex-col gap-gutter-sm"
            >
              <div className="flex items-center justify-between w-full">
                <span className="font-body text-label-md text-slate-gray">Unassigned Leads</span>
                <span className="inline-flex items-center justify-center w-9 h-9 rounded bg-warning-tint text-on-warning-tint">
                  <span className="material-symbols-outlined text-title-md">person_remove</span>
                </span>
              </div>
              <div className="font-headline text-headline-lg-mobile md:text-headline-lg text-midnight tabular-nums">
                <AnimatedNumber value={kpis.unassigned} />
              </div>
              <span className="font-body text-body-sm text-slate-gray">
                Leads awaiting agent assignment
              </span>
            </motion.button>
          </StaggerItem>
        </StaggerContainer>

        {/* LEAD ACTIVITY CHART + AI LEAD INTELLIGENCE */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-stretch">
          <div className="xl:col-span-8 bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-title-lg text-midnight">Lead Activity</h2>
                <div className="flex flex-wrap items-center gap-gutter-md">
                  <span className="inline-flex items-center gap-gutter-xs text-body-sm text-slate-gray">
                    <span className="w-2.5 h-2.5 rounded-sm bg-royal-blue" />
                    New
                  </span>
                  <span className="inline-flex items-center gap-gutter-xs text-body-sm text-slate-gray">
                    <span className="w-2.5 h-2.5 rounded-sm bg-electric-cyan" />
                    Qualified
                  </span>
                  <span className="inline-flex items-center gap-gutter-xs text-body-sm text-slate-gray">
                    <span className="w-2.5 h-2.5 rounded-sm bg-border" />
                    Unqualified
                  </span>
                </div>
              </div>

              <div className="inline-flex p-gutter-xs rounded bg-cloud-white border border-border">
                {(['7', '30', '90'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setChartDays(d)}
                    className={`relative px-gutter-sm py-gutter-xs rounded text-label-md transition-colors ${
                      chartDays === d
                        ? 'text-deep-navy'
                        : 'text-slate-gray hover:text-midnight'
                    }`}
                  >
                    {chartDays === d && (
                      <motion.span
                        layoutId="dashboard-chart-days"
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute inset-0 rounded bg-pure-white shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{d}D</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="relative w-full">
              <svg
                viewBox="0 0 640 210"
                className="w-full h-52"
                role="img"
                aria-label="Lead activity chart"
              >
                {[40, 90, 140, 180].map((y) => (
                  <line key={y} x1="20" y1={y} x2="620" y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
                ))}
                {chartSeries.map((pt, idx) => {
                  const slotW = 600 / chartSeries.length;
                  const gx = 24 + idx * slotW + slotW * 0.15;
                  const barW = Math.min(18, slotW * 0.22);
                  const hNew = Math.max(6, (pt.newCount / maxBarVal) * 140);
                  const hQual = Math.max(6, (pt.qualCount / maxBarVal) * 140);
                  const hUnq = Math.max(6, (pt.unqualCount / maxBarVal) * 140);
                  const delay = prefersReduced ? 0 : idx * 0.04;
                  const barTrans = prefersReduced
                    ? { duration: 0 }
                    : { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] as const };
                  return (
                    <g
                      key={`${chartDays}-${pt.label}`}
                      onMouseEnter={() => setHoveredBar(pt)}
                      onMouseLeave={() => setHoveredBar(null)}
                      className="cursor-pointer"
                    >
                      <motion.rect
                        x={gx}
                        width={barW}
                        rx="3"
                        fill="#2563EB"
                        initial={prefersReduced ? { y: 180 - hNew, height: hNew } : { y: 180, height: 0 }}
                        animate={{ y: 180 - hNew, height: hNew }}
                        transition={barTrans}
                      />
                      <motion.rect
                        x={gx + barW + 4}
                        width={barW}
                        rx="3"
                        fill="#06B6D4"
                        initial={prefersReduced ? { y: 180 - hQual, height: hQual } : { y: 180, height: 0 }}
                        animate={{ y: 180 - hQual, height: hQual }}
                        transition={barTrans}
                      />
                      <motion.rect
                        x={gx + (barW + 4) * 2}
                        width={barW}
                        rx="3"
                        fill="#CBD5E1"
                        initial={prefersReduced ? { y: 180 - hUnq, height: hUnq } : { y: 180, height: 0 }}
                        animate={{ y: 180 - hUnq, height: hUnq }}
                        transition={barTrans}
                      />
                      <text
                        x={gx + barW * 1.5 + 4}
                        y={198}
                        textAnchor="middle"
                        fontSize="11"
                        fill="#64748B"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <AnimatePresence>
                {hoveredBar && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                    className="pointer-events-none absolute top-2 right-2 px-gutter-sm py-gutter-xs rounded bg-deep-navy text-on-deep-navy font-mono text-label-sm shadow-md"
                  >
                    {hoveredBar.label}: {hoveredBar.newCount} New · {hoveredBar.qualCount} Qualified ·{' '}
                    {hoveredBar.unqualCount} Unqualified
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <aside className="xl:col-span-4 bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between pb-gutter-sm border-b border-border">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-cyan-tint text-on-cyan-tint">
                  <span className="material-symbols-outlined text-title-md">auto_awesome</span>
                </span>
                <span className="font-mono text-label-sm text-royal-blue">LIVE SUMMARY</span>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                <div className="p-gutter-sm rounded bg-blue-tint text-on-blue-tint text-body-sm">
                  <strong>{leads.filter((l) => l.score >= 85).length} Hot Cash/Pre-Approved Leads</strong>{' '}
                  ready for immediate private viewings across Palm Jumeirah &amp; Downtown.
                </div>
                <div className="p-gutter-sm rounded bg-cloud-white border border-border text-body-sm text-midnight">
                  Median AI score across active pipeline:{' '}
                  <strong className="font-mono">
                    {leads.length
                      ? Math.round(leads.reduce((s, l) => s + l.score, 0) / leads.length)
                      : 0}
                    /100
                  </strong>
                </div>
                <div className="p-gutter-sm rounded bg-warning-tint text-on-warning-tint text-body-sm">
                  {kpis.unassigned} unassigned portal inquiries awaiting advisor routing.
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('assignments')}
              className="w-full h-10 px-gutter-md rounded bg-cloud-white border border-border font-body text-label-md text-deep-navy hover:border-royal-blue transition-colors"
            >
              Review Unassigned Queue
            </button>
          </aside>
        </section>

        {/* LEAD PIPELINE */}
        <FadeIn delay={0.05} className="bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-md">
            <h2 className="font-headline text-title-lg text-midnight">Lead Pipeline</h2>
            {(statusFilter !== 'ALL' || onlyUnassigned) && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('ALL');
                  setPriorityFilter('ALL');
                  setOnlyUnassigned(false);
                }}
                className="font-body text-label-md text-royal-blue hover:underline"
              >
                Clear Filter
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-gutter-sm">
            {PIPELINE_STAGES.map((st) => {
              const count = leads.filter((l) => l.status === st.key).length;
              const active = statusFilter === st.key;
              return (
                <motion.button
                  key={st.key}
                  type="button"
                  whileHover={prefersReduced ? undefined : { y: -2 }}
                  whileTap={prefersReduced ? undefined : { scale: 0.98 }}
                  onClick={() => {
                    setStatusFilter(active ? 'ALL' : st.key);
                    setOnlyUnassigned(false);
                    setPage(1);
                  }}
                  className={`p-gutter-sm rounded-md border text-left transition-colors ${
                    active
                      ? 'bg-blue-tint border-royal-blue text-on-blue-tint'
                      : 'bg-cloud-white border-border hover:border-royal-blue'
                  }`}
                >
                  <div className="font-body text-body-sm text-slate-gray truncate">{st.label}</div>
                  <div className="font-headline text-title-lg text-midnight tabular-nums">
                    <AnimatedNumber value={count} />
                  </div>
                </motion.button>
              );
            })}
          </div>
        </FadeIn>

        {/* RECENT LEADS TABLE */}
        <section
          id="recent-leads-section"
          className="bg-pure-white border border-border rounded-lg overflow-hidden flex flex-col"
        >
          <div className="p-gutter-lg border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <h2 className="font-headline text-title-lg text-midnight">Recent Leads</h2>
              <span className="px-gutter-sm py-gutter-xs rounded-full bg-cloud-white border border-border font-mono text-label-sm text-slate-gray tabular-nums">
                {filteredLeads.length} LEADS
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              <input
                type="search"
                value={tableSearch}
                onChange={(e) => {
                  setTableSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Filter by name or area..."
                className="h-10 px-gutter-md rounded border border-border bg-cloud-white font-body text-body-sm text-midnight placeholder:text-slate-gray focus:bg-pure-white focus:border-royal-blue focus:outline-none"
              />
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="h-10 px-gutter-sm rounded border border-border bg-pure-white font-body text-body-sm text-midnight"
              >
                <option value="ALL">All Statuses</option>
                {PIPELINE_STAGES.map((st) => (
                  <option key={st.key} value={st.key}>
                    {st.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by priority"
                value={priorityFilter}
                onChange={(e) => {
                  setPriorityFilter(e.target.value);
                  setPage(1);
                }}
                className="h-10 px-gutter-sm rounded border border-border bg-pure-white font-body text-body-sm text-midnight"
              >
                <option value="ALL">All Priorities</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[920px]">
              <thead className="bg-cloud-white border-b border-border">
                <tr>
                  <th className="py-gutter-sm px-gutter-md">
                    <button
                      type="button"
                      onClick={() => toggleSort('name')}
                      className="inline-flex items-center gap-1 font-body text-label-md text-deep-navy hover:text-royal-blue"
                    >
                      Lead Name <span className="material-symbols-outlined text-body-sm">unfold_more</span>
                    </button>
                  </th>
                  <th className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy">
                    Contact
                  </th>
                  <th className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy">
                    Property Type
                  </th>
                  <th className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy">
                    Location
                  </th>
                  <th className="py-gutter-sm px-gutter-md">
                    <button
                      type="button"
                      onClick={() => toggleSort('budgetAed')}
                      className="inline-flex items-center gap-1 font-body text-label-md text-deep-navy hover:text-royal-blue"
                    >
                      Budget <span className="material-symbols-outlined text-body-sm">unfold_more</span>
                    </button>
                  </th>
                  <th className="py-gutter-sm px-gutter-md">
                    <button
                      type="button"
                      onClick={() => toggleSort('score')}
                      className="inline-flex items-center gap-1 font-body text-label-md text-deep-navy hover:text-royal-blue"
                    >
                      Lead Score <span className="material-symbols-outlined text-body-sm">unfold_more</span>
                    </button>
                  </th>
                  <th className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy">
                    Priority
                  </th>
                  <th className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy">
                    Status
                  </th>
                  <th className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy">
                    Assigned Agent
                  </th>
                  <th className="py-gutter-sm px-gutter-md text-right font-body text-label-md text-deep-navy">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleLeads.map((l) => (
                  <tr key={l.id} className="hover:bg-cloud-white transition-colors">
                    <td className="py-gutter-sm px-gutter-md">
                      <button
                        type="button"
                        onClick={() => navigate('lead-details', l.id)}
                        className="font-body text-label-md text-royal-blue hover:underline text-left"
                      >
                        {l.name}
                      </button>
                      <div className="font-mono text-label-sm text-slate-gray">{l.source}</div>
                    </td>
                    <td className="py-gutter-sm px-gutter-md text-body-sm text-slate-gray">
                      <div>{l.phone}</div>
                      <div className="truncate max-w-[160px]">{l.email}</div>
                    </td>
                    <td className="py-gutter-sm px-gutter-md text-body-sm text-midnight">
                      {l.bedrooms} {l.propertyType}
                    </td>
                    <td className="py-gutter-sm px-gutter-md text-body-sm text-midnight">
                      {l.area}
                    </td>
                    <td className="py-gutter-sm px-gutter-md font-mono text-mono-md text-midnight tabular-nums">
                      {l.budget}
                    </td>
                    <td className="py-gutter-sm px-gutter-md">
                      <span
                        className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-label-sm tabular-nums ${
                          l.score >= 85
                            ? 'bg-cyan-tint text-on-cyan-tint'
                            : l.score >= 65
                              ? 'bg-success-tint text-on-success-tint'
                              : 'bg-warning-tint text-on-warning-tint'
                        }`}
                      >
                        {l.score}/100
                      </span>
                    </td>
                    <td className="py-gutter-sm px-gutter-md">
                      <span
                        className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-label-sm ${
                          l.priority === 'HIGH'
                            ? 'bg-error/10 text-error'
                            : l.priority === 'MEDIUM'
                              ? 'bg-warning-tint text-on-warning-tint'
                              : 'bg-cloud-white text-slate-gray border border-border'
                        }`}
                      >
                        {l.priority}
                      </span>
                    </td>
                    <td className="py-gutter-sm px-gutter-md font-mono text-label-sm text-deep-navy">
                      {l.status}
                    </td>
                    <td className="py-gutter-sm px-gutter-md text-body-sm text-midnight">
                      {l.agentName}
                    </td>
                    <td className="py-gutter-sm px-gutter-md text-right">
                      <button
                        type="button"
                        onClick={() => setDrawerLead(l)}
                        className="h-8 px-gutter-sm rounded border border-border text-label-sm text-deep-navy hover:border-royal-blue"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-gutter-lg py-gutter-md bg-cloud-white border-t border-border flex items-center justify-between gap-gutter-md">
            <span className="font-body text-body-sm text-slate-gray tabular-nums">
              Showing {filteredLeads.length ? (safePage - 1) * pageSize + 1 : 0}–
              {Math.min(safePage * pageSize, filteredLeads.length)} of {filteredLeads.length}
            </span>
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-9 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy hover:bg-cloud-white disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="h-9 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy hover:bg-cloud-white disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </section>

        {/* UPCOMING FOLLOW-UPS + QUICK ACTIONS */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg items-stretch">
          <div className="xl:col-span-8 bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-md">
              <h2 className="font-headline text-title-lg text-midnight">Upcoming Follow-ups</h2>
              <button
                type="button"
                onClick={() => navigate('followups')}
                className="font-body text-label-md text-royal-blue hover:underline"
              >
                View All
              </button>
            </div>
            <div className="divide-y divide-border">
              {followUps.slice(0, 4).map((f) => (
                <div
                  key={f.id}
                  className="py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-md"
                >
                  <div className="flex flex-col gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => navigate('lead-details', f.leadId)}
                      className="text-left font-body text-label-md text-midnight hover:text-royal-blue"
                    >
                      {f.leadName} · {f.leadArea}
                    </button>
                    <span className="font-body text-body-sm text-slate-gray">
                      Assigned: {f.agentName} · {f.type}
                    </span>
                  </div>
                  <div className="flex items-center gap-gutter-sm">
                    <span className="font-mono text-mono-md text-midnight tabular-nums">
                      {f.dueDate} {f.dueTime} GST
                    </span>
                    <span
                      className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-label-sm ${
                        f.status === 'OVERDUE'
                          ? 'bg-warning-tint text-on-warning-tint'
                          : f.status === 'COMPLETED'
                            ? 'bg-success-tint text-on-success-tint'
                            : 'bg-cyan-tint text-on-cyan-tint'
                      }`}
                    >
                      {f.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="xl:col-span-4 bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-title-lg text-midnight">Quick Actions</h2>
            <div className="flex flex-col gap-gutter-sm">
              {[
                {
                  label: 'Add New Lead',
                  icon: 'person_add',
                  onClick: () => setAddModalOpen(true),
                },
                {
                  label: 'View All Leads',
                  icon: 'list_alt',
                  onClick: () => navigate('leads'),
                },
                {
                  label: 'Open AI Chatbot',
                  icon: 'smart_toy',
                  onClick: () => navigate('chatbot'),
                },
                {
                  label: 'Assign Leads',
                  icon: 'assignment_ind',
                  onClick: () => navigate('assignments'),
                },
              ].map((qa) => (
                <motion.button
                  key={qa.label}
                  type="button"
                  whileHover={prefersReduced ? undefined : { x: 3 }}
                  whileTap={prefersReduced ? undefined : { scale: 0.99 }}
                  onClick={qa.onClick}
                  className="h-11 px-gutter-md rounded bg-cloud-white border border-border hover:border-royal-blue flex items-center justify-between transition-colors"
                >
                  <span className="inline-flex items-center gap-gutter-sm font-body text-label-md text-midnight">
                    <span className="material-symbols-outlined text-title-md text-royal-blue">
                      {qa.icon}
                    </span>
                    {qa.label}
                  </span>
                  <span className="material-symbols-outlined text-title-md text-slate-gray">
                    chevron_right
                  </span>
                </motion.button>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* LEAD PREVIEW DRAWER */}
      <AnimatedDrawer
        open={Boolean(drawerLead)}
        onClose={() => setDrawerLead(null)}
        widthClass="max-w-md"
        panelClassName="bg-pure-white h-full p-gutter-lg flex flex-col justify-between overflow-y-auto shadow-2xl border-border"
        ariaLabel={drawerLead ? `Lead preview for ${drawerLead.name}` : 'Lead preview'}
      >
        {drawerLead && (
          <>
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between pb-gutter-sm border-b border-border">
                <div>
                  <span className="font-mono text-label-sm text-royal-blue">{drawerLead.id}</span>
                  <h3 className="font-headline text-title-lg text-midnight">{drawerLead.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerLead(null)}
                  className="text-slate-gray hover:text-midnight"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <div className="p-gutter-md rounded bg-blue-tint text-on-blue-tint text-body-sm">
                {drawerLead.aiSummary}
              </div>
              <div className="divide-y divide-border text-body-sm">
                <div className="py-2 flex justify-between">
                  <span className="text-slate-gray">Area</span>
                  <span className="text-midnight font-medium">{drawerLead.area}</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-slate-gray">Budget</span>
                  <span className="font-mono text-midnight">{drawerLead.budget}</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-slate-gray">Payment Type</span>
                  <span className="text-midnight">{drawerLead.paymentType}</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-slate-gray">Assigned Agent</span>
                  <span className="text-midnight">{drawerLead.agentName}</span>
                </div>
              </div>
            </div>
            <div className="flex gap-gutter-sm pt-gutter-md border-t border-border">
              <button
                type="button"
                onClick={() => setDrawerLead(null)}
                className="flex-1 h-11 rounded border border-border font-body text-label-md"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = drawerLead.id;
                  setDrawerLead(null);
                  navigate('lead-details', id);
                }}
                className="flex-1 h-11 rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
              >
                Open Full Dossier
              </button>
            </div>
          </>
        )}
      </AnimatedDrawer>

      {/* ADD LEAD MODAL */}
      <AnimatedModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        maxWidthClass="max-w-lg"
        panelClassName="bg-pure-white rounded-lg border border-border p-gutter-lg shadow-2xl flex flex-col gap-gutter-md"
        ariaLabel="Add New Lead"
      >
        <div className="flex items-center justify-between pb-gutter-xs border-b border-border">
          <h3 className="font-headline text-title-lg text-midnight">Add New Lead</h3>
          <button
            type="button"
            onClick={() => setAddModalOpen(false)}
            className="text-slate-gray hover:text-midnight"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <form onSubmit={handleCreateLead} className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <div className="sm:col-span-2 flex flex-col gap-1">
            <label className="text-label-md text-midnight">Client Name *</label>
            <input
              required
              value={newLeadForm.name}
              onChange={(e) => setNewLeadForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Rashed Al Maktoum"
              className="h-10 px-gutter-sm rounded border border-border"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-label-md text-midnight">Phone *</label>
            <input
              required
              value={newLeadForm.phone}
              onChange={(e) => setNewLeadForm((f) => ({ ...f, phone: e.target.value }))}
              placeholder="+971 50 555 0199"
              className="h-10 px-gutter-sm rounded border border-border"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-label-md text-midnight">Email</label>
            <input
              type="email"
              value={newLeadForm.email}
              onChange={(e) => setNewLeadForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="client@domain.ae"
              className="h-10 px-gutter-sm rounded border border-border"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-label-md text-midnight">Community</label>
            <input
              value={newLeadForm.area}
              onChange={(e) => setNewLeadForm((f) => ({ ...f, area: e.target.value }))}
              className="h-10 px-gutter-sm rounded border border-border"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-label-md text-midnight">Budget Display</label>
            <input
              value={newLeadForm.budget}
              onChange={(e) => setNewLeadForm((f) => ({ ...f, budget: e.target.value }))}
              className="h-10 px-gutter-sm rounded border border-border"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-label-md text-midnight">Assign Agent</label>
            <select
              value={newLeadForm.agentId}
              onChange={(e) => setNewLeadForm((f) => ({ ...f, agentId: e.target.value }))}
              className="h-10 px-gutter-sm rounded border border-border"
            >
              <option value="">Unassigned</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-label-md text-midnight">Source</label>
            <select
              value={newLeadForm.source}
              onChange={(e) => setNewLeadForm((f) => ({ ...f, source: e.target.value }))}
              className="h-10 px-gutter-sm rounded border border-border"
            >
              <option>Property Finder</option>
              <option>Bayut</option>
              <option>Dubizzle</option>
              <option>WhatsApp</option>
              <option>Website AI Chat</option>
            </select>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-gutter-sm pt-gutter-sm">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="h-10 px-gutter-md rounded border border-border text-label-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue text-label-md hover:bg-royal-blue-hover"
            >
              {creating ? 'Creating...' : 'Create Lead'}
            </button>
          </div>
        </form>
      </AnimatedModal>
    </AgencyShell>
  );
};
