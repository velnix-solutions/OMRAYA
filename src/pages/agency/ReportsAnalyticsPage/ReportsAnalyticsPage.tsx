import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AgencyShell } from '../../../components/Shell/AgencyShell';
import { AnimatedDrawer } from '../../../components/motion/AnimatedDrawer';
import { SkeletonShimmer } from '../../../components/motion/SkeletonShimmer';
import { StaggerContainer, StaggerItem } from '../../../components/motion/StaggerContainer';
import { useApp } from '../../../context/AppContext';
import type { Lead } from '../../../types';

export const ReportsAnalyticsPage: React.FC = () => {
  const { leads, agents, followUps, downloadCsv, navigate } = useApp();
  const prefersReduced = useReducedMotion();

  const [dateRange, setDateRange] = useState<'7' | '30' | '90' | 'custom'>('30');
  const [comparePeriod, setComparePeriod] = useState(true);
  const [dataState, setDataState] = useState<'ready' | 'loading' | 'empty' | 'error'>('ready');
  const [granularity, setGranularity] = useState<'Daily' | 'Weekly' | 'Monthly'>('Weekly');

  const [sourceF, setSourceF] = useState('ALL');
  const [areaF, setAreaF] = useState('ALL');
  const [typeF, setTypeF] = useState('ALL');
  const [agentF, setAgentF] = useState('ALL');
  const [statusF, setStatusF] = useState('ALL');
  const [priorityF, setPriorityF] = useState('ALL');
  const [aiF, setAiF] = useState('ALL');

  const [agentSearch, setAgentSearch] = useState('');
  const [agentSort, setAgentSort] = useState<'conversionRate' | 'activeLeads'>('conversionRate');
  const [drilldownLabel, setDrilldownLabel] = useState<string | null>(null);
  const [drilldownLeads, setDrilldownLeads] = useState<Lead[]>([]);

  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      if (sourceF !== 'ALL' && l.source !== sourceF) return false;
      if (areaF !== 'ALL' && l.area !== areaF) return false;
      if (typeF !== 'ALL' && l.propertyType !== typeF) return false;
      if (agentF !== 'ALL' && l.agentId !== agentF) return false;
      if (statusF !== 'ALL' && l.status !== statusF) return false;
      if (priorityF !== 'ALL' && l.priority !== priorityF) return false;
      if (aiF !== 'ALL' && l.aiStatus !== aiF) return false;
      return true;
    });
  }, [leads, sourceF, areaF, typeF, agentF, statusF, priorityF, aiF]);

  const trendBars = useMemo(() => {
    if (granularity === 'Daily') {
      return [
        { label: 'Mon', val: 14 },
        { label: 'Tue', val: 19 },
        { label: 'Wed', val: 16 },
        { label: 'Thu', val: 24 },
        { label: 'Fri', val: 27 },
        { label: 'Sat', val: 21 },
        { label: 'Sun', val: 15 },
      ];
    }
    if (granularity === 'Monthly') {
      return [
        { label: 'Jul', val: 112 },
        { label: 'Aug', val: 128 },
        { label: 'Sep', val: 145 },
        { label: 'Oct', val: 164 },
        { label: 'Nov', val: 192 },
        { label: 'Dec', val: 218 },
      ];
    }
    return [
      { label: 'W1', val: 38 },
      { label: 'W2', val: 46 },
      { label: 'W3', val: 42 },
      { label: 'W4', val: 58 },
      { label: 'W5', val: 63 },
      { label: 'W6', val: 71 },
    ];
  }, [granularity]);

  const openDrilldown = (label: string) => {
    setDrilldownLabel(label);
    setDrilldownLeads(filteredLeads.slice(0, 5));
  };

  const qualifiedCount = filteredLeads.filter((l) => l.aiStatus === 'QUALIFIED').length;
  const totalPipelineM = (
    filteredLeads.reduce((s, l) => s + l.budgetAed, 0) / 1000000
  ).toFixed(1);
  const avgScore = filteredLeads.length
    ? Math.round(filteredLeads.reduce((s, l) => s + l.score, 0) / filteredLeads.length)
    : 0;

  return (
    <AgencyShell breadcrumb="Reports & Analytics">
      <div className="max-w-[1440px] mx-auto flex flex-col gap-gutter-lg">
        {/* HEADER */}
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-md text-midnight">
              Reports &amp; Analytics
            </h1>
            <p className="font-body text-body-md text-slate-gray">
              Executive brokerage pipeline attribution, AI qualification efficiency, and advisor
              scorecards.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <select
              value={dateRange}
              onChange={(e) =>
                setDateRange(e.target.value as '7' | '30' | '90' | 'custom')
              }
              className="h-10 px-3 rounded border border-border bg-pure-white text-body-sm"
            >
              <option value="7">Last 7 Days</option>
              <option value="30">Last 30 Days</option>
              <option value="90">Last 90 Days</option>
              <option value="custom">Custom Range</option>
            </select>
            <label className="inline-flex items-center gap-2 h-10 px-3 rounded border border-border bg-pure-white text-body-sm">
              <input
                type="checkbox"
                checked={comparePeriod}
                onChange={(e) => setComparePeriod(e.target.checked)}
              />
              Compare Period
            </label>
            <select
              value={dataState}
              onChange={(e) =>
                setDataState(e.target.value as 'ready' | 'loading' | 'empty' | 'error')
              }
              className="h-10 px-2 rounded border border-border bg-pure-white text-body-sm"
            >
              <option value="ready">State: Ready</option>
              <option value="loading">State: Loading</option>
              <option value="empty">State: Empty</option>
              <option value="error">State: Error</option>
            </select>
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  'omraya-analytics-report.csv',
                  ['Lead ID', 'Name', 'Source', 'Area', 'Budget', 'AI Score', 'Status', 'Agent'],
                  filteredLeads.map((l) => [
                    l.id,
                    l.name,
                    l.source,
                    l.area,
                    l.budget,
                    l.score,
                    l.status,
                    l.agentName,
                  ]),
                )
              }
              className="h-10 px-gutter-md rounded bg-royal-blue text-on-royal-blue text-label-md inline-flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-title-md">download</span>
              Export Report
            </button>
          </div>
        </section>

        {/* 7-SELECT GLOBAL FILTERS BAR */}
        <section className="p-gutter-md bg-pure-white border border-border rounded-lg grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          <select
            value={sourceF}
            onChange={(e) => setSourceF(e.target.value)}
            className="h-9 px-2 rounded border border-border text-body-sm"
          >
            <option value="ALL">All Sources</option>
            {Array.from(new Set(leads.map((l) => l.source))).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={areaF}
            onChange={(e) => setAreaF(e.target.value)}
            className="h-9 px-2 rounded border border-border text-body-sm"
          >
            <option value="ALL">All Areas</option>
            {Array.from(new Set(leads.map((l) => l.area))).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={typeF}
            onChange={(e) => setTypeF(e.target.value)}
            className="h-9 px-2 rounded border border-border text-body-sm"
          >
            <option value="ALL">All Property Types</option>
            <option value="Apartment">Apartment</option>
            <option value="Villa">Villa</option>
            <option value="Penthouse">Penthouse</option>
            <option value="Townhouse">Townhouse</option>
          </select>
          <select
            value={agentF}
            onChange={(e) => setAgentF(e.target.value)}
            className="h-9 px-2 rounded border border-border text-body-sm"
          >
            <option value="ALL">All Advisors</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <select
            value={statusF}
            onChange={(e) => setStatusF(e.target.value)}
            className="h-9 px-2 rounded border border-border text-body-sm"
          >
            <option value="ALL">All Statuses</option>
            <option value="NEW">New</option>
            <option value="QUALIFIED">Qualified</option>
            <option value="VIEWING_SCHEDULED">Viewing</option>
            <option value="NEGOTIATION">Negotiation</option>
            <option value="WON">Won</option>
          </select>
          <select
            value={priorityF}
            onChange={(e) => setPriorityF(e.target.value)}
            className="h-9 px-2 rounded border border-border text-body-sm"
          >
            <option value="ALL">All Priorities</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
          <select
            value={aiF}
            onChange={(e) => setAiF(e.target.value)}
            className="h-9 px-2 rounded border border-border text-body-sm"
          >
            <option value="ALL">All AI Status</option>
            <option value="QUALIFIED">Qualified</option>
            <option value="NEEDS_REVIEW">Needs Review</option>
            <option value="UNQUALIFIED">Unqualified</option>
          </select>
        </section>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={dataState}
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-gutter-lg"
          >
            {dataState === 'loading' ? (
              <div className="p-gutter-xl bg-pure-white border border-border rounded-lg flex flex-col gap-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-gutter-md">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <SkeletonShimmer key={i} className="h-24 rounded-lg" />
                  ))}
                </div>
                <SkeletonShimmer className="h-52 rounded-lg" />
              </div>
            ) : dataState === 'error' ? (
              <div className="p-gutter-xl bg-pure-white border border-error rounded-lg text-center">
                <p className="text-error">Analytics query timed out. Please retry.</p>
                <button
                  type="button"
                  onClick={() => setDataState('ready')}
                  className="mt-3 h-9 px-4 rounded bg-royal-blue text-on-royal-blue"
                >
                  Retry
                </button>
              </div>
            ) : dataState === 'empty' ? (
              <div className="p-gutter-xl bg-pure-white border border-border rounded-lg text-center">
                <p className="text-slate-gray">No analytics records match your filter criteria.</p>
              </div>
            ) : (
              <>
                {/* 6 KPI CARDS */}
                <StaggerContainer fast className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-gutter-md">
                  {[
                    { label: 'Total Inquiries', val: filteredLeads.length, delta: '+18%' },
                    { label: 'AI Qualified', val: qualifiedCount, delta: '+24%' },
                    { label: 'Pipeline AED', val: `${totalPipelineM}M`, delta: '+14%' },
                    { label: 'Avg AI Score', val: `${avgScore}/100`, delta: '+6 pts' },
                    { label: 'Median Reply', val: '11s', delta: '-4s' },
                    {
                      label: 'Follow-ups Done',
                      val: followUps.filter((f) => f.status === 'COMPLETED').length,
                      delta: '+12%',
                    },
                  ].map((k) => (
                    <StaggerItem
                      key={k.label}
                      className="p-gutter-md bg-pure-white border border-border rounded-lg flex flex-col gap-1"
                    >
                      <span className="text-body-sm text-slate-gray">{k.label}</span>
                      <div className="font-headline text-title-lg text-midnight tabular-nums">
                        {k.val}
                      </div>
                      {comparePeriod && (
                        <span className="font-mono text-label-sm text-on-success-tint">
                          {k.delta} vs prior
                        </span>
                      )}
                    </StaggerItem>
                  ))}
                </StaggerContainer>

            {/* ACQUISITION CHART + CONVERSION FUNNEL */}
            <section className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg">
              <div className="xl:col-span-7 bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-headline text-title-lg text-midnight">
                      Lead Acquisition Trend
                    </h2>
                    <span className="text-body-sm text-slate-gray">
                      Click any bar to explore matching records
                    </span>
                  </div>
                  <div className="flex gap-1 bg-cloud-white p-1 rounded border border-border">
                    {(['Daily', 'Weekly', 'Monthly'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGranularity(g)}
                        className={`relative px-3 py-1 rounded text-label-sm transition-colors ${
                          granularity === g
                            ? 'text-deep-navy'
                            : 'text-slate-gray hover:text-midnight'
                        }`}
                      >
                        {granularity === g && (
                          <motion.span
                            layoutId="reports-granularity-pill"
                            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                            className="absolute inset-0 rounded bg-pure-white shadow-sm"
                          />
                        )}
                        <span className="relative z-10">{g}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-6 gap-gutter-md items-end h-48 pt-6 border-b border-border pb-2">
                  {trendBars.slice(0, 6).map((b, idx) => {
                    const max = Math.max(...trendBars.map((x) => x.val), 1);
                    const pct = Math.max(12, Math.round((b.val / max) * 100));
                    return (
                      <button
                        key={`${granularity}-${b.label}`}
                        type="button"
                        onClick={() => openDrilldown(`${granularity} · ${b.label}`)}
                        className="flex flex-col items-center gap-2 h-full justify-end group"
                      >
                        <span className="font-mono text-label-sm text-slate-gray group-hover:text-royal-blue">
                          {b.val}
                        </span>
                        <motion.div
                          className="w-full max-w-[42px] rounded-t bg-royal-blue group-hover:bg-electric-cyan transition-colors"
                          initial={prefersReduced ? { height: `${pct}%` } : { height: '0%' }}
                          animate={{ height: `${pct}%` }}
                          transition={{
                            duration: prefersReduced ? 0 : 0.45,
                            delay: prefersReduced ? 0 : idx * 0.04,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                        />
                        <span className="font-mono text-label-sm text-midnight">{b.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="xl:col-span-5 bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
                <h2 className="font-headline text-title-lg text-midnight">
                  Lead Conversion Funnel
                </h2>
                <div className="flex flex-col gap-3">
                  {[
                    { stage: 'Captured Inquiries', count: filteredLeads.length, pct: 100 },
                    {
                      stage: 'AI Qualified (75+)',
                      count: qualifiedCount,
                      pct: Math.round(
                        (qualifiedCount / Math.max(1, filteredLeads.length)) * 100,
                      ),
                    },
                    {
                      stage: 'Viewing / Negotiation',
                      count: filteredLeads.filter((l) =>
                        ['VIEWING_SCHEDULED', 'NEGOTIATION', 'WON'].includes(l.status),
                      ).length,
                      pct: 48,
                    },
                    {
                      stage: 'Closed Won Deals',
                      count: filteredLeads.filter((l) => l.status === 'WON').length,
                      pct: 22,
                    },
                  ].map((f, idx) => (
                    <div key={f.stage} className="flex flex-col gap-1">
                      <div className="flex justify-between text-body-sm">
                        <span className="text-midnight">{f.stage}</span>
                        <span className="font-mono text-royal-blue">
                          {f.count} ({f.pct}%)
                        </span>
                      </div>
                      <div className="h-3 rounded-full bg-cloud-white overflow-hidden">
                        <motion.div
                          className="h-full bg-deep-navy rounded-full"
                          initial={prefersReduced ? { width: `${Math.max(8, f.pct)}%` } : { width: '0%' }}
                          animate={{ width: `${Math.max(8, f.pct)}%` }}
                          transition={{
                            duration: prefersReduced ? 0 : 0.52,
                            delay: prefersReduced ? 0 : idx * 0.05,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* AI QUALIFICATION ANALYTICS */}
            <section className="bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
              <h2 className="font-headline text-title-lg text-midnight">
                AI Qualification Analytics
              </h2>
              <StaggerContainer fast className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md">
                {[
                  ['Auto-Qualification Rate', '78.4%'],
                  ['Median First Reply', '11 sec'],
                  ['Cash Buyers Identified', '44%'],
                  ['Manager Override Rate', '4.2%'],
                  ['PDPL Opt-in Rate', '96.5%'],
                ].map(([lbl, v]) => (
                  <StaggerItem
                    key={lbl}
                    className="p-gutter-md rounded bg-cloud-white border border-border"
                  >
                    <div className="text-body-sm text-slate-gray">{lbl}</div>
                    <div className="font-headline text-title-lg text-royal-blue mt-1">{v}</div>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </section>

            {/* AGENT PERFORMANCE TABLE */}
            <section className="bg-pure-white border border-border rounded-lg overflow-hidden">
              <div className="p-gutter-lg border-b border-border flex flex-wrap items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-title-lg text-midnight">
                  Advisor Performance Scorecard
                </h2>
                <div className="flex gap-2">
                  <input
                    type="search"
                    value={agentSearch}
                    onChange={(e) => setAgentSearch(e.target.value)}
                    placeholder="Filter advisors..."
                    className="h-9 px-3 rounded border border-border bg-cloud-white text-body-sm"
                  />
                  <select
                    value={agentSort}
                    onChange={(e) =>
                      setAgentSort(e.target.value as 'conversionRate' | 'activeLeads')
                    }
                    className="h-9 px-2 rounded border border-border text-body-sm"
                  >
                    <option value="conversionRate">Sort: Conversion Rate</option>
                    <option value="activeLeads">Sort: Active Leads</option>
                  </select>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-cloud-white border-b border-border">
                    <tr>
                      <th className="py-2 px-4 text-label-md text-deep-navy">Advisor</th>
                      <th className="py-2 px-4 text-label-md text-deep-navy">Team</th>
                      <th className="py-2 px-4 text-label-md text-deep-navy">Active Leads</th>
                      <th className="py-2 px-4 text-label-md text-deep-navy">Avg Response</th>
                      <th className="py-2 px-4 text-label-md text-deep-navy">Conv. Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {agents
                      .filter((a) =>
                        a.name.toLowerCase().includes(agentSearch.toLowerCase()),
                      )
                      .sort((a, b) => b[agentSort] - a[agentSort])
                      .map((a) => (
                        <tr key={a.id} className="hover:bg-cloud-white">
                          <td className="py-2 px-4 font-medium text-midnight">{a.name}</td>
                          <td className="py-2 px-4 text-body-sm text-slate-gray">{a.team}</td>
                          <td className="py-2 px-4 font-mono text-mono-md">
                            {a.activeLeads}/{a.maxLeads}
                          </td>
                          <td className="py-2 px-4 font-mono text-body-sm">
                            {a.avgResponseTime}
                          </td>
                          <td className="py-2 px-4 font-mono text-royal-blue">
                            {a.conversionRate}%
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* RECORD EXPLORER DRILLDOWN DRAWER */}
      <AnimatedDrawer
        open={Boolean(drilldownLabel)}
        onClose={() => setDrilldownLabel(null)}
        widthClass="max-w-md"
        panelClassName="bg-pure-white h-full border-border p-gutter-lg flex flex-col gap-gutter-md shadow-2xl overflow-y-auto"
        ariaLabel={drilldownLabel ? `Record Explorer: ${drilldownLabel}` : 'Record Explorer'}
      >
        {drilldownLabel && (
          <>
            <div className="flex items-center justify-between border-b border-border pb-2">
              <div>
                <span className="font-mono text-label-sm text-royal-blue">RECORD EXPLORER</span>
                <h3 className="font-headline text-title-lg text-midnight">{drilldownLabel}</h3>
              </div>
              <button type="button" onClick={() => setDrilldownLabel(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="divide-y divide-border">
              {drilldownLeads.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    setDrilldownLabel(null);
                    navigate('lead-details', l.id);
                  }}
                  className="w-full py-3 flex items-center justify-between text-left hover:bg-cloud-white px-2 rounded"
                >
                  <div>
                    <div className="font-medium text-midnight">{l.name}</div>
                    <div className="text-body-sm text-slate-gray">
                      {l.area} · {l.source}
                    </div>
                  </div>
                  <span className="font-mono text-royal-blue">{l.score}/100</span>
                </button>
              ))}
            </div>
          </>
        )}
      </AnimatedDrawer>
    </AgencyShell>
  );
};
