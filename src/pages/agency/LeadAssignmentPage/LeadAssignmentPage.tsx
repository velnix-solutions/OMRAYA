import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AgencyShell } from '../../../components/Shell/AgencyShell';
import { AnimatedDrawer } from '../../../components/motion/AnimatedDrawer';
import { AnimatedModal } from '../../../components/motion/AnimatedModal';
import { AnimatedNumber } from '../../../components/motion/AnimatedNumber';
import { SkeletonShimmer } from '../../../components/motion/SkeletonShimmer';
import { StaggerContainer, StaggerItem } from '../../../components/motion/StaggerContainer';
import { useApp } from '../../../context/AppContext';
import type { Agent, AssignmentRecord, Lead } from '../../../types';

export const LeadAssignmentPage: React.FC = () => {
  const {
    activeRole,
    leads,
    setLeads,
    agents,
    setAgents,
    assignments,
    setAssignments,
    apiFetch,
    showToast,
    navigate,
  } = useApp();

  const [tab, setTab] = useState<'queue' | 'history'>('queue');
  const [dataState, setDataState] = useState<'ready' | 'loading' | 'empty' | 'error'>('ready');
  const [filterMode, setFilterMode] = useState<'UNASSIGNED' | 'ALL'>('UNASSIGNED');
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);

  const [assignDrawerLeads, setAssignDrawerLeads] = useState<Lead[]>([]);
  const [agentSearch, setAgentSearch] = useState('');
  const [assignReason, setAssignReason] = useState('Community & specialty match');

  const [autoAssignOpen, setAutoAssignOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [rules, setRules] = useState({
    matchLocation: true,
    matchPropertyType: true,
    balanceWorkload: true,
    maxPerAgent: 14,
  });

  const isReadOnlyAgent = activeRole === 'REAL_ESTATE_AGENT';
  const prefersReduced = useReducedMotion();

  const queueLeads = useMemo(() => {
    return leads.filter((l) => (filterMode === 'UNASSIGNED' ? !l.agentId : true));
  }, [leads, filterMode]);

  const unassignedCount = leads.filter((l) => !l.agentId).length;
  const availableAgents = agents.filter((a) => a.status === 'ACTIVE');

  const autoAssignPlan = useMemo(() => {
    const unassigned = leads.filter((l) => !l.agentId);
    const localLoad = new Map(agents.map((a) => [a.id, a.activeLeads]));
    return unassigned.map((lead) => {
      const candidates = agents
        .filter((a) => a.status === 'ACTIVE')
        .filter((a) => !rules.balanceWorkload || (localLoad.get(a.id) ?? 0) < rules.maxPerAgent)
        .sort((a, b) => {
          let scoreA = 0;
          let scoreB = 0;
          if (rules.matchLocation) {
            if (a.areas.includes(lead.area)) scoreA += 10;
            if (b.areas.includes(lead.area)) scoreB += 10;
          }
          if (rules.matchPropertyType) {
            if (a.specialties.includes(lead.propertyType)) scoreA += 6;
            if (b.specialties.includes(lead.propertyType)) scoreB += 6;
          }
          scoreA -= (localLoad.get(a.id) ?? 0) * 0.5;
          scoreB -= (localLoad.get(b.id) ?? 0) * 0.5;
          return scoreB - scoreA;
        });
      const picked = candidates[0] || agents[0];
      if (picked) {
        localLoad.set(picked.id, (localLoad.get(picked.id) ?? 0) + 1);
      }
      return { lead, agent: picked };
    });
  }, [leads, agents, rules]);

  const executeBatchAssign = async (
    pairs: Array<{ leadId: string; agentId: string }>,
    method: AssignmentRecord['method'],
    reason: string,
  ) => {
    try {
      const res = await apiFetch<{
        leads: Lead[];
        agents: Agent[];
        assignments: AssignmentRecord[];
      }>('/api/assignments/batch', {
        method: 'POST',
        body: JSON.stringify({ assignments: pairs, method, reason }),
      });
      setLeads(res.leads);
      setAgents(res.agents);
      setAssignments(res.assignments);
      setSelectedLeadIds([]);
      setAssignDrawerLeads([]);
      setAutoAssignOpen(false);
      showToast(`Assigned ${pairs.length} lead(s) successfully.`, 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <AgencyShell breadcrumb="Lead Assignment">
      <div className="max-w-[1440px] mx-auto flex flex-col gap-gutter-lg">
        {/* HEADER */}
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-md text-midnight">Lead Assignment</h1>
            <p className="font-body text-body-md text-slate-gray">
              Route incoming Dubai inquiries by community expertise, property type, and advisor
              capacity.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <select
              aria-label="Preview data state"
              value={dataState}
              onChange={(e) =>
                setDataState(e.target.value as 'ready' | 'loading' | 'empty' | 'error')
              }
              className="h-10 px-gutter-sm rounded border border-border bg-pure-white text-body-sm"
            >
              <option value="ready">State: Ready</option>
              <option value="loading">State: Loading</option>
              <option value="empty">State: Empty</option>
              <option value="error">State: Error</option>
            </select>
            <button
              type="button"
              disabled={isReadOnlyAgent}
              onClick={() => setRulesOpen(true)}
              className="h-10 px-gutter-md rounded border border-border bg-pure-white text-label-md text-deep-navy disabled:opacity-50"
            >
              Routing Rules
            </button>
            <button
              type="button"
              disabled={isReadOnlyAgent || unassignedCount === 0}
              onClick={() => setAutoAssignOpen(true)}
              className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue text-label-md hover:bg-royal-blue-hover disabled:opacity-50"
            >
              Auto-Assign ({unassignedCount})
            </button>
          </div>
        </section>

        {isReadOnlyAgent && (
          <div className="p-gutter-md rounded-md bg-warning-tint border border-border text-on-warning-tint text-body-sm flex items-center gap-2">
            <span className="material-symbols-outlined text-title-md">lock</span>
            <span>
              View-only mode for Real Estate Agent role. Only Sales Managers and Agency Admins can
              reassign leads.
            </span>
          </div>
        )}

        {/* 4 SUMMARY CARDS */}
        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
          {[
            { label: 'Unassigned Queue', val: unassignedCount, suffix: '', sub: 'Awaiting routing' },
            {
              label: 'Available Advisors',
              val: availableAgents.length,
              suffix: '',
              sub: 'Active & within capacity',
            },
            {
              label: 'Avg Workload',
              val: Math.round(
                agents.reduce((s, a) => s + a.activeLeads, 0) / Math.max(1, agents.length),
              ),
              suffix: ' leads',
              sub: 'Per brokerage advisor',
            },
            {
              label: 'Audit Events',
              val: assignments.length,
              suffix: '',
              sub: 'Recorded routing actions',
            },
          ].map((c) => (
            <StaggerItem
              key={c.label}
              className="p-gutter-lg bg-pure-white border border-border rounded-lg shadow-sm"
            >
              <span className="text-label-md text-slate-gray">{c.label}</span>
              <div className="font-headline text-headline-md text-midnight tabular-nums mt-1">
                <AnimatedNumber value={c.val} suffix={c.suffix} />
              </div>
              <span className="text-body-sm text-slate-gray">{c.sub}</span>
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* TABS */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-border pb-gutter-sm">
          <div className="flex gap-gutter-xs">
            <button
              type="button"
              onClick={() => setTab('queue')}
              className={`relative h-10 px-gutter-md rounded font-body text-label-md transition-colors ${
                tab === 'queue'
                  ? 'text-on-deep-navy'
                  : 'bg-pure-white border border-border text-slate-gray hover:text-midnight'
              }`}
            >
              {tab === 'queue' && (
                <motion.span
                  layoutId="assignment-tab-pill"
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 rounded bg-deep-navy"
                />
              )}
              <span className="relative z-10">Assignment Queue ({queueLeads.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`relative h-10 px-gutter-md rounded font-body text-label-md transition-colors ${
                tab === 'history'
                  ? 'text-on-deep-navy'
                  : 'bg-pure-white border border-border text-slate-gray hover:text-midnight'
              }`}
            >
              {tab === 'history' && (
                <motion.span
                  layoutId="assignment-tab-pill"
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 rounded bg-deep-navy"
                />
              )}
              <span className="relative z-10">Assignment Audit History ({assignments.length})</span>
            </button>
          </div>

          {tab === 'queue' && (
            <div className="flex items-center gap-gutter-sm">
              <select
                value={filterMode}
                onChange={(e) => setFilterMode(e.target.value as 'UNASSIGNED' | 'ALL')}
                className="h-9 px-gutter-sm rounded border border-border bg-pure-white text-body-sm"
              >
                <option value="UNASSIGNED">Unassigned Only</option>
                <option value="ALL">All Leads (Assign / Reassign)</option>
              </select>
              {selectedLeadIds.length > 0 && !isReadOnlyAgent && (
                <button
                  type="button"
                  onClick={() =>
                    setAssignDrawerLeads(leads.filter((l) => selectedLeadIds.includes(l.id)))
                  }
                  className="h-9 px-gutter-md rounded bg-royal-blue text-on-royal-blue text-label-sm"
                >
                  Assign Selected ({selectedLeadIds.length})
                </button>
              )}
            </div>
          )}
        </div>

        {/* BODY BY DATA STATE */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${dataState}-${tab}`}
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
          >
            {dataState === 'loading' ? (
              <div className="p-gutter-xl bg-pure-white border border-border rounded-lg flex flex-col gap-3">
                <SkeletonShimmer className="h-5 w-1/3 rounded" />
                <SkeletonShimmer count={4} className="flex flex-col gap-3" itemClassName="h-12 rounded" />
              </div>
            ) : dataState === 'error' ? (
          <div className="p-gutter-xl bg-pure-white border border-error rounded-lg text-center flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-headline-md text-error">error</span>
            <p className="text-body-md text-midnight">Unable to synchronize assignment queue.</p>
            <button
              type="button"
              onClick={() => setDataState('ready')}
              className="h-10 px-gutter-md rounded bg-royal-blue text-on-royal-blue text-label-md"
            >
              Retry Connection
            </button>
          </div>
        ) : dataState === 'empty' ? (
          <div className="p-gutter-xl bg-pure-white border border-border rounded-lg text-center flex flex-col items-center gap-2">
            <span className="material-symbols-outlined text-headline-md text-success">
              task_alt
            </span>
            <h3 className="font-headline text-title-md text-midnight">All leads are assigned</h3>
            <p className="text-body-sm text-slate-gray">
              Zero unassigned inquiries remain in the brokerage queue.
            </p>
          </div>
        ) : tab === 'queue' ? (
          <div className="bg-pure-white border border-border rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead className="bg-cloud-white border-b border-border">
                <tr>
                  <th className="py-gutter-sm px-gutter-md w-10">
                    <input
                      type="checkbox"
                      disabled={isReadOnlyAgent}
                      checked={
                        queueLeads.length > 0 &&
                        queueLeads.every((l) => selectedLeadIds.includes(l.id))
                      }
                      onChange={() =>
                        setSelectedLeadIds(
                          queueLeads.every((l) => selectedLeadIds.includes(l.id))
                            ? []
                            : queueLeads.map((l) => l.id),
                        )
                      }
                    />
                  </th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">Lead</th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">
                    Community &amp; Type
                  </th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">Budget</th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">Score</th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">
                    Current Agent
                  </th>
                  <th className="py-gutter-sm px-gutter-md text-right text-label-md text-deep-navy">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {queueLeads.map((l) => (
                  <tr key={l.id} className="hover:bg-cloud-white">
                    <td className="py-gutter-sm px-gutter-md">
                      <input
                        type="checkbox"
                        disabled={isReadOnlyAgent}
                        checked={selectedLeadIds.includes(l.id)}
                        onChange={() =>
                          setSelectedLeadIds((prev) =>
                            prev.includes(l.id)
                              ? prev.filter((x) => x !== l.id)
                              : [...prev, l.id],
                          )
                        }
                      />
                    </td>
                    <td className="py-gutter-sm px-gutter-md">
                      <button
                        type="button"
                        onClick={() => navigate('lead-details', l.id)}
                        className="font-body text-label-md text-royal-blue hover:underline"
                      >
                        {l.name}
                      </button>
                      <div className="text-body-sm text-slate-gray">{l.source}</div>
                    </td>
                    <td className="py-gutter-sm px-gutter-md text-body-sm">
                      {l.area} · {l.propertyType}
                    </td>
                    <td className="py-gutter-sm px-gutter-md font-mono text-mono-md">{l.budget}</td>
                    <td className="py-gutter-sm px-gutter-md">
                      <span className="px-2 py-0.5 rounded-full bg-cyan-tint text-on-cyan-tint font-mono text-label-sm">
                        {l.score}/100
                      </span>
                    </td>
                    <td className="py-gutter-sm px-gutter-md text-body-sm">{l.agentName}</td>
                    <td className="py-gutter-sm px-gutter-md text-right">
                      <button
                        type="button"
                        disabled={isReadOnlyAgent}
                        onClick={() => setAssignDrawerLeads([l])}
                        className="h-8 px-gutter-sm rounded bg-royal-blue text-on-royal-blue text-label-sm disabled:opacity-50"
                      >
                        {l.agentId ? 'Reassign' : 'Assign Agent'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-pure-white border border-border rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead className="bg-cloud-white border-b border-border">
                <tr>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">Lead</th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">From</th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">To</th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">Method</th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">Reason</th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">
                    Timestamp
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {assignments.map((a) => (
                  <tr key={a.id}>
                    <td className="py-gutter-sm px-gutter-md font-body text-label-md text-midnight">
                      {a.leadName}
                    </td>
                    <td className="py-gutter-sm px-gutter-md text-body-sm text-slate-gray">
                      {a.fromAgent}
                    </td>
                    <td className="py-gutter-sm px-gutter-md text-body-sm font-medium text-midnight">
                      {a.toAgent}
                    </td>
                    <td className="py-gutter-sm px-gutter-md">
                      <span className="px-2 py-0.5 rounded-full bg-blue-tint text-on-blue-tint font-mono text-label-sm">
                        {a.method}
                      </span>
                    </td>
                    <td className="py-gutter-sm px-gutter-md text-body-sm text-slate-gray">
                      {a.reason}
                    </td>
                    <td className="py-gutter-sm px-gutter-md font-mono text-label-sm text-slate-gray">
                      {a.timestamp}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ASSIGN / REASSIGN DRAWER */}
      <AnimatedDrawer
        open={assignDrawerLeads.length > 0}
        onClose={() => setAssignDrawerLeads([])}
        widthClass="max-w-md"
        panelClassName="bg-pure-white h-full border-border p-gutter-lg flex flex-col gap-gutter-md overflow-y-auto shadow-2xl"
        ariaLabel="Assign Leads to Advisor"
      >
        <div className="flex items-center justify-between border-b border-border pb-2">
          <h3 className="font-headline text-title-lg text-midnight">
            Assign {assignDrawerLeads.length} Lead(s)
          </h3>
          <button type="button" onClick={() => setAssignDrawerLeads([])}>
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <input
          type="search"
          value={agentSearch}
          onChange={(e) => setAgentSearch(e.target.value)}
          placeholder="Filter advisors by name or Dubai area..."
          className="h-10 px-3 rounded border border-border bg-cloud-white text-body-sm"
        />
        <input
          value={assignReason}
          onChange={(e) => setAssignReason(e.target.value)}
          placeholder="Assignment audit note"
          className="h-10 px-3 rounded border border-border text-body-sm"
        />
        <div className="flex flex-col gap-gutter-sm">
          {agents
            .filter(
              (a) =>
                !agentSearch.trim() ||
                a.name.toLowerCase().includes(agentSearch.toLowerCase()) ||
                a.areas.some((ar) => ar.toLowerCase().includes(agentSearch.toLowerCase())),
            )
            .map((ag) => {
              const unavailable = ag.status !== 'ACTIVE' || ag.activeLeads >= ag.maxLeads;
              return (
                <div
                  key={ag.id}
                  className="p-gutter-md rounded border border-border bg-cloud-white flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-body text-label-md text-midnight">{ag.name}</div>
                      <div className="text-body-sm text-slate-gray">
                        {ag.areas.join(', ')}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full font-mono text-label-sm ${
                        ag.status === 'ACTIVE'
                          ? 'bg-success-tint text-on-success-tint'
                          : 'bg-warning-tint text-on-warning-tint'
                      }`}
                    >
                      {ag.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-body-sm">
                    <span className="font-mono">
                      Workload: {ag.activeLeads}/{ag.maxLeads}
                    </span>
                    <button
                      type="button"
                      disabled={unavailable}
                      onClick={() =>
                        void executeBatchAssign(
                          assignDrawerLeads.map((l) => ({ leadId: l.id, agentId: ag.id })),
                          assignDrawerLeads.some((l) => l.agentId) ? 'REASSIGN' : 'MANUAL',
                          assignReason,
                        )
                      }
                      className="h-8 px-3 rounded bg-royal-blue text-on-royal-blue text-label-sm disabled:opacity-40"
                    >
                      {unavailable ? 'Unavailable / Full' : 'Select Advisor'}
                    </button>
                  </div>
                </div>
              );
            })}
        </div>
      </AnimatedDrawer>

      {/* AUTO-ASSIGN PREVIEW MODAL */}
      <AnimatedModal
        open={autoAssignOpen}
        onClose={() => setAutoAssignOpen(false)}
        maxWidthClass="max-w-lg"
        panelClassName="bg-pure-white rounded-lg border border-border p-gutter-lg flex flex-col gap-gutter-md shadow-2xl"
        ariaLabel="Auto-Assign Preview"
      >
        <h3 className="font-headline text-title-lg text-midnight">
          Auto-Assign Preview ({autoAssignPlan.length} Unassigned)
        </h3>
        <div className="divide-y divide-border max-h-64 overflow-y-auto">
          {autoAssignPlan.map(({ lead, agent }) => (
            <div key={lead.id} className="py-2 flex items-center justify-between text-body-sm">
              <div>
                <div className="font-medium text-midnight">{lead.name}</div>
                <div className="text-slate-gray">
                  {lead.area} · {lead.propertyType}
                </div>
              </div>
              <span className="font-body text-label-md text-royal-blue">
                → {agent?.name || 'No match'}
              </span>
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setAutoAssignOpen(false)}
            className="h-10 px-4 rounded border border-border"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() =>
              void executeBatchAssign(
                autoAssignPlan
                  .filter((p) => p.agent)
                  .map((p) => ({ leadId: p.lead.id, agentId: p.agent.id })),
                'AUTO_RULE',
                'Auto-Assign engine match (Location + Specialty + Workload)',
              )
            }
            className="h-10 px-5 rounded bg-royal-blue text-on-royal-blue text-label-md"
          >
            Confirm Auto-Assign
          </button>
        </div>
      </AnimatedModal>

      {/* ROUTING RULES MODAL */}
      <AnimatedModal
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        maxWidthClass="max-w-md"
        panelClassName="bg-pure-white rounded-lg border border-border p-gutter-lg flex flex-col gap-gutter-md shadow-2xl"
        ariaLabel="Assignment Routing Rules"
      >
        <h3 className="font-headline text-title-lg text-midnight">Assignment Routing Rules</h3>
        <label className="flex items-center justify-between p-3 rounded bg-cloud-white border border-border">
          <span className="text-label-md">Match Dubai Community</span>
          <input
            type="checkbox"
            checked={rules.matchLocation}
            onChange={(e) => setRules((r) => ({ ...r, matchLocation: e.target.checked }))}
          />
        </label>
        <label className="flex items-center justify-between p-3 rounded bg-cloud-white border border-border">
          <span className="text-label-md">Match Property Type Specialty</span>
          <input
            type="checkbox"
            checked={rules.matchPropertyType}
            onChange={(e) =>
              setRules((r) => ({ ...r, matchPropertyType: e.target.checked }))
            }
          />
        </label>
        <label className="flex items-center justify-between p-3 rounded bg-cloud-white border border-border">
          <span className="text-label-md">Balance Workload (&le; {rules.maxPerAgent})</span>
          <input
            type="checkbox"
            checked={rules.balanceWorkload}
            onChange={(e) =>
              setRules((r) => ({ ...r, balanceWorkload: e.target.checked }))
            }
          />
        </label>
        <button
          type="button"
          onClick={() => {
            setRulesOpen(false);
            showToast('Routing rules updated.', 'success');
          }}
          className="h-10 rounded bg-royal-blue text-on-royal-blue text-label-md"
        >
          Save Rules
        </button>
      </AnimatedModal>
    </AgencyShell>
  );
};
