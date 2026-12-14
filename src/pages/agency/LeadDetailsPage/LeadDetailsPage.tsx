import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { messageBubbleVariants } from '../../../animations/variants';
import { AgencyShell } from '../../../components/Shell/AgencyShell';
import { AnimatedModal } from '../../../components/motion/AnimatedModal';
import { AnimatedNumber } from '../../../components/motion/AnimatedNumber';
import { FadeIn } from '../../../components/motion/FadeIn';
import { StaggerContainer, StaggerItem } from '../../../components/motion/StaggerContainer';
import { useApp } from '../../../context/AppContext';
import type { AiQualificationStatus, FollowUp, FollowUpType, Lead, LeadStatus } from '../../../types';

export const LeadDetailsPage: React.FC = () => {
  const {
    leads,
    setLeads,
    selectedLeadId,
    setSelectedLeadId,
    followUps,
    setFollowUps,
    agents,
    navigate,
    apiFetch,
    showToast,
  } = useApp();

  const lead = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) || leads[0],
    [leads, selectedLeadId],
  );

  const [activityFilter, setActivityFilter] = useState<'ALL' | 'AI' | 'ASSIGNMENT' | 'AGENT'>('ALL');
  const [noteInput, setNoteInput] = useState('');
  const [editCustomerOpen, setEditCustomerOpen] = useState(false);
  const [editReqOpen, setEditReqOpen] = useState(false);
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [reassignOpen, setReassignOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [completeTarget, setCompleteTarget] = useState<FollowUp | null>(null);

  const [customerDraft, setCustomerDraft] = useState({
    name: '',
    phone: '',
    email: '',
    nationality: '',
    language: '',
  });
  const [reqDraft, setReqDraft] = useState({
    inquiryType: '',
    propertyType: '',
    area: '',
    budget: '',
    bedrooms: '',
    timeline: '',
    paymentType: '',
  });
  const [overrideDraft, setOverrideDraft] = useState({
    aiStatus: 'QUALIFIED' as AiQualificationStatus,
    score: 85,
    reason: '',
  });
  const [reassignAgentId, setReassignAgentId] = useState('');
  const [reassignReason, setReassignReason] = useState('');
  const [fuDraft, setFuDraft] = useState({
    type: 'VIEWING' as FollowUpType,
    dueDate: '2026-12-16',
    dueTime: '14:00',
    notes: '',
  });
  const prefersReduced = useReducedMotion();

  if (!lead) {
    return (
      <AgencyShell breadcrumb="Lead Details">
        <div className="p-gutter-xl bg-pure-white border border-border rounded-lg text-center">
          <p className="text-body-md text-slate-gray">No lead records loaded yet.</p>
        </div>
      </AgencyShell>
    );
  }

  const leadFollowUps = followUps.filter((f) => f.leadId === lead.id);
  const filteredActivities = lead.activities.filter(
    (a) => activityFilter === 'ALL' || a.category === activityFilter,
  );

  const patchLead = async (patch: Partial<Lead> & { assignmentReason?: string }) => {
    try {
      const res = await apiFetch<{ lead: Lead }>(`/api/leads/${lead.id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setLeads((prev) => prev.map((l) => (l.id === res.lead.id ? res.lead : l)));
      showToast('Lead record updated.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    try {
      const res = await apiFetch<{ lead: Lead }>(`/api/leads/${lead.id}/notes`, {
        method: 'POST',
        body: JSON.stringify({ content: noteInput.trim() }),
      });
      setLeads((prev) => prev.map((l) => (l.id === res.lead.id ? res.lead : l)));
      setNoteInput('');
      showToast('Internal note added.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleOverrideSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideDraft.reason.trim()) {
      showToast('An override audit reason is required.', 'error');
      return;
    }
    await patchLead({
      aiStatus: overrideDraft.aiStatus,
      score: Number(overrideDraft.score),
      overrideReason: overrideDraft.reason.trim(),
    });
    setOverrideOpen(false);
  };

  const handleScheduleFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ followUp: FollowUp }>('/api/followups', {
        method: 'POST',
        body: JSON.stringify({
          leadId: lead.id,
          agentId: lead.agentId || agents[0]?.id,
          ...fuDraft,
        }),
      });
      setFollowUps((prev) => [res.followUp, ...prev]);
      setScheduleOpen(false);
      showToast('Follow-up scheduled.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleCompleteFollowUp = async () => {
    if (!completeTarget) return;
    try {
      const res = await apiFetch<{ followUp: FollowUp }>(`/api/followups/${completeTarget.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'COMPLETED', outcome: 'Completed from Lead Dossier' }),
      });
      setFollowUps((prev) => prev.map((f) => (f.id === res.followUp.id ? res.followUp : f)));
      setCompleteTarget(null);
      showToast('Follow-up marked completed.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <AgencyShell breadcrumb={`Lead Details · ${lead.id}`}>
      <div className="max-w-[1440px] mx-auto flex flex-col gap-gutter-lg">
        {/* TOP BAR & PROFILE HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={() => navigate('leads')}
            className="inline-flex items-center gap-1 font-body text-label-md text-royal-blue hover:underline"
          >
            <span className="material-symbols-outlined text-title-md">arrow_back</span>
            Back to Lead Management
          </button>

          <select
            aria-label="Switch active lead"
            value={lead.id}
            onChange={(e) => setSelectedLeadId(e.target.value)}
            className="h-9 px-gutter-sm rounded border border-border bg-pure-white text-body-sm"
          >
            {leads.map((l) => (
              <option key={l.id} value={l.id}>
                {l.id} — {l.name}
              </option>
            ))}
          </select>
        </div>

        <FadeIn className="bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
          <div className="flex items-start gap-gutter-md">
            <div className="w-12 h-12 rounded-full bg-deep-navy text-cyan-glow flex items-center justify-center font-headline text-title-lg shrink-0">
              {lead.name
                .split(' ')
                .slice(0, 2)
                .map((p) => p[0])
                .join('')}
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <h1 className="font-headline text-headline-md text-midnight">{lead.name}</h1>
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-cyan-tint text-on-cyan-tint font-mono text-label-sm">
                  SCORE <AnimatedNumber value={lead.score} />/100
                </span>
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-blue-tint text-on-blue-tint font-mono text-label-sm">
                  {lead.priority} PRIORITY
                </span>
              </div>
              <p className="font-body text-body-sm text-slate-gray">
                {lead.id} · Captured via {lead.source} · {lead.area}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <select
              aria-label="Lead pipeline status"
              value={lead.status}
              onChange={(e) => void patchLead({ status: e.target.value as LeadStatus })}
              className="h-10 px-gutter-sm rounded border border-border bg-cloud-white font-body text-label-md text-deep-navy"
            >
              {[
                'NEW',
                'QUALIFIED',
                'CONTACTED',
                'VIEWING_SCHEDULED',
                'NEGOTIATION',
                'WON',
                'LOST',
                'ARCHIVED',
              ].map((st) => (
                <option key={st} value={st}>
                  Status: {st}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setScheduleOpen(true)}
              className="h-10 px-gutter-md rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
            >
              Schedule Follow-up
            </button>
          </div>
        </FadeIn>

        {/* 4 SUMMARY CARDS */}
        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
          <StaggerItem className="p-gutter-md bg-pure-white border border-border rounded-lg">
            <span className="text-body-sm text-slate-gray">AI Qualification</span>
            <div className="font-headline text-title-lg text-midnight">{lead.aiStatus}</div>
          </StaggerItem>
          <StaggerItem className="p-gutter-md bg-pure-white border border-border rounded-lg">
            <span className="text-body-sm text-slate-gray">Target Budget</span>
            <div className="font-mono text-title-lg text-royal-blue">{lead.budget}</div>
          </StaggerItem>
          <StaggerItem className="p-gutter-md bg-pure-white border border-border rounded-lg">
            <span className="text-body-sm text-slate-gray">Community &amp; Unit</span>
            <div className="font-headline text-title-lg text-midnight">
              {lead.area} · {lead.bedrooms}
            </div>
          </StaggerItem>
          <StaggerItem className="p-gutter-md bg-pure-white border border-border rounded-lg">
            <span className="text-body-sm text-slate-gray">Assigned Advisor</span>
            <div className="font-headline text-title-lg text-midnight">{lead.agentName}</div>
          </StaggerItem>
        </StaggerContainer>

        {/* MAIN 2-COLUMN WORKSPACE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* LEFT 8 COLS */}
          <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
            {/* Customer Info + Property Requirements */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <div className="bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <h2 className="font-headline text-title-md text-midnight">Customer Information</h2>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(`${lead.phone} | ${lead.email}`);
                        showToast('Contact copied to clipboard.', 'info');
                      }}
                      className="text-label-sm text-slate-gray hover:text-royal-blue"
                    >
                      Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerDraft({
                          name: lead.name,
                          phone: lead.phone,
                          email: lead.email,
                          nationality: lead.nationality,
                          language: lead.language,
                        });
                        setEditCustomerOpen(true);
                      }}
                      className="text-label-sm text-royal-blue hover:underline"
                    >
                      Edit
                    </button>
                  </div>
                </div>
                <div className="divide-y divide-border text-body-sm">
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-gray">Phone</span>
                    <span className="font-mono text-midnight">{lead.phone}</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-gray">Email</span>
                    <span className="text-midnight">{lead.email}</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-gray">Nationality</span>
                    <span className="text-midnight">{lead.nationality}</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-gray">Preferred Language</span>
                    <span className="text-midnight">{lead.language}</span>
                  </div>
                </div>
              </div>

              <div className="bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <h2 className="font-headline text-title-md text-midnight">
                    Property Requirements
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setReqDraft({
                        inquiryType: lead.inquiryType,
                        propertyType: lead.propertyType,
                        area: lead.area,
                        budget: lead.budget,
                        bedrooms: lead.bedrooms,
                        timeline: lead.timeline,
                        paymentType: lead.paymentType,
                      });
                      setEditReqOpen(true);
                    }}
                    className="text-label-sm text-royal-blue hover:underline"
                  >
                    Edit
                  </button>
                </div>
                <div className="divide-y divide-border text-body-sm">
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-gray">Inquiry / Type</span>
                    <span className="text-midnight">
                      {lead.inquiryType} · {lead.propertyType}
                    </span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-gray">Community</span>
                    <span className="text-midnight">{lead.area}</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-gray">Timeline</span>
                    <span className="text-midnight">{lead.timeline}</span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-slate-gray">Payment Type</span>
                    <span className="text-midnight">{lead.paymentType}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Conversation Transcript */}
            <div className="bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <h2 className="font-headline text-title-md text-midnight">
                  AI Qualification Conversation
                </h2>
                <button
                  type="button"
                  onClick={() => navigate('chatbot')}
                  className="text-label-sm text-royal-blue hover:underline"
                >
                  Open Live Chatbot
                </button>
              </div>
              {lead.conversation.length === 0 ? (
                <p className="text-body-sm text-slate-gray">
                  Lead ingested via portal webhook form; no live chat transcript attached yet.
                </p>
              ) : (
                <div className="flex flex-col gap-gutter-sm">
                  {lead.conversation.map((m, idx) => (
                    <motion.div
                      key={m.id}
                      variants={prefersReduced ? undefined : messageBubbleVariants}
                      initial={prefersReduced ? false : 'hidden'}
                      animate="visible"
                      transition={prefersReduced ? { duration: 0 } : { delay: idx * 0.03 }}
                      className={`p-gutter-sm rounded-md max-w-xl text-body-sm ${
                        m.sender === 'AI'
                          ? 'bg-deep-navy text-on-deep-navy self-end'
                          : 'bg-cloud-white border border-border text-midnight'
                      }`}
                    >
                      <div className="font-mono text-label-sm opacity-75 mb-1">
                        {m.sender} · {m.timestamp}
                      </div>
                      <div>{m.text}</div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Activity Timeline */}
            <div className="bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                <h2 className="font-headline text-title-md text-midnight">Activity Timeline</h2>
                <div className="flex gap-1">
                  {(['ALL', 'AI', 'ASSIGNMENT', 'AGENT'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActivityFilter(cat)}
                      className={`px-2 py-1 rounded font-mono text-label-sm transition-colors ${
                        activityFilter === cat
                          ? 'bg-royal-blue text-on-royal-blue'
                          : 'bg-cloud-white text-slate-gray'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activityFilter}
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                  className="flex flex-col gap-gutter-sm"
                >
                  {filteredActivities.map((act) => (
                    <div key={act.id} className="p-gutter-sm rounded bg-cloud-white border border-border">
                      <div className="flex items-center justify-between">
                        <span className="font-body text-label-md text-midnight">{act.title}</span>
                        <span className="font-mono text-label-sm text-slate-gray">
                          {act.timestamp}
                        </span>
                      </div>
                      <p className="text-body-sm text-slate-gray">{act.description}</p>
                    </div>
                  ))}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Internal Notes */}
            <div className="bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
              <h2 className="font-headline text-title-md text-midnight">Internal Advisor Notes</h2>
              <form onSubmit={handleAddNote} className="flex gap-gutter-sm">
                <input
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add an internal deal note (visible to brokerage team)..."
                  className="flex-1 h-10 px-gutter-md rounded border border-border bg-cloud-white focus:bg-pure-white focus:border-royal-blue focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-10 px-gutter-md rounded bg-royal-blue text-on-royal-blue text-label-md"
                >
                  Add Note
                </button>
              </form>
              <div className="flex flex-col gap-gutter-xs">
                <AnimatePresence initial={false}>
                  {lead.notes.map((n) => (
                    <motion.div
                      key={n.id}
                      initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className="p-gutter-sm rounded border border-border bg-cloud-white"
                    >
                      <div className="flex justify-between text-label-sm text-slate-gray">
                        <span>
                          {n.author} ({n.role})
                        </span>
                        <span className="font-mono">{n.createdAt}</span>
                      </div>
                      <p className="text-body-sm text-midnight mt-1">{n.content}</p>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* RIGHT 4 COLS */}
          <div className="lg:col-span-4 flex flex-col gap-gutter-lg">
            {/* AI Qualification + Score Breakdown */}
            <div className="bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <h2 className="font-headline text-title-md text-midnight">AI Qualification</h2>
                <button
                  type="button"
                  onClick={() => {
                    setOverrideDraft({
                      aiStatus: lead.aiStatus,
                      score: lead.score,
                      reason: lead.overrideReason || '',
                    });
                    setOverrideOpen(true);
                  }}
                  className="text-label-sm text-royal-blue hover:underline"
                >
                  Review &amp; Override
                </button>
              </div>
              <p className="text-body-sm text-slate-gray">{lead.aiSummary}</p>
              {lead.overrideReason && (
                <div className="p-2 rounded bg-warning-tint text-on-warning-tint text-body-sm">
                  Override note: {lead.overrideReason}
                </div>
              )}

              <div className="flex flex-col gap-2 pt-2 border-t border-border">
                <span className="font-mono text-label-sm text-slate-gray">
                  5-FACTOR SCORE BREAKDOWN ({lead.score}/100)
                </span>
                {(
                  [
                    ['Budget Fit', lead.scoreBreakdown.budget, 25],
                    ['Purchase Timeline', lead.scoreBreakdown.timeline, 20],
                    ['Buyer Intent', lead.scoreBreakdown.intent, 20],
                    ['Cash / Pre-Approval', lead.scoreBreakdown.readiness, 20],
                    ['Profile Completeness', lead.scoreBreakdown.profile, 15],
                  ] as const
                ).map(([label, val, max]) => (
                  <div key={label} className="flex flex-col gap-1">
                    <div className="flex justify-between text-body-sm">
                      <span className="text-slate-gray">{label}</span>
                      <span className="font-mono text-midnight">
                        {val}/{max}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-cloud-white overflow-hidden">
                      <motion.div
                        key={`${lead.id}-${label}-${val}`}
                        className="h-full bg-royal-blue rounded-full"
                        initial={prefersReduced ? { width: `${Math.min(100, Math.round((val / max) * 100))}%` } : { width: '0%' }}
                        animate={{ width: `${Math.min(100, Math.round((val / max) * 100))}%` }}
                        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Agent Assignment */}
            <div className="bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <h2 className="font-headline text-title-md text-midnight">Advisor Assignment</h2>
                <button
                  type="button"
                  onClick={() => {
                    setReassignAgentId(lead.agentId || agents[0]?.id || '');
                    setReassignOpen(true);
                  }}
                  className="text-label-sm text-royal-blue hover:underline"
                >
                  Reassign
                </button>
              </div>
              <div className="font-body text-label-lg text-midnight">{lead.agentName}</div>
              <p className="text-body-sm text-slate-gray">
                Specialist territory &amp; SLA tracking active.
              </p>
            </div>

            {/* Follow-up Schedule */}
            <div className="bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <h2 className="font-headline text-title-md text-midnight">Follow-up Schedule</h2>
                <button
                  type="button"
                  onClick={() => setScheduleOpen(true)}
                  className="text-label-sm text-royal-blue hover:underline"
                >
                  + Add
                </button>
              </div>
              {leadFollowUps.length === 0 ? (
                <p className="text-body-sm text-slate-gray">No follow-ups scheduled yet.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {leadFollowUps.map((f) => (
                    <div
                      key={f.id}
                      className="p-gutter-sm rounded bg-cloud-white border border-border flex flex-col gap-1"
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-mono text-label-sm text-deep-navy">
                          {f.type} · {f.dueDate} {f.dueTime}
                        </span>
                        <span className="font-mono text-label-sm text-royal-blue">{f.status}</span>
                      </div>
                      <p className="text-body-sm text-slate-gray">{f.notes}</p>
                      {f.status !== 'COMPLETED' && (
                        <button
                          type="button"
                          onClick={() => setCompleteTarget(f)}
                          className="self-start text-label-sm text-success hover:underline"
                        >
                          Mark Completed
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* EDIT CUSTOMER MODAL */}
      <AnimatedModal
        open={editCustomerOpen}
        onClose={() => setEditCustomerOpen(false)}
        maxWidthClass="max-w-md"
        panelClassName="bg-pure-white rounded-lg border border-border p-gutter-lg flex flex-col gap-gutter-md shadow-2xl"
        ariaLabel="Edit Customer Info"
      >
        <h3 className="font-headline text-title-lg text-midnight">Edit Customer Info</h3>
        <input
          value={customerDraft.name}
          onChange={(e) => setCustomerDraft((d) => ({ ...d, name: e.target.value }))}
          placeholder="Name"
          className="h-10 px-3 rounded border border-border"
        />
        <input
          value={customerDraft.phone}
          onChange={(e) => setCustomerDraft((d) => ({ ...d, phone: e.target.value }))}
          placeholder="Phone"
          className="h-10 px-3 rounded border border-border"
        />
        <input
          value={customerDraft.email}
          onChange={(e) => setCustomerDraft((d) => ({ ...d, email: e.target.value }))}
          placeholder="Email"
          className="h-10 px-3 rounded border border-border"
        />
        <input
          value={customerDraft.nationality}
          onChange={(e) => setCustomerDraft((d) => ({ ...d, nationality: e.target.value }))}
          placeholder="Nationality"
          className="h-10 px-3 rounded border border-border"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setEditCustomerOpen(false)}
            className="h-10 px-4 rounded border border-border"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              void patchLead(customerDraft);
              setEditCustomerOpen(false);
            }}
            className="h-10 px-4 rounded bg-royal-blue text-on-royal-blue"
          >
            Save
          </button>
        </div>
      </AnimatedModal>

      {/* EDIT REQUIREMENTS MODAL */}
      <AnimatedModal
        open={editReqOpen}
        onClose={() => setEditReqOpen(false)}
        maxWidthClass="max-w-md"
        panelClassName="bg-pure-white rounded-lg border border-border p-gutter-lg flex flex-col gap-gutter-sm shadow-2xl"
        ariaLabel="Edit Property Requirements"
      >
        <h3 className="font-headline text-title-lg text-midnight">Edit Property Requirements</h3>
        <input
          value={reqDraft.area}
          onChange={(e) => setReqDraft((d) => ({ ...d, area: e.target.value }))}
          placeholder="Community"
          className="h-10 px-3 rounded border border-border"
        />
        <input
          value={reqDraft.budget}
          onChange={(e) => setReqDraft((d) => ({ ...d, budget: e.target.value }))}
          placeholder="Budget"
          className="h-10 px-3 rounded border border-border"
        />
        <input
          value={reqDraft.timeline}
          onChange={(e) => setReqDraft((d) => ({ ...d, timeline: e.target.value }))}
          placeholder="Timeline"
          className="h-10 px-3 rounded border border-border"
        />
        <input
          value={reqDraft.paymentType}
          onChange={(e) => setReqDraft((d) => ({ ...d, paymentType: e.target.value }))}
          placeholder="Payment Type"
          className="h-10 px-3 rounded border border-border"
        />
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => setEditReqOpen(false)}
            className="h-10 px-4 rounded border border-border"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              void patchLead(reqDraft);
              setEditReqOpen(false);
            }}
            className="h-10 px-4 rounded bg-royal-blue text-on-royal-blue"
          >
            Save
          </button>
        </div>
      </AnimatedModal>

      {/* OVERRIDE AI MODAL */}
      <AnimatedModal
        open={overrideOpen}
        onClose={() => setOverrideOpen(false)}
        maxWidthClass="max-w-md"
        panelClassName="bg-pure-white rounded-lg border border-border p-gutter-lg shadow-2xl"
        ariaLabel="Override AI Qualification"
      >
        <form onSubmit={handleOverrideSubmit} className="flex flex-col gap-gutter-md">
          <h3 className="font-headline text-title-lg text-midnight">
            Override AI Qualification
          </h3>
          <select
            value={overrideDraft.aiStatus}
            onChange={(e) =>
              setOverrideDraft((d) => ({
                ...d,
                aiStatus: e.target.value as AiQualificationStatus,
              }))
            }
            className="h-10 px-3 rounded border border-border"
          >
            <option value="QUALIFIED">QUALIFIED</option>
            <option value="NEEDS_REVIEW">NEEDS_REVIEW</option>
            <option value="UNQUALIFIED">UNQUALIFIED</option>
          </select>
          <input
            type="number"
            min={0}
            max={100}
            value={overrideDraft.score}
            onChange={(e) => setOverrideDraft((d) => ({ ...d, score: Number(e.target.value) }))}
            className="h-10 px-3 rounded border border-border"
          />
          <textarea
            required
            rows={3}
            value={overrideDraft.reason}
            onChange={(e) => setOverrideDraft((d) => ({ ...d, reason: e.target.value }))}
            placeholder="Audit reason required for manual AI override..."
            className="p-3 rounded border border-border"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOverrideOpen(false)}
              className="h-10 px-4 rounded border border-border"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-4 rounded bg-royal-blue text-on-royal-blue"
            >
              Save Override
            </button>
          </div>
        </form>
      </AnimatedModal>

      {/* REASSIGN MODAL */}
      <AnimatedModal
        open={reassignOpen}
        onClose={() => setReassignOpen(false)}
        maxWidthClass="max-w-md"
        panelClassName="bg-pure-white rounded-lg border border-border p-gutter-lg flex flex-col gap-gutter-md shadow-2xl"
        ariaLabel="Reassign Advisor"
      >
        <h3 className="font-headline text-title-lg text-midnight">Reassign Advisor</h3>
        <select
          value={reassignAgentId}
          onChange={(e) => setReassignAgentId(e.target.value)}
          className="h-10 px-3 rounded border border-border"
        >
          {agents.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} ({a.activeLeads}/{a.maxLeads} leads)
            </option>
          ))}
        </select>
        <input
          value={reassignReason}
          onChange={(e) => setReassignReason(e.target.value)}
          placeholder="Reason for reassignment"
          className="h-10 px-3 rounded border border-border"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setReassignOpen(false)}
            className="h-10 px-4 rounded border border-border"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              void patchLead({
                agentId: reassignAgentId,
                assignmentReason: reassignReason || 'Reassigned from Lead Details',
              });
              setReassignOpen(false);
            }}
            className="h-10 px-4 rounded bg-royal-blue text-on-royal-blue"
          >
            Confirm Reassign
          </button>
        </div>
      </AnimatedModal>

      {/* SCHEDULE FOLLOW-UP MODAL */}
      <AnimatedModal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        maxWidthClass="max-w-md"
        panelClassName="bg-pure-white rounded-lg border border-border p-gutter-lg shadow-2xl"
        ariaLabel="Schedule Follow-up"
      >
        <form onSubmit={handleScheduleFollowUp} className="flex flex-col gap-gutter-md">
          <h3 className="font-headline text-title-lg text-midnight">Schedule Follow-up</h3>
          <select
            value={fuDraft.type}
            onChange={(e) => setFuDraft((d) => ({ ...d, type: e.target.value as FollowUpType }))}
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
              required
              value={fuDraft.dueDate}
              onChange={(e) => setFuDraft((d) => ({ ...d, dueDate: e.target.value }))}
              className="h-10 px-3 rounded border border-border"
            />
            <input
              type="time"
              required
              value={fuDraft.dueTime}
              onChange={(e) => setFuDraft((d) => ({ ...d, dueTime: e.target.value }))}
              className="h-10 px-3 rounded border border-border"
            />
          </div>
          <textarea
            rows={2}
            value={fuDraft.notes}
            onChange={(e) => setFuDraft((d) => ({ ...d, notes: e.target.value }))}
            placeholder="Viewing property / call agenda..."
            className="p-3 rounded border border-border"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setScheduleOpen(false)}
              className="h-10 px-4 rounded border border-border"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-4 rounded bg-royal-blue text-on-royal-blue"
            >
              Save Follow-up
            </button>
          </div>
        </form>
      </AnimatedModal>

      {/* COMPLETE CONFIRM MODAL */}
      <AnimatedModal
        open={Boolean(completeTarget)}
        onClose={() => setCompleteTarget(null)}
        maxWidthClass="max-w-sm"
        panelClassName="bg-pure-white rounded-lg border border-border p-gutter-lg flex flex-col gap-gutter-md shadow-2xl"
        ariaLabel="Complete Follow-up"
      >
        {completeTarget && (
          <>
            <h3 className="font-headline text-title-md text-midnight">Complete Follow-up?</h3>
            <p className="text-body-sm text-slate-gray">
              Mark {completeTarget.type} with {completeTarget.leadName} as completed.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCompleteTarget(null)}
                className="h-9 px-4 rounded border border-border"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCompleteFollowUp}
                className="h-9 px-4 rounded bg-success text-pure-white"
              >
                Confirm Complete
              </button>
            </div>
          </>
        )}
      </AnimatedModal>
    </AgencyShell>
  );
};
