import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AgencyShell } from '../../../components/Shell/AgencyShell';
import { AnimatedDrawer } from '../../../components/motion/AnimatedDrawer';
import { AnimatedDropdown } from '../../../components/motion/AnimatedDropdown';
import { AnimatedNumber } from '../../../components/motion/AnimatedNumber';
import { StaggerContainer, StaggerItem } from '../../../components/motion/StaggerContainer';
import { useApp } from '../../../context/AppContext';
import type { FollowUp, FollowUpType, LeadPriority } from '../../../types';

export const FollowupManagementPage: React.FC = () => {
  const {
    activeRole,
    user,
    followUps,
    setFollowUps,
    leads,
    agents,
    apiFetch,
    showToast,
    downloadCsv,
    navigate,
  } = useApp();

  const [tab, setTab] = useState<'list' | 'calendar' | 'mine'>('list');
  const [calMode, setCalMode] = useState<'month' | 'week' | 'day'>('month');
  const [selectedDay, setSelectedDay] = useState('2026-12-14');
  const [remindersOpen, setRemindersOpen] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const [scheduleDrawerOpen, setScheduleDrawerOpen] = useState(false);
  const [detailTarget, setDetailTarget] = useState<FollowUp | null>(null);
  const [outcomeNote, setOutcomeNote] = useState('');
  const [scheduleNext, setScheduleNext] = useState(false);

  const [form, setForm] = useState({
    leadId: '',
    agentId: '',
    type: 'VIEWING' as FollowUpType,
    dueDate: '2026-12-15',
    dueTime: '11:00',
    priority: 'HIGH' as LeadPriority,
    notes: '',
  });

  const isAgentScoped = activeRole === 'REAL_ESTATE_AGENT';
  const prefersReduced = useReducedMotion();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return followUps.filter((f) => {
      if ((tab === 'mine' || isAgentScoped) && user && f.agentName !== user.name) return false;
      if (statusFilter !== 'ALL' && f.status !== statusFilter) return false;
      if (typeFilter !== 'ALL' && f.type !== typeFilter) return false;
      if (
        q &&
        !f.leadName.toLowerCase().includes(q) &&
        !f.agentName.toLowerCase().includes(q) &&
        !f.notes.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [followUps, tab, isAgentScoped, user, statusFilter, typeFilter, search]);

  const overdueCount = followUps.filter((f) => f.status === 'OVERDUE').length;
  const pendingCount = followUps.filter((f) => f.status === 'PENDING').length;
  const completedCount = followUps.filter((f) => f.status === 'COMPLETED').length;

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ followUp: FollowUp }>('/api/followups', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          leadId: form.leadId || leads[0]?.id,
          agentId: form.agentId || agents[0]?.id,
        }),
      });
      setFollowUps((prev) => [res.followUp, ...prev]);
      setScheduleDrawerOpen(false);
      showToast('Follow-up scheduled (Asia/Dubai GST).', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailTarget) return;
    try {
      const res = await apiFetch<{ followUp: FollowUp }>(`/api/followups/${detailTarget.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'COMPLETED',
          outcome: outcomeNote || 'Client contacted successfully.',
        }),
      });
      setFollowUps((prev) => prev.map((f) => (f.id === res.followUp.id ? res.followUp : f)));

      if (scheduleNext) {
        const nextRes = await apiFetch<{ followUp: FollowUp }>('/api/followups', {
          method: 'POST',
          body: JSON.stringify({
            leadId: detailTarget.leadId,
            agentId: detailTarget.agentId,
            type: 'CALL',
            dueDate: '2026-12-18',
            dueTime: '10:30',
            priority: detailTarget.priority,
            notes: `Follow-up after: ${outcomeNote || detailTarget.notes}`,
          }),
        });
        setFollowUps((prev) => [nextRes.followUp, ...prev]);
      }

      setDetailTarget(null);
      setOutcomeNote('');
      setScheduleNext(false);
      showToast('Follow-up outcome logged.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const decDays = Array.from({ length: 31 }, (_, i) => {
    const dayNum = i + 1;
    const iso = `2026-12-${String(dayNum).padStart(2, '0')}`;
    const items = filtered.filter((f) => f.dueDate === iso);
    return { dayNum, iso, items };
  });

  return (
    <AgencyShell breadcrumb="Follow-up Management">
      <div className="max-w-[1440px] mx-auto flex flex-col gap-gutter-lg">
        {/* HEADER */}
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
          <div>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <h1 className="font-headline text-headline-md text-midnight">
                Follow-up Management
              </h1>
              <span className="px-gutter-sm py-0.5 rounded-full bg-cloud-white border border-border font-mono text-label-sm text-slate-gray">
                Asia/Dubai (GST UTC+4)
              </span>
            </div>
            <p className="font-body text-body-md text-slate-gray">
              Track property viewings, WhatsApp callbacks, and SLA reminders across your team.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm relative">
            <button
              type="button"
              onClick={() => setRemindersOpen((v) => !v)}
              className="h-10 px-gutter-md rounded border border-border bg-pure-white text-label-md text-deep-navy inline-flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-title-md text-royal-blue">
                notifications_active
              </span>
              Reminders ({overdueCount + pendingCount})
            </button>
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  'omraya-followups.csv',
                  ['ID', 'Lead', 'Agent', 'Type', 'Date', 'Time', 'Status', 'Notes'],
                  filtered.map((f) => [
                    f.id,
                    f.leadName,
                    f.agentName,
                    f.type,
                    f.dueDate,
                    f.dueTime,
                    f.status,
                    f.notes,
                  ]),
                )
              }
              className="h-10 px-gutter-md rounded border border-border bg-pure-white text-label-md text-deep-navy"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => {
                setForm({
                  leadId: leads[0]?.id || '',
                  agentId: agents[0]?.id || '',
                  type: 'VIEWING',
                  dueDate: '2026-12-15',
                  dueTime: '11:00',
                  priority: 'HIGH',
                  notes: '',
                });
                setScheduleDrawerOpen(true);
              }}
              className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue text-label-md hover:bg-royal-blue-hover"
            >
              + Schedule Follow-up
            </button>

            <AnimatedDropdown
              open={remindersOpen}
              className="absolute right-0 top-12 w-80 bg-pure-white border border-border rounded-lg shadow-xl p-gutter-md z-40 flex flex-col gap-2"
            >
              <div className="font-body text-label-md text-midnight border-b border-border pb-1">
                In-App SLA Reminders
              </div>
              {followUps
                .filter((f) => f.status !== 'COMPLETED')
                .slice(0, 4)
                .map((f) => (
                  <div
                    key={f.id}
                    className="p-2 rounded bg-cloud-white border border-border text-body-sm"
                  >
                    <div className="font-medium text-midnight">
                      {f.leadName} ({f.type})
                    </div>
                    <div className="text-slate-gray">
                      {f.dueDate} {f.dueTime} GST · {f.status}
                    </div>
                  </div>
                ))}
            </AnimatedDropdown>
          </div>
        </section>

        {isAgentScoped && (
          <div className="p-gutter-sm rounded bg-blue-tint text-on-blue-tint text-body-sm">
            Scoped to follow-ups assigned to <strong>{user?.name}</strong>.
          </div>
        )}

        {/* 4 SUMMARY CARDS */}
        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
          {[
            { label: 'Total Scheduled', val: followUps.length },
            { label: 'Pending Upcoming', val: pendingCount },
            { label: 'Overdue SLA', val: overdueCount },
            { label: 'Completed', val: completedCount },
          ].map((c) => (
            <StaggerItem
              key={c.label}
              className="p-gutter-lg bg-pure-white border border-border rounded-lg shadow-sm"
            >
              <span className="text-label-md text-slate-gray">{c.label}</span>
              <div className="font-headline text-headline-md text-midnight tabular-nums mt-1">
                <AnimatedNumber value={c.val} />
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* TABS + SHARED FILTERS */}
        <div className="bg-pure-white border border-border rounded-lg p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex gap-gutter-xs">
            {(
              [
                ['list', 'List View'],
                ['calendar', 'Calendar View'],
                ['mine', 'My Follow-ups'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`relative h-9 px-gutter-md rounded text-label-md transition-colors ${
                  tab === k
                    ? 'text-on-deep-navy'
                    : 'bg-cloud-white text-slate-gray hover:text-midnight'
                }`}
              >
                {tab === k && (
                  <motion.span
                    layoutId="followup-tab-pill"
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 rounded bg-deep-navy"
                  />
                )}
                <span className="relative z-10">{lbl}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-gutter-xs">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search lead or advisor..."
              className="h-9 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-2 rounded border border-border text-body-sm"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="OVERDUE">Overdue</option>
              <option value="COMPLETED">Completed</option>
            </select>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-9 px-2 rounded border border-border text-body-sm"
            >
              <option value="ALL">All Types</option>
              <option value="VIEWING">Viewing</option>
              <option value="CALL">Call</option>
              <option value="WHATSAPP">WhatsApp</option>
              <option value="EMAIL">Email</option>
              <option value="MEETING">Meeting</option>
            </select>
          </div>
        </div>

        {/* CALENDAR VIEW OR LIST VIEW */}
        <AnimatePresence mode="wait" initial={false}>
          {tab === 'calendar' ? (
            <motion.div
              key={`calendar-${calMode}`}
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              className="bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-title-lg text-midnight">December 2026</h2>
                <div className="flex gap-1">
                  {(['month', 'week', 'day'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setCalMode(m)}
                      className={`px-3 py-1 rounded text-label-sm uppercase transition-colors ${
                        calMode === m
                          ? 'bg-royal-blue text-on-royal-blue'
                          : 'bg-cloud-white text-slate-gray'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

            {calMode === 'month' && (
              <div className="grid grid-cols-7 gap-2">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <div key={d} className="text-center font-mono text-label-sm text-slate-gray py-1">
                    {d}
                  </div>
                ))}
                {decDays.map((d) => (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => {
                      setSelectedDay(d.iso);
                      setCalMode('day');
                    }}
                    className={`min-h-[78px] p-2 rounded border text-left flex flex-col justify-between ${
                      selectedDay === d.iso
                        ? 'border-royal-blue bg-blue-tint/40'
                        : 'border-border bg-cloud-white'
                    }`}
                  >
                    <span className="font-mono text-label-sm text-midnight">{d.dayNum}</span>
                    <div className="flex flex-col gap-1">
                      {d.items.slice(0, 2).map((it) => (
                        <span
                          key={it.id}
                          className="px-1 py-0.5 rounded bg-royal-blue text-on-royal-blue text-[11px] truncate"
                        >
                          {it.dueTime} {it.leadName}
                        </span>
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {calMode === 'week' && (
              <div className="grid grid-cols-1 md:grid-cols-7 gap-2">
                {decDays.slice(10, 17).map((d) => (
                  <div
                    key={d.iso}
                    className="p-gutter-sm rounded border border-border bg-cloud-white min-h-[140px] flex flex-col gap-2"
                  >
                    <div className="font-mono text-label-sm text-deep-navy">{d.iso}</div>
                    {d.items.map((it) => (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => setDetailTarget(it)}
                        className="p-2 rounded bg-pure-white border border-border text-left text-body-sm hover:border-royal-blue"
                      >
                        <div className="font-medium">{it.leadName}</div>
                        <div className="text-slate-gray">
                          {it.dueTime} · {it.type}
                        </div>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            )}

            {calMode === 'day' && (
              <div className="flex flex-col gap-2">
                <div className="font-mono text-label-md text-deep-navy">
                  Agenda for {selectedDay} (GST)
                </div>
                {filtered.filter((f) => f.dueDate === selectedDay).length === 0 ? (
                  <p className="text-body-sm text-slate-gray">No tasks scheduled for {selectedDay}.</p>
                ) : (
                  filtered
                    .filter((f) => f.dueDate === selectedDay)
                    .map((it) => (
                      <div
                        key={it.id}
                        className="p-gutter-md rounded border border-border bg-cloud-white flex items-center justify-between"
                      >
                        <div>
                          <div className="font-label text-midnight">
                            {it.dueTime} GST · {it.leadName} ({it.type})
                          </div>
                          <div className="text-body-sm text-slate-gray">{it.notes}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setDetailTarget(it)}
                          className="h-9 px-3 rounded bg-royal-blue text-on-royal-blue text-label-sm"
                        >
                          Details
                        </button>
                      </div>
                    ))
                )}
              </div>
            )}
          </motion.div>
          ) : (
            <motion.div
              key={tab}
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              className="bg-pure-white border border-border rounded-lg overflow-x-auto"
            >
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead className="bg-cloud-white border-b border-border">
                <tr>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">Lead</th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">Type</th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">
                    Due (GST)
                  </th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">
                    Advisor
                  </th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">Status</th>
                  <th className="py-gutter-sm px-gutter-md text-right text-label-md text-deep-navy">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((f) => (
                  <tr key={f.id} className="hover:bg-cloud-white">
                    <td className="py-gutter-sm px-gutter-md">
                      <button
                        type="button"
                        onClick={() => navigate('lead-details', f.leadId)}
                        className="font-body text-label-md text-royal-blue hover:underline"
                      >
                        {f.leadName}
                      </button>
                      <div className="text-body-sm text-slate-gray">{f.leadArea}</div>
                    </td>
                    <td className="py-gutter-sm px-gutter-md font-mono text-label-sm">{f.type}</td>
                    <td className="py-gutter-sm px-gutter-md font-mono text-mono-md">
                      {f.dueDate} {f.dueTime}
                    </td>
                    <td className="py-gutter-sm px-gutter-md text-body-sm">{f.agentName}</td>
                    <td className="py-gutter-sm px-gutter-md">
                      <span
                        className={`px-2 py-0.5 rounded-full font-mono text-label-sm ${
                          f.status === 'OVERDUE'
                            ? 'bg-warning-tint text-on-warning-tint'
                            : f.status === 'COMPLETED'
                              ? 'bg-success-tint text-on-success-tint'
                              : 'bg-cyan-tint text-on-cyan-tint'
                        }`}
                      >
                        {f.status}
                      </span>
                    </td>
                    <td className="py-gutter-sm px-gutter-md text-right">
                      <button
                        type="button"
                        onClick={() => setDetailTarget(f)}
                        className="h-8 px-3 rounded border border-border text-label-sm hover:border-royal-blue"
                      >
                        {f.status === 'COMPLETED' ? 'View Log' : 'Complete / Log'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </motion.div>
        )}
        </AnimatePresence>
      </div>

      {/* SCHEDULE FOLLOW-UP DRAWER */}
      <AnimatedDrawer
        open={scheduleDrawerOpen}
        onClose={() => setScheduleDrawerOpen(false)}
        widthClass="max-w-md"
        panelClassName="bg-pure-white h-full border-border p-gutter-lg shadow-2xl overflow-y-auto"
        ariaLabel="Schedule Follow-up"
      >
        <form onSubmit={handleSchedule} className="h-full flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h3 className="font-headline text-title-lg text-midnight">Schedule Follow-up</h3>
              <button type="button" onClick={() => setScheduleDrawerOpen(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <select
              value={form.leadId}
              onChange={(e) => setForm((f) => ({ ...f, leadId: e.target.value }))}
              className="h-10 px-3 rounded border border-border"
            >
              {leads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.area})
                </option>
              ))}
            </select>
            <select
              value={form.agentId}
              onChange={(e) => setForm((f) => ({ ...f, agentId: e.target.value }))}
              className="h-10 px-3 rounded border border-border"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <select
              value={form.type}
              onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as FollowUpType }))}
              className="h-10 px-3 rounded border border-border"
            >
              <option value="VIEWING">VIEWING</option>
              <option value="CALL">CALL</option>
              <option value="WHATSAPP">WHATSAPP</option>
              <option value="EMAIL">EMAIL</option>
              <option value="MEETING">MEETING</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                className="h-10 px-3 rounded border border-border"
              />
              <input
                type="time"
                value={form.dueTime}
                onChange={(e) => setForm((f) => ({ ...f, dueTime: e.target.value }))}
                className="h-10 px-3 rounded border border-border"
              />
            </div>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Notes & preparation details..."
              className="p-3 rounded border border-border"
            />
          </div>
          <button
            type="submit"
            className="h-11 rounded bg-royal-blue text-on-royal-blue font-body text-label-md"
          >
            Confirm Schedule
          </button>
        </form>
      </AnimatedDrawer>

      {/* DETAILS & OUTCOME DRAWER */}
      <AnimatedDrawer
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        widthClass="max-w-md"
        panelClassName="bg-pure-white h-full border-border p-gutter-lg shadow-2xl overflow-y-auto"
        ariaLabel="Follow-up Details"
      >
        {detailTarget && (
          <form onSubmit={handleComplete} className="h-full flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <h3 className="font-headline text-title-lg text-midnight">Follow-up Details</h3>
                <button type="button" onClick={() => setDetailTarget(null)}>
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <div className="p-gutter-md rounded bg-cloud-white border border-border text-body-sm">
                <div className="font-medium text-midnight">
                  {detailTarget.leadName} · {detailTarget.type}
                </div>
                <div className="text-slate-gray">
                  {detailTarget.dueDate} {detailTarget.dueTime} GST · {detailTarget.agentName}
                </div>
                <p className="mt-2 text-midnight">{detailTarget.notes}</p>
              </div>
              {detailTarget.status !== 'COMPLETED' ? (
                <>
                  <textarea
                    required
                    rows={3}
                    value={outcomeNote}
                    onChange={(e) => setOutcomeNote(e.target.value)}
                    placeholder="Log viewing feedback or call outcome..."
                    className="p-3 rounded border border-border"
                  />
                  <label className="flex items-center gap-2 text-body-sm">
                    <input
                      type="checkbox"
                      checked={scheduleNext}
                      onChange={(e) => setScheduleNext(e.target.checked)}
                    />
                    <span>Automatically schedule next follow-up (+3 days)</span>
                  </label>
                </>
              ) : (
                <div className="p-gutter-md rounded bg-success-tint text-on-success-tint text-body-sm">
                  <strong>Outcome:</strong> {detailTarget.outcome}
                </div>
              )}
            </div>
            {detailTarget.status !== 'COMPLETED' && (
              <button
                type="submit"
                className="h-11 rounded bg-royal-blue text-on-royal-blue font-body text-label-md"
              >
                Mark Completed &amp; Save Outcome
              </button>
            )}
          </form>
        )}
      </AnimatedDrawer>
    </AgencyShell>
  );
};
