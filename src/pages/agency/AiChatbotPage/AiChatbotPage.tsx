import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { messageBubbleVariants } from '../../../animations/variants';
import { AgencyShell } from '../../../components/Shell/AgencyShell';
import { AnimatedModal } from '../../../components/motion/AnimatedModal';
import { AnimatedNumber } from '../../../components/motion/AnimatedNumber';
import { useApp } from '../../../context/AppContext';
import type { ChatbotConversation, Lead } from '../../../types';

export const AiChatbotPage: React.FC = () => {
  const {
    conversations,
    setConversations,
    setLeads,
    settings,
    setSettings,
    navigate,
    apiFetch,
    showToast,
  } = useApp();

  const [activeId, setActiveId] = useState<string>('chat-1');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [chatInput, setChatInput] = useState('');
  const [sending, setSending] = useState(false);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [consentChecked, setConsentChecked] = useState(true);
  const [submittingLead, setSubmittingLead] = useState(false);
  const prefersReduced = useReducedMotion();
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const safeConversations = useMemo(
    () => (conversations || []).filter((c): c is ChatbotConversation => Boolean(c && c.id)),
    [conversations],
  );

  const filteredConvs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return safeConversations.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (
        q &&
        !(c.visitorName || '').toLowerCase().includes(q) &&
        !(c.extracted?.location || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [safeConversations, search, statusFilter]);

  const activeConv =
    safeConversations.find((c) => c.id === activeId) || filteredConvs[0] || safeConversations[0];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'end',
    });
  }, [activeConv?.id, activeConv?.messages.length, sending, prefersReduced]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !activeConv || sending) return;
    setChatInput('');
    setSending(true);
    try {
      const res = await apiFetch<{ conversation?: ChatbotConversation }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ conversationId: activeConv.id, message: trimmed }),
      });
      const updated = res?.conversation;
      if (!updated || !updated.id) {
        throw new Error('Unable to load updated conversation response.');
      }
      setConversations((prev) =>
        (prev || [])
          .filter((c): c is ChatbotConversation => Boolean(c && c.id))
          .map((c) => (c.id === updated.id ? updated : c)),
      );
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSending(false);
    }
  };

  const handleHandoff = async () => {
    if (!activeConv) return;
    try {
      const res = await apiFetch<{ conversation?: ChatbotConversation }>(
        `/api/conversations/${activeConv.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: 'HANDOFF_REQUESTED' }),
        },
      );
      const updated = res?.conversation;
      if (!updated || !updated.id) {
        throw new Error('Unable to update conversation handoff status.');
      }
      setConversations((prev) =>
        (prev || [])
          .filter((c): c is ChatbotConversation => Boolean(c && c.id))
          .map((c) => (c.id === updated.id ? updated : c)),
      );
      showToast(`Handoff triggered for ${activeConv.visitorName}.`, 'info');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleSubmitLead = async () => {
    if (!activeConv) return;
    if (!consentChecked) {
      showToast('UAE PDPL consent confirmation is required.', 'error');
      return;
    }
    setSubmittingLead(true);
    try {
      const created = await apiFetch<{ lead?: Lead }>('/api/leads', {
        method: 'POST',
        body: JSON.stringify({
          name: activeConv.visitorName,
          phone: activeConv.phone,
          email: activeConv.email,
          inquiryType: activeConv.extracted?.intent || 'Buy',
          propertyType: activeConv.extracted?.propertyType || 'Apartment',
          area: activeConv.extracted?.location || 'Dubai Marina',
          budget: activeConv.extracted?.budget || 'AED 3.5M',
          bedrooms: activeConv.extracted?.bedrooms || '2 BR',
          timeline: activeConv.extracted?.timeline || '1-3 Months',
          paymentType: activeConv.extracted?.paymentType || 'Cash Buyer',
          source: activeConv.channel,
          score: activeConv.score,
          conversation: activeConv.messages,
        }),
      });
      const newLead = created?.lead;
      if (!newLead || !newLead.id) {
        throw new Error('Lead creation response was incomplete.');
      }
      setLeads((prev) => [newLead, ...(prev || []).filter((l): l is Lead => Boolean(l && l.id))]);

      const updatedConv = await apiFetch<{ conversation?: ChatbotConversation }>(
        `/api/conversations/${activeConv.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: 'CONVERTED',
            leadSubmitted: true,
            createdLeadId: newLead.id,
          }),
        },
      );
      const conv = updatedConv?.conversation;
      if (conv && conv.id) {
        setConversations((prev) =>
          (prev || [])
            .filter((c): c is ChatbotConversation => Boolean(c && c.id))
            .map((c) => (c.id === conv.id ? conv : c)),
        );
      }
      setConfirmOpen(false);
      showToast(`Lead ${newLead.id} submitted to pipeline!`, 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmittingLead(false);
    }
  };

  return (
    <AgencyShell breadcrumb="AI Chatbot">
      <div className="max-w-[1440px] mx-auto flex flex-col gap-gutter-lg">
        {/* HEADER */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <h1 className="font-headline text-headline-md text-midnight">AI Chatbot</h1>
              <span className="px-gutter-sm py-gutter-xs rounded-full bg-cyan-tint text-on-cyan-tint font-mono text-label-sm">
                GEMINI POWERED
              </span>
            </div>
            <p className="font-body text-body-md text-slate-gray">
              Monitor live customer conversations and capture qualified property inquiries with
              AI.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="h-11 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy inline-flex items-center gap-1 hover:bg-cloud-white"
            >
              <span className="material-symbols-outlined text-title-md">tune</span>
              Chatbot Settings
            </button>
            <button
              type="button"
              onClick={() => navigate('leads')}
              className="h-11 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md inline-flex items-center gap-1 hover:bg-royal-blue-hover"
            >
              View Captured Leads
              <span className="material-symbols-outlined text-title-md">arrow_forward</span>
            </button>
          </div>
        </section>

        {/* 3-PANEL WORKSPACE */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-stretch">
          {/* LEFT: CONVERSATION LIST */}
          <div className="lg:col-span-3 bg-pure-white border border-border rounded-lg flex flex-col overflow-hidden">
            <div className="p-gutter-md border-b border-border flex flex-col gap-gutter-sm">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search conversations..."
                className="h-10 w-full px-gutter-md rounded bg-cloud-white border border-border text-body-sm focus:bg-pure-white focus:border-royal-blue focus:outline-none"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 px-gutter-sm rounded border border-border bg-pure-white text-body-sm"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="AI_QUALIFYING">AI Qualifying</option>
                <option value="HANDOFF_REQUESTED">Handoff Requested</option>
                <option value="CONVERTED">Converted</option>
              </select>
            </div>

            <div className="divide-y divide-border overflow-y-auto max-h-[580px]">
              {filteredConvs.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveId(c.id)}
                  className={`w-full p-gutter-md text-left flex flex-col gap-1 transition-colors ${
                    activeConv?.id === c.id ? 'bg-blue-tint' : 'hover:bg-cloud-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-body text-label-md text-midnight truncate">
                      {c.visitorName}
                    </span>
                    <span className="font-mono text-label-sm text-royal-blue">{c.score}</span>
                  </div>
                  <div className="flex items-center justify-between text-body-sm text-slate-gray">
                    <span>{c.channel}</span>
                    <span>{c.lastMessageAt}</span>
                  </div>
                  <span className="font-mono text-label-sm text-slate-gray">{c.status}</span>
                </button>
              ))}
            </div>
          </div>

          {/* CENTER: LIVE CHAT WINDOW */}
          {activeConv && (
            <div className="lg:col-span-6 bg-pure-white border border-border rounded-lg flex flex-col justify-between overflow-hidden min-h-[600px]">
              <div className="px-gutter-md py-gutter-sm bg-cloud-white border-b border-border flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm">
                  <div className="w-9 h-9 rounded-full bg-deep-navy text-cyan-glow flex items-center justify-center">
                    <span className="material-symbols-outlined text-title-md">smart_toy</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-headline text-title-md text-midnight">
                        {activeConv.visitorName}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-cyan-tint text-on-cyan-tint font-mono text-label-sm">
                        {activeConv.status}
                      </span>
                    </div>
                    <span className="text-body-sm text-slate-gray">
                      OMRAYA AI Property Assistant · {activeConv.channel}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleHandoff}
                  className="h-9 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:border-royal-blue"
                >
                  Talk to an Agent
                </button>
              </div>

              <div className="px-gutter-md py-gutter-xs bg-blue-tint border-b border-border flex items-center justify-between gap-2">
                <span className="text-body-sm text-on-blue-tint">
                  Customer details are collected solely for property inquiry follow-up with explicit
                  consent.
                </span>
                <span className="font-mono text-label-sm text-royal-blue shrink-0">UAE PDPL</span>
              </div>

              <div className="flex-1 p-gutter-md flex flex-col gap-gutter-md overflow-y-auto bg-cloud-white max-h-[400px]">
                <AnimatePresence initial={false} mode="popLayout">
                  {activeConv.messages.map((m) => (
                    <motion.div
                      key={m.id}
                      variants={prefersReduced ? undefined : messageBubbleVariants}
                      initial={prefersReduced ? false : 'hidden'}
                      animate="visible"
                      className={`p-gutter-md rounded-md max-w-md text-body-sm ${
                        m.sender === 'AI'
                          ? 'bg-deep-navy text-on-deep-navy self-end'
                          : 'bg-pure-white border border-border text-midnight'
                      }`}
                    >
                      <div className="font-mono text-label-sm opacity-75 mb-1">
                        {m.sender} · {m.timestamp}
                      </div>
                      <p>{m.text}</p>
                    </motion.div>
                  ))}
                </AnimatePresence>
                <div ref={messagesEndRef} />
              </div>

              <AnimatePresence>
                {sending && (
                  <motion.div
                    initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="px-gutter-md py-gutter-xs bg-cloud-white text-body-sm text-slate-gray flex items-center gap-2 border-t border-border/50"
                  >
                    <span className="inline-flex items-center gap-1" aria-hidden="true">
                      {[0, 1, 2].map((i) => (
                        <motion.span
                          key={i}
                          animate={prefersReduced ? undefined : { y: [0, -3, 0], opacity: [0.5, 1, 0.5] }}
                          transition={{
                            duration: 0.7,
                            repeat: Infinity,
                            delay: i * 0.14,
                            ease: 'easeInOut',
                          }}
                          className="w-1.5 h-1.5 rounded-full bg-electric-cyan"
                        />
                      ))}
                    </span>
                    <span>OMRAYA AI is analyzing your inquiry...</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="p-gutter-md bg-pure-white border-t border-border flex flex-col gap-gutter-sm">
                <div className="flex flex-wrap gap-gutter-xs">
                  {[
                    "I'm looking to buy.",
                    "I'm looking to rent.",
                    'Cash buyer, AED 8M budget.',
                    'Can we schedule a viewing?',
                  ].map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={sending}
                      onClick={() => void sendMessage(q)}
                      className="px-gutter-sm py-1 rounded-full border border-border bg-cloud-white text-body-sm text-deep-navy hover:border-royal-blue hover:bg-blue-tint"
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendMessage(chatInput);
                  }}
                  className="flex items-center gap-gutter-sm"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Simulate visitor reply to test Gemini AI extraction..."
                    className="flex-1 h-11 px-gutter-md rounded-md border border-border bg-cloud-white focus:bg-pure-white focus:border-royal-blue focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !chatInput.trim()}
                    className="h-11 px-gutter-lg rounded-md bg-royal-blue text-on-royal-blue font-body text-label-md inline-flex items-center gap-1 hover:bg-royal-blue-hover disabled:opacity-60"
                  >
                    <span>Send</span>
                    <span className="material-symbols-outlined text-title-md">send</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* RIGHT: EXTRACTED LEAD INFO */}
          {activeConv && (
            <aside className="lg:col-span-3 bg-pure-white border border-border rounded-lg p-gutter-md flex flex-col justify-between gap-gutter-md">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeConv.id}
                  initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  className="flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-border">
                    <h2 className="font-headline text-title-md text-midnight">Extracted Lead Info</h2>
                    <span className="font-mono text-label-sm text-royal-blue tabular-nums">
                      <AnimatedNumber value={activeConv.score} />/100
                    </span>
                  </div>
                  <div className="divide-y divide-border text-body-sm">
                    {[
                      ['Intent', activeConv.extracted.intent],
                      ['Property Type', activeConv.extracted.propertyType],
                      ['Location', activeConv.extracted.location],
                      ['Budget', activeConv.extracted.budget],
                      ['Bedrooms', activeConv.extracted.bedrooms],
                      ['Timeline', activeConv.extracted.timeline],
                      ['Payment Type', activeConv.extracted.paymentType],
                    ].map(([k, v]) => (
                      <div key={k} className="py-2 flex justify-between gap-2">
                        <span className="text-slate-gray">{k}</span>
                        <span className="text-midnight font-medium text-right">{v}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="flex flex-col gap-2 pt-2 border-t border-border">
                {activeConv.leadSubmitted && activeConv.createdLeadId ? (
                  <button
                    type="button"
                    onClick={() => navigate('lead-details', activeConv.createdLeadId)}
                    className="h-11 w-full rounded bg-success-tint text-on-success-tint font-body text-label-md"
                  >
                    View Created Lead ({activeConv.createdLeadId})
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmOpen(true)}
                    className="h-11 w-full rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                  >
                    Review &amp; Submit Lead
                  </button>
                )}
                <span className="text-body-sm text-slate-gray text-center">
                  Syncs structured fields to /api/leads
                </span>
              </div>
            </aside>
          )}
        </section>
      </div>

      {/* CONFIRM SUBMIT LEAD MODAL */}
      <AnimatedModal
        open={confirmOpen && Boolean(activeConv)}
        onClose={() => setConfirmOpen(false)}
        maxWidthClass="max-w-md"
        panelClassName="bg-pure-white rounded-lg border border-border p-gutter-lg flex flex-col gap-gutter-md shadow-2xl"
        ariaLabel="Confirm and Create Lead"
      >
        {activeConv && (
          <>
            <h3 className="font-headline text-title-lg text-midnight">Confirm &amp; Create Lead</h3>
            <div className="p-gutter-md rounded bg-cloud-white border border-border text-body-sm flex flex-col gap-1">
              <div>
                <strong>{activeConv.visitorName}</strong> · {activeConv.phone}
              </div>
              <div>
                {activeConv.extracted.bedrooms} {activeConv.extracted.propertyType} in{' '}
                {activeConv.extracted.location}
              </div>
              <div>
                Budget: {activeConv.extracted.budget} · Score {activeConv.score}/100
              </div>
            </div>
            <label className="flex items-start gap-2 text-body-sm text-midnight">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-1 rounded border-border text-royal-blue"
              />
              <span>Customer consented to property follow-up under UAE PDPL.</span>
            </label>
            <div className="flex gap-gutter-sm">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="flex-1 h-10 rounded border border-border text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submittingLead}
                onClick={handleSubmitLead}
                className="flex-1 h-10 rounded bg-royal-blue text-on-royal-blue text-label-md"
              >
                {submittingLead ? 'Submitting...' : 'Submit Lead'}
              </button>
            </div>
          </>
        )}
      </AnimatedModal>

      {/* CHATBOT SETTINGS MODAL */}
      <AnimatedModal
        open={settingsOpen && Boolean(settings)}
        onClose={() => setSettingsOpen(false)}
        maxWidthClass="max-w-lg"
        panelClassName="bg-pure-white rounded-lg border border-border p-gutter-lg flex flex-col gap-gutter-md shadow-2xl"
        ariaLabel="Chatbot Management Controls"
      >
        {settings && (
          <>
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <h3 className="font-headline text-title-lg text-midnight">
                Chatbot Management Controls
              </h3>
              <button type="button" onClick={() => setSettingsOpen(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <label className="flex items-center justify-between p-gutter-sm rounded bg-cloud-white border border-border">
              <span className="text-label-md text-midnight">Enable AI Chatbot Widget</span>
              <input
                type="checkbox"
                checked={settings.chatbot.enabled}
                onChange={(e) =>
                  setSettings((prev) =>
                    prev
                      ? { ...prev, chatbot: { ...prev.chatbot, enabled: e.target.checked } }
                      : prev,
                  )
                }
              />
            </label>
            <div className="flex flex-col gap-1">
              <label className="text-label-md text-midnight">Welcome Message</label>
              <textarea
                rows={3}
                value={settings.chatbot.greetingMessage}
                onChange={(e) =>
                  setSettings((prev) =>
                    prev
                      ? {
                          ...prev,
                          chatbot: { ...prev.chatbot, greetingMessage: e.target.value },
                        }
                      : prev,
                  )
                }
                className="p-2 rounded border border-border text-body-sm"
              />
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  await apiFetch('/api/settings', {
                    method: 'PUT',
                    body: JSON.stringify({ chatbot: settings.chatbot }),
                  });
                  setSettingsOpen(false);
                  showToast('Chatbot settings saved.', 'success');
                } catch (err) {
                  showToast((err as Error).message, 'error');
                }
              }}
              className="h-10 rounded bg-royal-blue text-on-royal-blue text-label-md"
            >
              Save Settings
            </button>
          </>
        )}
      </AnimatedModal>
    </AgencyShell>
  );
};
