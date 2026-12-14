import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { PlatformAdminShell } from '../../../components/Shell/PlatformAdminShell';
import { useApp } from '../../../context/AppContext';
import {
  AnimatedModal,
  AnimatedNumber,
  FadeIn,
  StaggerContainer,
  StaggerItem,
} from '../../../components/motion';
import { MOTION_DURATIONS, MOTION_EASINGS } from '../../../animations/motion-config';
import type { HealthService, PlatformAgency, PlatformAlert } from '../../../types';

export const PlatformAdminDashboardPage: React.FC = () => {
  const {
    platformAgencies,
    setPlatformAgencies,
    platformUsers,
    auditLogs,
    healthServices,
    setHealthServices,
    platformAlerts,
    setPlatformAlerts,
    apiFetch,
    showToast,
    navigate,
  } = useApp();

  const [search, setSearch] = useState('');
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [suspendTarget, setSuspendTarget] = useState<PlatformAgency | null>(null);
  const [suspendReason, setSuspendReason] = useState('');

  const filteredAgencies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return platformAgencies.filter(
      (a) =>
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q) ||
        a.adminEmail.toLowerCase().includes(q),
    );
  }, [platformAgencies, search]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return platformUsers.filter(
      (u) =>
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.agencyName.toLowerCase().includes(q),
    );
  }, [platformUsers, search]);

  const totalMrr = platformAgencies.reduce((s, a) => s + a.mrrAed, 0);
  const totalAiChats = platformAgencies.reduce((s, a) => s + a.aiChatsMonth, 0);
  const activeAgencies = platformAgencies.filter((a) => a.status === 'ACTIVE').length;

  const runHealthCheck = async () => {
    setCheckingHealth(true);
    try {
      const res = await apiFetch<{ healthServices: HealthService[] }>(
        '/api/platform/health-check',
        { method: 'POST' },
      );
      setHealthServices(res.healthServices);
      showToast('All platform services probed.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setCheckingHealth(false);
    }
  };

  const toggleAgencyStatus = async () => {
    if (!suspendTarget) return;
    const nextStatus = suspendTarget.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    if (nextStatus === 'SUSPENDED' && !suspendReason.trim()) {
      showToast('Please enter a suspension reason for the audit log.', 'error');
      return;
    }
    try {
      const res = await apiFetch<{ agency: PlatformAgency }>(
        `/api/platform/agencies/${suspendTarget.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: nextStatus,
            suspensionReason: suspendReason.trim() || 'Reactivated by Platform Admin',
          }),
        },
      );
      setPlatformAgencies((prev) =>
        prev.map((a) => (a.id === res.agency.id ? res.agency : a)),
      );
      setSuspendTarget(null);
      setSuspendReason('');
      showToast(`Agency ${res.agency.name} is now ${nextStatus}.`, 'info');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const ackAlert = async (alert: PlatformAlert) => {
    try {
      await apiFetch(`/api/platform/alerts/${alert.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ acknowledged: true }),
      });
      setPlatformAlerts((prev) =>
        prev.map((a) => (a.id === alert.id ? { ...a, acknowledged: true } : a)),
      );
      showToast('Alert acknowledged.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <PlatformAdminShell
      breadcrumb="Overview"
      searchValue={search}
      onSearchChange={setSearch}
    >
      <div className="max-w-[1440px] mx-auto flex flex-col gap-gutter-lg">
        {/* HEADER + QUICK ACTIONS */}
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-md text-midnight">
              Platform Administration Overview
            </h1>
            <p className="font-body text-body-md text-slate-gray">
              Monitor multi-tenant UAE brokerages, Gemini AI token usage, and infrastructure health.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => navigate('platform-agencies')}
              className="h-10 px-gutter-md rounded border border-border bg-pure-white text-label-md text-deep-navy hover:bg-cloud-white"
            >
              Manage Agencies
            </button>
            <button
              type="button"
              onClick={() => navigate('platform-users')}
              className="h-10 px-gutter-md rounded border border-border bg-pure-white text-label-md text-deep-navy hover:bg-cloud-white"
            >
              Manage Users
            </button>
            <button
              type="button"
              onClick={() => navigate('platform-analytics')}
              className="h-10 px-gutter-md rounded border border-border bg-pure-white text-label-md text-deep-navy hover:bg-cloud-white"
            >
              Platform Analytics
            </button>
            <button
              type="button"
              onClick={() => navigate('platform-ai-monitoring')}
              className="h-10 px-gutter-md rounded border border-border bg-pure-white text-label-md text-deep-navy hover:bg-cloud-white"
            >
              AI Monitoring
            </button>
            <button
              type="button"
              onClick={() => navigate('platform-integrations')}
              className="h-10 px-gutter-md rounded border border-border bg-pure-white text-label-md text-deep-navy hover:bg-cloud-white"
            >
              Integrations
            </button>
            <button
              type="button"
              onClick={() => navigate('platform-activity-logs')}
              className="h-10 px-gutter-md rounded border border-border bg-pure-white text-label-md text-deep-navy hover:bg-cloud-white"
            >
              Activity Logs
            </button>
            <button
              type="button"
              onClick={() => navigate('platform-support')}
              className="h-10 px-gutter-md rounded border border-border bg-pure-white text-label-md text-deep-navy hover:bg-cloud-white"
            >
              Support
            </button>
            <button
              type="button"
              onClick={() => navigate('platform-notifications')}
              className="h-10 px-gutter-md rounded border border-border bg-pure-white text-label-md text-deep-navy hover:bg-cloud-white"
            >
              Notifications
            </button>
            <button
              type="button"
              onClick={() => navigate('platform-profile')}
              className="h-10 px-gutter-md rounded border border-border bg-pure-white text-label-md text-deep-navy hover:bg-cloud-white"
            >
              My Profile
            </button>
            <button
              type="button"
              onClick={() => navigate('platform-system-health')}
              className="h-10 px-gutter-md rounded border border-border bg-pure-white text-label-md text-deep-navy hover:bg-cloud-white"
            >
              System Health
            </button>
            <button
              type="button"
              onClick={runHealthCheck}
              disabled={checkingHealth}
              className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue text-label-md hover:bg-royal-blue-hover"
            >
              {checkingHealth ? 'Checking...' : 'Check System Health'}
            </button>
          </div>
        </section>

        {/* 6 KPI CARDS */}
        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-gutter-md">
          {[
            { label: 'Total Tenants', val: platformAgencies.length, prefix: '' },
            { label: 'Active Agencies', val: activeAgencies, prefix: '' },
            { label: 'Platform Users', val: platformUsers.length, prefix: '' },
            { label: 'Monthly Recurring', val: totalMrr, prefix: 'AED ' },
            { label: 'AI Chats (30D)', val: totalAiChats, prefix: '' },
            {
              label: 'Unacked Alerts',
              val: platformAlerts.filter((a) => !a.acknowledged).length,
              prefix: '',
            },
          ].map((k) => (
            <StaggerItem
              key={k.label}
              className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover"
            >
              <span className="text-body-sm text-slate-gray">{k.label}</span>
              <div className="font-headline text-title-lg text-midnight tabular-nums mt-1">
                <AnimatedNumber value={k.val} prefix={k.prefix} />
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* AI USAGE + SYSTEM HEALTH */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg">
          <div className="xl:col-span-6 bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-title-lg text-midnight">
              AI Usage Monitoring (Gemini Qualification)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
              {[
                ['AI Threads', totalAiChats.toLocaleString()],
                ['Avg Latency', '185 ms'],
                ['Success Rate', '99.7%'],
                ['Cost / 1K Leads', 'AED 14.2'],
              ].map(([lbl, v]) => (
                <div key={lbl} className="p-3 rounded bg-cloud-white border border-border">
                  <div className="text-body-sm text-slate-gray">{lbl}</div>
                  <div className="font-headline text-title-md text-royal-blue mt-1">{v}</div>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-2 pt-2">
              {platformAgencies.slice(0, 4).map((ag, idx) => {
                const pct = Math.min(100, Math.round((ag.aiChatsMonth / 5000) * 100));
                return (
                  <div key={ag.id} className="flex flex-col gap-1">
                    <div className="flex justify-between text-body-sm">
                      <span className="text-midnight">{ag.name}</span>
                      <span className="font-mono text-slate-gray">
                        <AnimatedNumber value={ag.aiChatsMonth} /> chats
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-cloud-white overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{
                          duration: MOTION_DURATIONS.chart,
                          delay: 0.08 + idx * 0.05,
                          ease: MOTION_EASINGS.easeOut,
                        }}
                        className="h-full bg-royal-blue rounded-full"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="xl:col-span-6 bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-midnight">System Health</h2>
              <button
                type="button"
                onClick={runHealthCheck}
                className="text-label-md text-royal-blue hover:underline"
              >
                Check Now
              </button>
            </div>
            <div className="divide-y divide-border">
              {healthServices.map((svc) => (
                <div key={svc.id} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-body text-label-md text-midnight">{svc.name}</div>
                    <div className="font-mono text-label-sm text-slate-gray">
                      {svc.latencyMs}ms · Uptime {svc.uptime}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full font-mono text-label-sm ${
                      svc.status === 'OPERATIONAL'
                        ? 'bg-success-tint text-on-success-tint'
                        : 'bg-warning-tint text-on-warning-tint'
                    }`}
                  >
                    {svc.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* AGENCY OVERVIEW TABLE */}
        <FadeIn delay={0.05} className="bg-pure-white border border-border rounded-lg overflow-hidden">
          <div className="p-gutter-lg border-b border-border flex items-center justify-between">
            <h2 className="font-headline text-title-lg text-midnight">Agency Overview</h2>
            <button
              type="button"
              onClick={() => navigate('platform-agencies')}
              className="text-label-md text-royal-blue hover:underline"
            >
              Open Full Directory →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead className="bg-cloud-white border-b border-border">
                <tr>
                  <th className="py-2 px-4 text-label-md text-deep-navy">Agency</th>
                  <th className="py-2 px-4 text-label-md text-deep-navy">Plan</th>
                  <th className="py-2 px-4 text-label-md text-deep-navy">Agents</th>
                  <th className="py-2 px-4 text-label-md text-deep-navy">MRR</th>
                  <th className="py-2 px-4 text-label-md text-deep-navy">Status</th>
                  <th className="py-2 px-4 text-right text-label-md text-deep-navy">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredAgencies.map((a) => (
                  <tr key={a.id} className="hover:bg-cloud-white">
                    <td className="py-2 px-4">
                      <div className="font-medium text-midnight">{a.name}</div>
                      <div className="text-body-sm text-slate-gray">
                        {a.city} · {a.reraOrn}
                      </div>
                    </td>
                    <td className="py-2 px-4 text-body-sm">{a.plan}</td>
                    <td className="py-2 px-4 font-mono text-body-sm">{a.agentsCount}</td>
                    <td className="py-2 px-4 font-mono text-body-sm">
                      AED {a.mrrAed.toLocaleString()}
                    </td>
                    <td className="py-2 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full font-mono text-label-sm ${
                          a.status === 'ACTIVE'
                            ? 'bg-success-tint text-on-success-tint'
                            : a.status === 'SUSPENDED'
                              ? 'bg-error/10 text-error'
                              : 'bg-warning-tint text-on-warning-tint'
                        }`}
                      >
                        {a.status}
                      </span>
                    </td>
                    <td className="py-2 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSuspendTarget(a)}
                        className="h-8 px-3 rounded border border-border text-label-sm hover:border-royal-blue"
                      >
                        {a.status === 'SUSPENDED' ? 'Activate' : 'Suspend'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </FadeIn>

        {/* USER OVERVIEW + ALERTS + AUDIT LOGS */}
        <FadeIn delay={0.08} className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-lg">
          <div className="xl:col-span-7 bg-pure-white border border-border rounded-lg overflow-hidden">
            <div className="p-gutter-lg border-b border-border flex items-center justify-between">
              <h2 className="font-headline text-title-lg text-midnight">User Overview</h2>
              <button
                type="button"
                onClick={() => navigate('platform-users')}
                className="text-label-md text-royal-blue hover:underline"
              >
                Full Directory →
              </button>
            </div>
            <div className="divide-y divide-border">
              {filteredUsers.slice(0, 5).map((u) => (
                <div key={u.id} className="p-gutter-md flex items-center justify-between text-body-sm">
                  <div>
                    <div className="font-medium text-midnight">{u.name}</div>
                    <div className="text-slate-gray">
                      {u.email} · {u.agencyName}
                    </div>
                  </div>
                  <span className="font-mono text-label-sm text-royal-blue">{u.role}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="xl:col-span-5 flex flex-col gap-gutter-lg">
            <div className="bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-3">
              <h2 className="font-headline text-title-lg text-midnight">Administrative Alerts</h2>
              {platformAlerts.map((al) => (
                <div
                  key={al.id}
                  className="p-3 rounded bg-cloud-white border border-border flex items-center justify-between gap-2 text-body-sm"
                >
                  <div>
                    <div className="font-medium text-midnight">{al.title}</div>
                    <div className="text-slate-gray">
                      {al.source} · {al.timestamp}
                    </div>
                  </div>
                  {!al.acknowledged && (
                    <button
                      type="button"
                      onClick={() => void ackAlert(al)}
                      className="px-2 py-1 rounded bg-royal-blue text-on-royal-blue text-label-sm shrink-0"
                    >
                      Acknowledge
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-3">
              <h2 className="font-headline text-title-lg text-midnight">Platform Activity Logs</h2>
              {auditLogs.slice(0, 4).map((log) => (
                <div key={log.id} className="text-body-sm border-b border-border pb-2 last:border-b-0">
                  <div className="flex justify-between font-mono text-label-sm text-deep-navy">
                    <span>{log.action}</span>
                    <span className="text-slate-gray">{log.timestamp}</span>
                  </div>
                  <div className="text-slate-gray">
                    {log.target} — {log.details}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </FadeIn>
      </div>

      {/* SUSPEND / ACTIVATE MODAL */}
      <AnimatedModal
        open={Boolean(suspendTarget)}
        onClose={() => setSuspendTarget(null)}
        maxWidthClass="max-w-md"
        panelClassName="p-gutter-lg flex flex-col gap-gutter-md"
        ariaLabel="Suspend or activate agency"
      >
        {suspendTarget && (
          <>
            <h3 className="font-headline text-title-lg text-midnight">
              {suspendTarget.status === 'SUSPENDED' ? 'Activate' : 'Suspend'} {suspendTarget.name}
            </h3>
            {suspendTarget.status !== 'SUSPENDED' && (
              <textarea
                rows={3}
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                placeholder="Required suspension audit reason..."
                className="p-3 rounded border border-border"
              />
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSuspendTarget(null)}
                className="h-9 px-4 rounded border border-border"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={toggleAgencyStatus}
                className="h-9 px-4 rounded bg-royal-blue text-on-royal-blue"
              >
                Confirm
              </button>
            </div>
          </>
        )}
      </AnimatedModal>
    </PlatformAdminShell>
  );
};
