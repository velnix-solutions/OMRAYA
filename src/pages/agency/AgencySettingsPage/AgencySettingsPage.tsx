import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { collapseVariants } from '../../../animations/variants';
import { AgencyShell } from '../../../components/Shell/AgencyShell';
import { AnimatedModal } from '../../../components/motion/AnimatedModal';
import { SkeletonShimmer } from '../../../components/motion/SkeletonShimmer';
import { useApp } from '../../../context/AppContext';
import type { AgencySettingsState, LeadStatus } from '../../../types';

type SettingsSection =
  | 'general'
  | 'profile'
  | 'team'
  | 'leads'
  | 'chatbot'
  | 'qualification'
  | 'assignment'
  | 'notifications'
  | 'integrations'
  | 'security';

const SECTIONS: Array<{ key: SettingsSection; label: string; icon: string }> = [
  { key: 'general', label: 'General & Locale', icon: 'tune' },
  { key: 'profile', label: 'Brokerage Profile', icon: 'apartment' },
  { key: 'team', label: 'Team & Capacity', icon: 'groups' },
  { key: 'leads', label: 'Lead Defaults', icon: 'filter_alt' },
  { key: 'chatbot', label: 'AI Chatbot', icon: 'smart_toy' },
  { key: 'qualification', label: 'Qualification Scoring', icon: 'analytics' },
  { key: 'assignment', label: 'Assignment Routing', icon: 'route' },
  { key: 'notifications', label: 'Notifications', icon: 'notifications' },
  { key: 'integrations', label: 'Portal Integrations', icon: 'hub' },
  { key: 'security', label: 'Security & Compliance', icon: 'shield' },
];

