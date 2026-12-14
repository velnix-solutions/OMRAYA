import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AgencyShell } from '../../../components/Shell/AgencyShell';
import { AnimatedDrawer } from '../../../components/motion/AnimatedDrawer';
import { AnimatedModal } from '../../../components/motion/AnimatedModal';
import { AnimatedNumber } from '../../../components/motion/AnimatedNumber';
import { StaggerContainer, StaggerItem } from '../../../components/motion/StaggerContainer';
import { useApp } from '../../../context/AppContext';
import type { Agent, AgentStatus } from '../../../types';

export const AgentManagementPage: React.FC = () => {
  const { activeRole, agents, setAgents, leads, apiFetch, showToast, downloadCsv, navigate } =
    useApp();

  const [tab, setTab] = useState<'directory' | 'workload'>('directory');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [inviteOpen, setInviteOpen] = useState(false);
  const [profileTarget, setProfileTarget] = useState<Agent | null>(null);
  const [editTarget, setEditTarget] = useState<Agent | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<Agent | null>(null);

  const [inviteForm, setInviteForm] = useState({
    name: '',
    email: '',
    phone: '+971 50 ',
    team: 'Luxury Waterfront',
    reraNumber: 'BRN-',
    maxLeads: 14,
  });

  const isAgentRestricted = activeRole === 'REAL_ESTATE_AGENT';
  const prefersReduced = useReducedMotion();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return agents.filter((a) => {
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      if (
        q &&
        !a.name.toLowerCase().includes(q) &&
        !a.team.toLowerCase().includes(q) &&
        !a.areas.some((ar) => ar.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [agents, search, statusFilter]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ agent: Agent }>('/api/agents', {
        method: 'POST',
        body: JSON.stringify(inviteForm),
      });
      setAgents((prev) => [...prev, res.agent]);
      setInviteOpen(false);
      showToast(`Invited ${res.agent.name} to brokerage directory.`, 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    try {
      const res = await apiFetch<{ agent: Agent }>(`/api/agents/${editTarget.id}`, {
        method: 'PATCH',
        body: JSON.stringify(editTarget),
      });
      setAgents((prev) => prev.map((a) => (a.id === res.agent.id ? res.agent : a)));
      setEditTarget(null);
      showToast(`Updated advisor ${res.agent.name}.`, 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleToggleDeactivate = async () => {
    if (!deactivateTarget) return;
    const nextStatus: AgentStatus =
      deactivateTarget.status === 'INACTIVE' ? 'ACTIVE' : 'INACTIVE';
    try {
      const res = await apiFetch<{ agent: Agent }>(`/api/agents/${deactivateTarget.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setAgents((prev) => prev.map((a) => (a.id === res.agent.id ? res.agent : a)));
      setDeactivateTarget(null);
      showToast(`Advisor status changed to ${nextStatus}.`, 'info');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <AgencyShell breadcrumb="Agent Management">
      <div className="max-w-[1440px] mx-auto flex flex-col gap-gutter-lg">
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-md text-midnight">Agent Management</h1>
            <p className="font-body text-body-md text-slate-gray">
              Manage licensed RERA advisors, community territories, conversion metrics, and lead
              capacity.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  'omraya-agents.csv',
                  ['Name', 'Email', 'RERA BRN', 'Team', 'Active Leads', 'Max', 'Status'],
                  filtered.map((a) => [
                    a.name,
                    a.email,
                    a.reraNumber,
                    a.team,
                    a.activeLeads,
                    a.maxLeads,
                    a.status,
                  ]),
                )
              }
              className="h-10 px-gutter-md rounded border border-border bg-pure-white text-label-md text-deep-navy"
            >
              Export CSV
            </button>
            <button
              type="button"
              disabled={isAgentRestricted}
              onClick={() => setInviteOpen(true)}
              className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue text-label-md hover:bg-royal-blue-hover disabled:opacity-50"
            >
              + Invite Agent
            </button>
          </div>
        </section>

        {isAgentRestricted && (
          <div className="p-gutter-md rounded bg-warning-tint text-on-warning-tint text-body-sm">
            Read-only directory view for Real Estate Agent accounts. Switch to Sales Manager or
            Agency Admin to invite or edit team members.
          </div>
        )}

        {/* 4 SUMMARY CARDS */}
        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
          {[
            { label: 'Total Advisors', val: agents.length, decimals: 0, suffix: '' },
            {
              label: 'Active On Duty',
              val: agents.filter((a) => a.status === 'ACTIVE').length,
              decimals: 0,
              suffix: '',
            },
            {
              label: 'Total Active Leads',
              val: agents.reduce((s, a) => s + a.activeLeads, 0),
              decimals: 0,
              suffix: '',
            },
            {
              label: 'Avg Conversion Rate',
              val: agents.reduce((s, a) => s + a.conversionRate, 0) / Math.max(1, agents.length),
              decimals: 1,
              suffix: '%',
            },
          ].map((c) => (
            <StaggerItem
              key={c.label}
              className="p-gutter-lg bg-pure-white border border-border rounded-lg shadow-sm"
            >
              <span className="text-label-md text-slate-gray">{c.label}</span>
              <div className="font-headline text-headline-md text-midnight tabular-nums mt-1">
                <AnimatedNumber value={c.val} decimals={c.decimals} suffix={c.suffix} />
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* TABS & FILTERS */}
        <div className="bg-pure-white border border-border rounded-lg p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('directory')}
              className={`relative h-9 px-gutter-md rounded text-label-md transition-colors ${
                tab === 'directory'
                  ? 'text-on-deep-navy'
                  : 'bg-cloud-white text-slate-gray hover:text-midnight'
              }`}
            >
              {tab === 'directory' && (
                <motion.span
                  layoutId="agent-tab-pill"
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 rounded bg-deep-navy"
                />
              )}
              <span className="relative z-10">Agent Directory</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('workload')}
              className={`relative h-9 px-gutter-md rounded text-label-md transition-colors ${
                tab === 'workload'
                  ? 'text-on-deep-navy'
                  : 'bg-cloud-white text-slate-gray hover:text-midnight'
              }`}
            >
              {tab === 'workload' && (
                <motion.span
                  layoutId="agent-tab-pill"
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 rounded bg-deep-navy"
                />
              )}
              <span className="relative z-10">Teams &amp; Workload</span>
            </button>
          </div>
          <div className="flex gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search advisor, team, area..."
              className="h-9 px-3 rounded border border-border bg-cloud-white text-body-sm"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-2 rounded border border-border text-body-sm"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="BUSY">Busy</option>
              <option value="AWAY">Away</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {tab === 'directory' ? (
            <motion.div
              key="directory"
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              className="bg-pure-white border border-border rounded-lg overflow-x-auto"
            >
            <table className="w-full text-left border-collapse min-w-[860px]">
              <thead className="bg-cloud-white border-b border-border">
                <tr>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">
                    Advisor
                  </th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">Team</th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">
                    Territories
                  </th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">
                    Workload
                  </th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">
                    Conv. Rate
                  </th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">Status</th>
                  <th className="py-gutter-sm px-gutter-md text-right text-label-md text-deep-navy">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((a) => (
                  <tr key={a.id} className="hover:bg-cloud-white">
                    <td className="py-gutter-sm px-gutter-md">
                      <button
                        type="button"
                        onClick={() => setProfileTarget(a)}
                        className="font-body text-label-md text-royal-blue hover:underline"
                      >
                        {a.name}
                      </button>
                      <div className="font-mono text-label-sm text-slate-gray">
                        {a.reraNumber} · {a.email}
                      </div>
                    </td>
                    <td className="py-gutter-sm px-gutter-md text-body-sm">{a.team}</td>
                    <td className="py-gutter-sm px-gutter-md text-body-sm">
                      {a.areas.join(', ')}
                    </td>
                    <td className="py-gutter-sm px-gutter-md font-mono text-mono-md">
                      {a.activeLeads}/{a.maxLeads}
                    </td>
                    <td className="py-gutter-sm px-gutter-md font-mono text-mono-md">
                      {a.conversionRate}%
                    </td>
                    <td className="py-gutter-sm px-gutter-md">
                      <span
                        className={`px-2 py-0.5 rounded-full font-mono text-label-sm ${
                          a.status === 'ACTIVE'
                            ? 'bg-success-tint text-on-success-tint'
                            : a.status === 'INACTIVE'
                              ? 'bg-error/10 text-error'
                              : 'bg-warning-tint text-on-warning-tint'
                        }`}
                      >
                        {a.status}
                      </span>
                    </td>
                    <td className="py-gutter-sm px-gutter-md text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => setProfileTarget(a)}
                        className="h-8 px-2 rounded border border-border text-label-sm"
                      >
                        Profile
                      </button>
                      <button
                        type="button"
                        disabled={isAgentRestricted}
                        onClick={() => setEditTarget(a)}
                        className="h-8 px-2 rounded border border-border text-label-sm disabled:opacity-40"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={isAgentRestricted}
                        onClick={() => setDeactivateTarget(a)}
                        className="h-8 px-2 rounded border border-border text-label-sm text-error disabled:opacity-40"
                      >
                        {a.status === 'INACTIVE' ? 'Activate' : 'Deactivate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </motion.div>
        ) : (
          <motion.div
            key="workload"
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md"
          >
            {Array.from(new Set(agents.map((a) => a.team))).map((team) => {
              const members = agents.filter((a) => a.team === team);
              return (
                <div
                  key={team}
                  className="p-gutter-lg bg-pure-white border border-border rounded-lg flex flex-col gap-gutter-md"
                >
                  <div className="flex justify-between items-center border-b border-border pb-2">
                    <h3 className="font-headline text-title-md text-midnight">{team}</h3>
                    <span className="font-mono text-label-sm text-royal-blue">
                      {members.length} Advisors
                    </span>
                  </div>
                  <div className="flex flex-col gap-3">
                    {members.map((m) => {
                      const pct = Math.min(
                        100,
                        Math.round((m.activeLeads / Math.max(1, m.maxLeads)) * 100),
                      );
                      return (
                        <div key={m.id} className="flex flex-col gap-1">
                          <div className="flex justify-between text-body-sm">
                            <span className="text-midnight">{m.name}</span>
                            <span className="font-mono text-slate-gray">
                              {m.activeLeads}/{m.maxLeads}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-cloud-white overflow-hidden">
                            <motion.div
                              className="h-full bg-royal-blue rounded-full"
                              initial={prefersReduced ? { width: `${pct}%` } : { width: '0%' }}
                              animate={{ width: `${pct}%` }}
                              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </motion.div>
        )}
        </AnimatePresence>
      </div>

      {/* INVITE AGENT DRAWER */}
      <AnimatedDrawer
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        widthClass="max-w-md"
        panelClassName="bg-pure-white h-full border-border p-gutter-lg shadow-2xl overflow-y-auto"
        ariaLabel="Invite Advisor"
      >
        <form onSubmit={handleInvite} className="h-full flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h3 className="font-headline text-title-lg text-midnight">Invite Advisor</h3>
              <button type="button" onClick={() => setInviteOpen(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <input
              required
              placeholder="Full Name *"
              value={inviteForm.name}
              onChange={(e) => setInviteForm((f) => ({ ...f, name: e.target.value }))}
              className="h-10 px-3 rounded border border-border"
            />
            <input
              required
              type="email"
              placeholder="Work Email *"
              value={inviteForm.email}
              onChange={(e) => setInviteForm((f) => ({ ...f, email: e.target.value }))}
              className="h-10 px-3 rounded border border-border"
            />
            <input
              placeholder="Phone"
              value={inviteForm.phone}
              onChange={(e) => setInviteForm((f) => ({ ...f, phone: e.target.value }))}
              className="h-10 px-3 rounded border border-border"
            />
            <input
              placeholder="RERA BRN"
              value={inviteForm.reraNumber}
              onChange={(e) => setInviteForm((f) => ({ ...f, reraNumber: e.target.value }))}
              className="h-10 px-3 rounded border border-border"
            />
            <select
              value={inviteForm.team}
              onChange={(e) => setInviteForm((f) => ({ ...f, team: e.target.value }))}
              className="h-10 px-3 rounded border border-border"
            >
              <option>Luxury Waterfront</option>
              <option>Downtown &amp; DIFC</option>
              <option>Creek &amp; Emerging</option>
            </select>
          </div>
          <button
            type="submit"
            className="h-11 rounded bg-royal-blue text-on-royal-blue font-body text-label-md"
          >
            Send Invitation
          </button>
        </form>
      </AnimatedDrawer>

      {/* AGENT PROFILE DETAILS DRAWER */}
      <AnimatedDrawer
        open={Boolean(profileTarget)}
        onClose={() => setProfileTarget(null)}
        widthClass="max-w-lg"
        panelClassName="bg-pure-white h-full border-border p-gutter-lg flex flex-col gap-gutter-md overflow-y-auto shadow-2xl"
        ariaLabel={profileTarget ? `Profile for ${profileTarget.name}` : 'Advisor Profile'}
      >
        {profileTarget && (
          <>
            <div className="flex items-center justify-between border-b border-border pb-2">
              <div>
                <h3 className="font-headline text-title-lg text-midnight">{profileTarget.name}</h3>
                <span className="font-mono text-label-sm text-royal-blue">
                  {profileTarget.reraNumber} · {profileTarget.team}
                </span>
              </div>
              <button type="button" onClick={() => setProfileTarget(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="p-3 rounded bg-cloud-white border border-border">
                <div className="text-body-sm text-slate-gray">Active</div>
                <div className="font-headline text-title-md">
                  {profileTarget.activeLeads}/{profileTarget.maxLeads}
                </div>
              </div>
              <div className="p-3 rounded bg-cloud-white border border-border">
                <div className="text-body-sm text-slate-gray">Conv. Rate</div>
                <div className="font-headline text-title-md">{profileTarget.conversionRate}%</div>
              </div>
              <div className="p-3 rounded bg-cloud-white border border-border">
                <div className="text-body-sm text-slate-gray">Avg Reply</div>
                <div className="font-headline text-title-md">{profileTarget.avgResponseTime}</div>
              </div>
            </div>
            <div>
              <h4 className="font-headline text-title-md text-midnight mb-2">
                Assigned Leads ({leads.filter((l) => l.agentId === profileTarget.id).length})
              </h4>
              <div className="divide-y divide-border border border-border rounded">
                {leads
                  .filter((l) => l.agentId === profileTarget.id)
                  .map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => {
                        setProfileTarget(null);
                        navigate('lead-details', l.id);
                      }}
                      className="w-full p-3 flex items-center justify-between text-left hover:bg-cloud-white text-body-sm"
                    >
                      <span>
                        <strong>{l.name}</strong> · {l.area}
                      </span>
                      <span className="font-mono text-royal-blue">{l.budget}</span>
                    </button>
                  ))}
              </div>
            </div>
          </>
        )}
      </AnimatedDrawer>

      {/* EDIT AGENT DRAWER */}
      <AnimatedDrawer
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        widthClass="max-w-md"
        panelClassName="bg-pure-white h-full border-border p-gutter-lg shadow-2xl overflow-y-auto"
        ariaLabel="Edit Advisor"
      >
        {editTarget && (
          <form onSubmit={handleSaveEdit} className="h-full flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <h3 className="font-headline text-title-lg text-midnight">Edit Advisor</h3>
                <button type="button" onClick={() => setEditTarget(null)}>
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <input
                value={editTarget.name}
                onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })}
                className="h-10 px-3 rounded border border-border"
              />
              <input
                value={editTarget.team}
                onChange={(e) => setEditTarget({ ...editTarget, team: e.target.value })}
                className="h-10 px-3 rounded border border-border"
              />
              <input
                type="number"
                value={editTarget.maxLeads}
                onChange={(e) =>
                  setEditTarget({ ...editTarget, maxLeads: Number(e.target.value) })
                }
                className="h-10 px-3 rounded border border-border"
              />
              <select
                value={editTarget.status}
                onChange={(e) =>
                  setEditTarget({ ...editTarget, status: e.target.value as AgentStatus })
                }
                className="h-10 px-3 rounded border border-border"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="BUSY">BUSY</option>
                <option value="AWAY">AWAY</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </div>
            <button
              type="submit"
              className="h-11 rounded bg-royal-blue text-on-royal-blue font-body text-label-md"
            >
              Save Advisor Changes
            </button>
          </form>
        )}
      </AnimatedDrawer>

      {/* DEACTIVATE CONFIRM MODAL */}
      <AnimatedModal
        open={Boolean(deactivateTarget)}
        onClose={() => setDeactivateTarget(null)}
        maxWidthClass="max-w-sm"
        panelClassName="bg-pure-white rounded-lg border border-border p-gutter-lg flex flex-col gap-gutter-md shadow-2xl"
        ariaLabel="Confirm Advisor Status Change"
      >
        {deactivateTarget && (
          <>
            <h3 className="font-headline text-title-md text-midnight">
              {deactivateTarget.status === 'INACTIVE' ? 'Reactivate' : 'Deactivate'}{' '}
              {deactivateTarget.name}?
            </h3>
            <p className="text-body-sm text-slate-gray">
              Inactive advisors are excluded from Auto-Assign lead routing.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeactivateTarget(null)}
                className="h-9 px-4 rounded border border-border"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleToggleDeactivate}
                className="h-9 px-4 rounded bg-error text-on-error"
              >
                Confirm
              </button>
            </div>
          </>
        )}
      </AnimatedModal>
    </AgencyShell>
  );
};