export const AgencySettingsPage: React.FC = () => {
  const { activeRole, settings, setSettings, apiFetch, showToast } = useApp();
  const [section, setSection] = useState<SettingsSection>('general');
  const [draft, setDraft] = useState<AgencySettingsState | null>(settings);
  const [dirty, setDirty] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (settings && !dirty) {
      setDraft(settings);
    }
  }, [settings, dirty]);

  const isLocked = activeRole !== 'AGENCY_ADMIN' && activeRole !== 'PLATFORM_ADMIN';
  const prefersReduced = useReducedMotion();

  if (!draft) {
    return (
      <AgencyShell breadcrumb="Agency Settings">
        <div className="p-gutter-xl bg-pure-white border border-border rounded-lg flex flex-col gap-3">
          <SkeletonShimmer className="h-6 w-48 rounded" />
          <SkeletonShimmer count={3} className="flex flex-col gap-3" itemClassName="h-12 rounded" />
        </div>
      </AgencyShell>
    );
  }

  const weightSum =
    Number(draft.qualification.weightBudget) +
    Number(draft.qualification.weightTimeline) +
    Number(draft.qualification.weightIntent) +
    Number(draft.qualification.weightReadiness) +
    Number(draft.qualification.weightProfile);

  const weightsInvalid = weightSum !== 100;

  const updateDraft = (updater: (prev: AgencySettingsState) => AgencySettingsState) => {
    if (isLocked) return;
    setDraft((prev) => (prev ? updater(prev) : prev));
    setDirty(true);
  };

  const persistSettings = async () => {
    if (weightsInvalid) {
      showToast(`Qualification weights must total 100% (currently ${weightSum}%).`, 'error');
      return;
    }
    try {
      const res = await apiFetch<{ settings: AgencySettingsState }>('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(draft),
      });
      setSettings(res.settings);
      setDraft(res.settings);
      setDirty(false);
      setConfirmOpen(false);
      showToast('Agency settings saved.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <AgencyShell breadcrumb="Agency Settings">
      <div className="max-w-[1440px] mx-auto flex flex-col gap-gutter-lg">
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-md text-midnight">Agency Settings</h1>
            <p className="font-body text-body-md text-slate-gray">
              Configure AI qualification scoring, portal webhooks, routing SLAs, and compliance.
            </p>
          </div>
          <div className="flex gap-gutter-sm">
            {dirty && (
              <button
                type="button"
                onClick={() => {
                  setDraft(settings);
                  setDirty(false);
                }}
                className="h-10 px-gutter-md rounded border border-border bg-pure-white text-label-md"
              >
                Discard Changes
              </button>
            )}
            <button
              type="button"
              disabled={isLocked || !dirty || weightsInvalid}
              onClick={() => {
                if (section === 'security' || section === 'qualification') {
                  setConfirmOpen(true);
                } else {
                  void persistSettings();
                }
              }}
              className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue text-label-md hover:bg-royal-blue-hover disabled:opacity-50"
            >
              Save Changes
            </button>
          </div>
        </section>

        {isLocked && (
          <div className="p-gutter-md rounded bg-warning-tint text-on-warning-tint text-body-sm flex items-center gap-2">
            <span className="material-symbols-outlined text-title-md">lock</span>
            <span>
              Settings are locked in read-only mode for non-Admin roles. Switch to Agency Admin to
              modify configuration.
            </span>
          </div>
        )}

        <AnimatePresence initial={false}>
          {dirty && (
            <motion.div
              variants={prefersReduced ? undefined : collapseVariants}
              initial={prefersReduced ? { opacity: 1 } : 'hidden'}
              animate={prefersReduced ? { opacity: 1 } : 'visible'}
              exit={prefersReduced ? { opacity: 0 } : 'exit'}
              className="overflow-hidden"
            >
              <div className="p-gutter-sm rounded bg-blue-tint text-on-blue-tint text-body-sm flex items-center justify-between">
                <span>You have unsaved configuration changes.</span>
                <span className="font-mono text-label-sm">UNSAVED</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* 10-SECTION LEFT NAV */}
          <nav className="lg:col-span-3 bg-pure-white border border-border rounded-lg p-gutter-sm flex flex-col gap-1">
            {SECTIONS.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setSection(s.key)}
                className={`relative h-10 px-gutter-sm rounded flex items-center gap-2 text-left text-label-md transition-colors ${
                  section === s.key
                    ? 'text-on-deep-navy'
                    : 'text-slate-gray hover:bg-cloud-white hover:text-midnight'
                }`}
              >
                {section === s.key && (
                  <motion.span
                    layoutId="settings-nav-pill"
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 rounded bg-deep-navy"
                  />
                )}
                <span className="relative z-10 material-symbols-outlined text-title-md">{s.icon}</span>
                <span className="relative z-10 truncate">{s.label}</span>
              </button>
            ))}
          </nav>

          {/* SECTION PANEL */}
          <div className="lg:col-span-9 bg-pure-white border border-border rounded-lg p-gutter-lg">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={section}
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="flex flex-col gap-gutter-md"
              >
            {section === 'general' && (
              <>
                <h2 className="font-headline text-title-lg text-midnight">General &amp; Locale</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <label className="flex flex-col gap-1 text-label-md">
                    Agency Name
                    <input
                      disabled={isLocked}
                      value={draft.general.agencyName}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          general: { ...p.general, agencyName: e.target.value },
                        }))
                      }
                      className="h-10 px-3 rounded border border-border"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-label-md">
                    RERA ORN
                    <input
                      disabled={isLocked}
                      value={draft.general.reraOrn}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          general: { ...p.general, reraOrn: e.target.value },
                        }))
                      }
                      className="h-10 px-3 rounded border border-border font-mono"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-label-md">
                    Primary Timezone
                    <input
                      disabled={isLocked}
                      value={draft.general.primaryTimezone}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          general: { ...p.general, primaryTimezone: e.target.value },
                        }))
                      }
                      className="h-10 px-3 rounded border border-border"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-label-md">
                    Currency
                    <input
                      disabled={isLocked}
                      value={draft.general.currency}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          general: { ...p.general, currency: e.target.value },
                        }))
                      }
                      className="h-10 px-3 rounded border border-border"
                    />
                  </label>
                </div>
              </>
            )}

            {section === 'profile' && (
              <>
                <h2 className="font-headline text-title-lg text-midnight">Brokerage Profile</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <label className="flex flex-col gap-1 text-label-md">
                    Website
                    <input
                      disabled={isLocked}
                      value={draft.profile.website}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          profile: { ...p.profile, website: e.target.value },
                        }))
                      }
                      className="h-10 px-3 rounded border border-border"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-label-md">
                    Concierge Email
                    <input
                      disabled={isLocked}
                      value={draft.profile.supportEmail}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          profile: { ...p.profile, supportEmail: e.target.value },
                        }))
                      }
                      className="h-10 px-3 rounded border border-border"
                    />
                  </label>
                  <label className="sm:col-span-2 flex flex-col gap-1 text-label-md">
                    Office Address
                    <input
                      disabled={isLocked}
                      value={draft.profile.officeAddress}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          profile: { ...p.profile, officeAddress: e.target.value },
                        }))
                      }
                      className="h-10 px-3 rounded border border-border"
                    />
                  </label>
                </div>
              </>
            )}

            {section === 'team' && (
              <>
                <h2 className="font-headline text-title-lg text-midnight">Team &amp; Capacity</h2>
                <label className="flex flex-col gap-1 text-label-md max-w-xs">
                  Default Max Active Leads per Advisor
                  <input
                    type="number"
                    disabled={isLocked}
                    value={draft.team.defaultCapacity}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        team: { ...p.team, defaultCapacity: Number(e.target.value) },
                      }))
                    }
                    className="h-10 px-3 rounded border border-border"
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded bg-cloud-white border border-border">
                  <span>Require RERA BRN before activating agent</span>
                  <input
                    type="checkbox"
                    disabled={isLocked}
                    checked={draft.team.requireReraId}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        team: { ...p.team, requireReraId: e.target.checked },
                      }))
                    }
                  />
                </label>
              </>
            )}

            {section === 'leads' && (
              <>
                <h2 className="font-headline text-title-lg text-midnight">Lead Defaults</h2>
                <label className="flex items-center justify-between p-3 rounded bg-cloud-white border border-border">
                  <span>Auto-detect duplicate phone/email on manual entry</span>
                  <input
                    type="checkbox"
                    disabled={isLocked}
                    checked={draft.leads.autoDuplicateCheck}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        leads: { ...p.leads, autoDuplicateCheck: e.target.checked },
                      }))
                    }
                  />
                </label>
                <label className="flex flex-col gap-1 text-label-md max-w-xs">
                  Default Pipeline Stage
                  <select
                    disabled={isLocked}
                    value={draft.leads.defaultPipelineStage}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        leads: {
                          ...p.leads,
                          defaultPipelineStage: e.target.value as LeadStatus,
                        },
                      }))
                    }
                    className="h-10 px-3 rounded border border-border"
                  >
                    <option value="NEW">NEW</option>
                    <option value="QUALIFIED">QUALIFIED</option>
                  </select>
                </label>
              </>
            )}

            {section === 'chatbot' && (
              <>
                <h2 className="font-headline text-title-lg text-midnight">AI Chatbot</h2>
                <label className="flex flex-col gap-1 text-label-md">
                  Assistant Persona Name
                  <input
                    disabled={isLocked}
                    value={draft.chatbot.botName}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        chatbot: { ...p.chatbot, botName: e.target.value },
                      }))
                    }
                    className="h-10 px-3 rounded border border-border"
                  />
                </label>
                <label className="flex flex-col gap-1 text-label-md">
                  Welcome Message
                  <textarea
                    rows={3}
                    disabled={isLocked}
                    value={draft.chatbot.greetingMessage}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        chatbot: { ...p.chatbot, greetingMessage: e.target.value },
                      }))
                    }
                    className="p-3 rounded border border-border"
                  />
                </label>
              </>
            )}

            {section === 'qualification' && (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="font-headline text-title-lg text-midnight">
                    Qualification Scoring Weights
                  </h2>
                  <span
                    className={`px-3 py-1 rounded-full font-mono text-label-sm ${
                      weightsInvalid
                        ? 'bg-error text-on-error'
                        : 'bg-success-tint text-on-success-tint'
                    }`}
                  >
                    Total Weight: {weightSum}% (Must equal 100%)
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
                  {(
                    [
                      ['weightBudget', 'Budget Fit (%)'],
                      ['weightTimeline', 'Timeline Urgency (%)'],
                      ['weightIntent', 'Purchase Intent (%)'],
                      ['weightReadiness', 'Cash / Mortgage Readiness (%)'],
                      ['weightProfile', 'Profile Completeness (%)'],
                    ] as const
                  ).map(([field, label]) => (
                    <label key={field} className="flex flex-col gap-1 text-label-md">
                      {label}
                      <input
                        type="number"
                        min={0}
                        max={100}
                        disabled={isLocked}
                        value={draft.qualification[field]}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            qualification: {
                              ...p.qualification,
                              [field]: Number(e.target.value),
                            },
                          }))
                        }
                        className="h-10 px-3 rounded border border-border font-mono"
                      />
                    </label>
                  ))}
                </div>
              </>
            )}

            {section === 'assignment' && (
              <>
                <h2 className="font-headline text-title-lg text-midnight">Assignment Routing</h2>
                <label className="flex flex-col gap-1 text-label-md max-w-sm">
                  Default Routing Mode
                  <select
                    disabled={isLocked}
                    value={draft.assignment.mode}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        assignment: {
                          ...p.assignment,
                          mode: e.target.value as AgencySettingsState['assignment']['mode'],
                        },
                      }))
                    }
                    className="h-10 px-3 rounded border border-border"
                  >
                    <option value="LOCATION_SPECIALTY">Location &amp; Specialty Match</option>
                    <option value="WORKLOAD_BALANCED">Workload Balanced</option>
                    <option value="ROUND_ROBIN">Round Robin</option>
                  </select>
                </label>
                <label className="flex items-center justify-between p-3 rounded bg-cloud-white border border-border">
                  <span>Auto-assign new qualified leads immediately</span>
                  <input
                    type="checkbox"
                    disabled={isLocked}
                    checked={draft.assignment.autoAssignNewLeads}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        assignment: { ...p.assignment, autoAssignNewLeads: e.target.checked },
                      }))
                    }
                  />
                </label>
              </>
            )}

            {section === 'notifications' && (
              <>
                <h2 className="font-headline text-title-lg text-midnight">Notifications</h2>
                <label className="flex items-center justify-between p-3 rounded bg-cloud-white border border-border">
                  <span>Instant WhatsApp advisor handoff alerts</span>
                  <input
                    type="checkbox"
                    disabled={isLocked}
                    checked={draft.notifications.instantWhatsappHandoff}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        notifications: {
                          ...p.notifications,
                          instantWhatsappHandoff: e.target.checked,
                        },
                      }))
                    }
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded bg-cloud-white border border-border">
                  <span>Overdue follow-up escalation emails</span>
                  <input
                    type="checkbox"
                    disabled={isLocked}
                    checked={draft.notifications.overdueFollowupEmail}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        notifications: {
                          ...p.notifications,
                          overdueFollowupEmail: e.target.checked,
                        },
                      }))
                    }
                  />
                </label>
              </>
            )}

            {section === 'integrations' && (
              <>
                <h2 className="font-headline text-title-lg text-midnight">Portal Integrations</h2>
                {(
                  [
                    ['propertyFinderConnected', 'Property Finder Webhook Sync'],
                    ['bayutConnected', 'Bayut Lead Feed'],
                    ['dubizzleConnected', 'Dubizzle Ingestion'],
                    ['whatsappBusinessConnected', 'WhatsApp Business Cloud API'],
                    ['hubspotSync', 'HubSpot Two-Way CRM Sync'],
                  ] as const
                ).map(([k, lbl]) => (
                  <label
                    key={k}
                    className="flex items-center justify-between p-3 rounded bg-cloud-white border border-border"
                  >
                    <span>{lbl}</span>
                    <input
                      type="checkbox"
                      disabled={isLocked}
                      checked={draft.integrations[k]}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          integrations: { ...p.integrations, [k]: e.target.checked },
                        }))
                      }
                    />
                  </label>
                ))}
              </>
            )}

            {section === 'security' && (
              <>
                <h2 className="font-headline text-title-lg text-midnight">
                  Security &amp; Compliance
                </h2>
                <label className="flex items-center justify-between p-3 rounded bg-cloud-white border border-border">
                  <span>Enforce Multi-Factor Authentication (MFA)</span>
                  <input
                    type="checkbox"
                    disabled={isLocked}
                    checked={draft.security.enforceMfa}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        security: { ...p.security, enforceMfa: e.target.checked },
                      }))
                    }
                  />
                </label>
                <label className="flex flex-col gap-1 text-label-md max-w-xs">
                  Session Timeout (Minutes)
                  <input
                    type="number"
                    disabled={isLocked}
                    value={draft.security.sessionTimeoutMinutes}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        security: {
                          ...p.security,
                          sessionTimeoutMinutes: Number(e.target.value),
                        },
                      }))
                    }
                    className="h-10 px-3 rounded border border-border"
                  />
                </label>
              </>
            )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* SENSITIVE CHANGE CONFIRM MODAL */}
      <AnimatedModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        maxWidthClass="max-w-md"
        panelClassName="bg-pure-white rounded-lg border border-border p-gutter-lg flex flex-col gap-gutter-md shadow-2xl"
        ariaLabel="Confirm Sensitive Configuration Change"
      >
        <h3 className="font-headline text-title-lg text-midnight">
          Confirm Sensitive Configuration Change
        </h3>
        <p className="text-body-sm text-slate-gray">
          Updating AI qualification weights or security policies immediately affects all inbound
          leads and advisor sessions across your agency.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmOpen(false)}
            className="h-10 px-4 rounded border border-border"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void persistSettings()}
            className="h-10 px-5 rounded bg-royal-blue text-on-royal-blue"
          >
            Apply &amp; Save
          </button>
        </div>
      </AnimatedModal>
    </AgencyShell>
  );
};
