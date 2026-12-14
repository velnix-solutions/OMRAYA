import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PlatformAdminShell } from '../../../components/Shell/PlatformAdminShell';
import { useApp } from '../../../context/AppContext';
import { AnimatedModal } from '../../../components/motion/AnimatedModal';
import { AnimatedNumber } from '../../../components/motion/AnimatedNumber';
import { FadeIn } from '../../../components/motion/FadeIn';
import { SkeletonShimmer } from '../../../components/motion/SkeletonShimmer';
import { StaggerContainer, StaggerItem } from '../../../components/motion/StaggerContainer';
import { chartTransition } from '../../../animations/transitions';
import { collapseVariants } from '../../../animations/variants';

type RolePreviewMode = 'PLATFORM_ADMIN' | 'AGENCY_ADMIN' | 'AGENT_BLOCKED';
type HealthMode =
  | 'DEGRADED'
  | 'OPERATIONAL'
  | 'PARTIAL_OUTAGE'
  | 'MAJOR_OUTAGE'
  | 'UNKNOWN'
  | 'LOADING'
  | 'PROVIDER_UNAVAILABLE';
type EnvironmentMode = 'PRODUCTION' | 'STAGING' | 'DEVELOPMENT';
type TimeRangeMode = '1h' | '24h' | '7d' | 'custom';

type ServiceStatus = 'Operational' | 'Degraded' | 'Unavailable' | 'Unknown';
type ServiceCategory =
  | 'Application Services'
  | 'Data Services'
  | 'AI Services'
  | 'Background Services'
  | 'Communication Services';

interface MonitoredService {
  id: string;
  name: string;
  category: ServiceCategory;
  status: ServiceStatus;
  responseTime: string;
  uptime: string;
  lastChecked: string;
  endpoint: string;
  note: string;
}

interface BackgroundJob {
  id: string;
  type: string;
  status: 'Completed' | 'Failed' | 'Processing';
  startedAt: string;
  duration: string;
  retries: number;
  summary: string;
}

interface SystemAlert {
  id: string;
  service: string;
  severity: 'Warning' | 'High' | 'Critical';
  description: string;
  startedAt: string;
  status: 'Active' | 'Acknowledged' | 'Resolved';
}

interface HealthCheckConfig {
  id: string;
  service: string;
  endpoint: string;
  interval: string;
  timeout: string;
  threshold: string;
  alert: string;
  enabled: boolean;
}

interface HistoryTransition {
  id: string;
  service: string;
  prev: ServiceStatus;
  curr: ServiceStatus;
  changedAt: string;
  duration: string;
  detail: string;
}

interface DetailModalState {
  title: string;
  rows: Array<[string, string]>;
}

const BASE_SERVICES: MonitoredService[] = [
  {
    id: 'svc-fe',
    name: 'Frontend Application',
    category: 'Application Services',
    status: 'Operational',
    responseTime: '42 ms',
    uptime: '99.99%',
    lastChecked: '10:49:42 UTC',
    endpoint: '/healthz/frontend',
    note: 'Edge CDN and SSR routes responding normally.',
  },
  {
    id: 'svc-api',
    name: 'Backend API',
    category: 'Application Services',
    status: 'Operational',
    responseTime: '142 ms',
    uptime: '99.94%',
    lastChecked: '10:49:42 UTC',
    endpoint: '/healthz/api',
    note: 'All gateway workers passing readiness probes.',
  },
  {
    id: 'svc-auth',
    name: 'Authentication Service',
    category: 'Application Services',
    status: 'Operational',
    responseTime: '64 ms',
    uptime: '99.98%',
    lastChecked: '10:49:41 UTC',
    endpoint: '/healthz/auth',
    note: 'JWT signing and MFA verification operational.',
  },
  {
    id: 'svc-pg',
    name: 'PostgreSQL Database',
    category: 'Data Services',
    status: 'Operational',
    responseTime: '18 ms',
    uptime: '99.99%',
    lastChecked: '10:49:40 UTC',
    endpoint: '/healthz/postgres',
    note: 'Primary and read replica in sync.',
  },
  {
    id: 'svc-redis',
    name: 'Redis Cache',
    category: 'Data Services',
    status: 'Operational',
    responseTime: '4 ms',
    uptime: '100.00%',
    lastChecked: '10:49:40 UTC',
    endpoint: '/healthz/redis',
    note: 'Hit ratio 96.4%.',
  },
  {
    id: 'svc-ai-prov',
    name: 'Configured AI Provider',
    category: 'AI Services',
    status: 'Operational',
    responseTime: '612 ms',
    uptime: '99.88%',
    lastChecked: '10:49:38 UTC',
    endpoint: '/healthz/ai-provider',
    note: 'OpenAI gpt-4o-mini reachable.',
  },
  {
    id: 'svc-ai-proc',
    name: 'AI Processing Service',
    category: 'AI Services',
    status: 'Operational',
    responseTime: '195 ms',
    uptime: '99.95%',
    lastChecked: '10:49:38 UTC',
    endpoint: '/healthz/ai-worker',
    note: 'Lead qualification pipeline nominal.',
  },
  {
    id: 'svc-workers',
    name: 'Background Job Workers',
    category: 'Background Services',
    status: 'Operational',
    responseTime: '28 ms',
    uptime: '99.96%',
    lastChecked: '10:49:39 UTC',
    endpoint: '/healthz/workers',
    note: '6 of 6 worker pods active.',
  },
  {
    id: 'svc-cron',
    name: 'Scheduled Tasks',
    category: 'Background Services',
    status: 'Operational',
    responseTime: '19 ms',
    uptime: '99.99%',
    lastChecked: '10:49:39 UTC',
    endpoint: '/healthz/scheduler',
    note: 'Daily digest and SLA timers on schedule.',
  },
  {
    id: 'svc-email',
    name: 'Configured Email Service',
    category: 'Communication Services',
    status: 'Degraded',
    responseTime: '1,420 ms',
    uptime: '98.82%',
    lastChecked: '10:49:42 UTC',
    endpoint: '/healthz/smtp',
    note: 'Elevated SMTP relay handshake latency.',
  },
  {
    id: 'svc-webhook',
    name: 'Webhook Processing',
    category: 'Communication Services',
    status: 'Operational',
    responseTime: '88 ms',
    uptime: '99.91%',
    lastChecked: '10:49:41 UTC',
    endpoint: '/healthz/webhooks',
    note: 'Portal lead ingestion queues clear.',
  },
];

const INITIAL_JOBS: BackgroundJob[] = [
  {
    id: 'JOB-98412',
    type: 'AI Lead Qualification',
    status: 'Completed',
    startedAt: '10:48:12 UTC',
    duration: '1.4s',
    retries: 0,
    summary: 'Processed batch without errors.',
  },
  {
    id: 'JOB-98411',
    type: 'Email Digest Dispatch',
    status: 'Failed',
    startedAt: '10:46:50 UTC',
    duration: '12.0s',
    retries: 2,
    summary: 'SMTP relay connection timed out after 12,000 ms (no recipient PII logged).',
  },
  {
    id: 'JOB-98410',
    type: 'Portal Webhook Sync',
    status: 'Processing',
    startedAt: '10:49:18 UTC',
    duration: '24.0s',
    retries: 0,
    summary: 'Syncing inbound property portal events.',
  },
  {
    id: 'JOB-98409',
    type: 'Analytics Rollup',
    status: 'Completed',
    startedAt: '10:40:00 UTC',
    duration: '4.2s',
    retries: 0,
    summary: 'Hourly platform rollup committed.',
  },
];

const INITIAL_ALERTS: SystemAlert[] = [
  {
    id: 'ALT-2041',
    service: 'Configured Email Service',
    severity: 'Warning',
    description: 'SMTP relay response latency exceeded 1,000 ms threshold.',
    startedAt: '10:34:12 UTC',
    status: 'Active',
  },
  {
    id: 'ALT-2039',
    service: 'Configured AI Provider',
    severity: 'High',
    description: 'Brief upstream 429 rate-limit burst resolved automatically.',
    startedAt: '08:12:04 UTC',
    status: 'Resolved',
  },
];

const INITIAL_CONFIG: HealthCheckConfig[] = [
  {
    id: 'cfg-api',
    service: 'Backend API',
    endpoint: '/healthz/api',
    interval: '30s',
    timeout: '5s',
    threshold: '3 failures',
    alert: 'Email + Slack Ops',
    enabled: true,
  },
  {
    id: 'cfg-pg',
    service: 'PostgreSQL Database',
    endpoint: '/healthz/postgres',
    interval: '15s',
    timeout: '3s',
    threshold: '2 failures',
    alert: 'Pager + Email Ops',
    enabled: true,
  },
  {
    id: 'cfg-ai',
    service: 'Configured AI Provider',
    endpoint: '/healthz/ai-provider',
    interval: '60s',
    timeout: '10s',
    threshold: '3 failures',
    alert: 'Email Ops',
    enabled: true,
  },
  {
    id: 'cfg-smtp',
    service: 'Configured Email Service',
    endpoint: '/healthz/smtp',
    interval: '60s',
    timeout: '8s',
    threshold: '2 failures',
    alert: 'Email Ops',
    enabled: true,
  },
];

const INITIAL_HISTORY: HistoryTransition[] = [
  {
    id: 'HIST-1',
    service: 'Configured Email Service',
    prev: 'Operational',
    curr: 'Degraded',
    changedAt: '2026-12-13 10:34:12 UTC',
    duration: '18h 12m',
    detail: 'Latency rose from 180 ms to 1,420 ms.',
  },
  {
    id: 'HIST-2',
    service: 'Configured AI Provider',
    prev: 'Degraded',
    curr: 'Operational',
    changedAt: '2026-12-13 08:19:44 UTC',
    duration: '7m 40s',
    detail: 'Upstream provider latency stabilized.',
  },
  {
    id: 'HIST-3',
    service: 'Backend API',
    prev: 'Degraded',
    curr: 'Operational',
    changedAt: '2026-12-12 22:05:11 UTC',
    duration: '4m 15s',
    detail: 'Auto-scaling added 1 instance during traffic spike.',
  },
];

const API_PRESETS: Record<
  TimeRangeMode,
  {
    latency: string;
    volume: string;
    success: string;
    failed: string;
    errRate: string;
    okPct: number;
    points: string;
    area: string;
    bars: number[];
  }
> = {
  '1h': {
    latency: '128 ms',
    volume: '14,220',
    success: '14,214',
    failed: '6',
    errRate: '0.04%',
    okPct: 99.96,
    points: '10,82 55,78 100,80 145,70 190,68 235,62 280,60 325,58 350,55',
    area: 'M10,82 L55,78 L100,80 L145,70 L190,68 L235,62 L280,60 L325,58 L350,55 L350,105 L10,105 Z',
    bars: [58, 52, 49, 44, 39, 42, 36, 38, 34],
  },
  '24h': {
    latency: '142 ms',
    volume: '284,910',
    success: '284,739',
    failed: '171',
    errRate: '0.06%',
    okPct: 99.94,
    points: '10,88 55,82 100,90 145,74 190,62 235,70 280,58 325,64 350,60',
    area: 'M10,88 L55,82 L100,90 L145,74 L190,62 L235,70 L280,58 L325,64 L350,60 L350,105 L10,105 Z',
    bars: [64, 54, 42, 34, 28, 38, 32, 40, 46],
  },
  '7d': {
    latency: '149 ms',
    volume: '1,912,480',
    success: '1,911,140',
    failed: '1,340',
    errRate: '0.07%',
    okPct: 99.93,
    points: '10,76 55,84 100,72 145,68 190,74 235,64 280,62 325,66 350,61',
    area: 'M10,76 L55,84 L100,72 L145,68 L190,74 L235,64 L280,62 L325,66 L350,61 L350,105 L10,105 Z',
    bars: [52, 48, 38, 44, 32, 30, 36, 34, 40],
  },
  custom: {
    latency: '136 ms',
    volume: '642,100',
    success: '641,780',
    failed: '320',
    errRate: '0.05%',
    okPct: 99.95,
    points: '10,84 55,76 100,78 145,66 190,60 235,64 280,54 325,58 350,52',
    area: 'M10,84 L55,76 L100,78 L145,66 L190,60 L235,64 L280,54 L325,58 L350,52 L350,105 L10,105 Z',
    bars: [60, 50, 44, 36, 34, 32, 30, 36, 38],
  },
};

function badgeForStatus(status: string): string {
  if (status === 'Operational' || status === 'Completed' || status === 'Resolved') {
    return 'bg-success-tint text-on-success-tint';
  }
  if (
    status === 'Degraded' ||
    status === 'Warning' ||
    status === 'Processing' ||
    status === 'Acknowledged'
  ) {
    return 'bg-warning-tint text-on-warning-tint';
  }
  if (
    status === 'Unavailable' ||
    status === 'Failed' ||
    status === 'Critical' ||
    status === 'High' ||
    status === 'Active'
  ) {
    return 'bg-error text-on-error';
  }
  return 'bg-cloud-white border border-border text-slate-gray';
}

export const SystemHealthMonitoringPage: React.FC = () => {
  const { navigate, showToast } = useApp();
  const prefersReduced = useReducedMotion();

  const [roleMode, setRoleMode] = useState<RolePreviewMode>('PLATFORM_ADMIN');
  const [healthMode, setHealthMode] = useState<HealthMode>('DEGRADED');
  const [env, setEnv] = useState<EnvironmentMode>('PRODUCTION');
  const [timeRange, setTimeRange] = useState<TimeRangeMode>('24h');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastCheckTs, setLastCheckTs] = useState('2026-12-13 10:49:42 UTC');

  const [searchQuery, setSearchQuery] = useState('');
  const [serviceCatFilter, setServiceCatFilter] = useState<string>('ALL');
  const [histServiceFilter, setHistServiceFilter] = useState<string>('ALL');
  const [histStatusFilter, setHistStatusFilter] = useState<string>('ALL');

  const [alerts, setAlerts] = useState<SystemAlert[]>(INITIAL_ALERTS);
  const [configs, setConfigs] = useState<HealthCheckConfig[]>(INITIAL_CONFIG);
  const [configErrorBanner, setConfigErrorBanner] = useState(false);
  const [detailModal, setDetailModal] = useState<DetailModalState | null>(null);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = window.setInterval(() => {
      const now = new Date();
      setLastCheckTs(`${now.toISOString().replace('T', ' ').slice(0, 19)} UTC`);
    }, 30000);
    return () => window.clearInterval(timer);
  }, [autoRefresh]);

  const services = useMemo<MonitoredService[]>(() => {
    return BASE_SERVICES.map((svc) => {
      if (healthMode === 'OPERATIONAL') {
        if (svc.id === 'svc-email') {
          return { ...svc, status: 'Operational', responseTime: '165 ms' };
        }
        return svc;
      }
      if (healthMode === 'PARTIAL_OUTAGE') {
        if (svc.id === 'svc-email') {
          return { ...svc, status: 'Unavailable', responseTime: 'Timed out' };
        }
        return svc;
      }
      if (healthMode === 'MAJOR_OUTAGE') {
        if (svc.id === 'svc-email' || svc.id === 'svc-api') {
          return { ...svc, status: 'Unavailable', responseTime: 'Timed out' };
        }
        return svc;
      }
      if (healthMode === 'UNKNOWN') {
        if (svc.id === 'svc-email' || svc.id === 'svc-api') {
          return { ...svc, status: 'Unknown', responseTime: 'Stale' };
        }
        return svc;
      }
      return svc;
    });
  }, [healthMode]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return services.filter((s) => {
      const matchCat = serviceCatFilter === 'ALL' || s.category === serviceCatFilter;
      const matchQ =
        !q || s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [services, serviceCatFilter, searchQuery]);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return INITIAL_JOBS;
    return INITIAL_JOBS.filter(
      (j) => j.id.toLowerCase().includes(q) || j.type.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const filteredAlerts = useMemo(() => {
    if (healthMode === 'OPERATIONAL') return [];
    const q = searchQuery.trim().toLowerCase();
    return alerts.filter(
      (a) =>
        !q ||
        a.id.toLowerCase().includes(q) ||
        a.service.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q),
    );
  }, [alerts, healthMode, searchQuery]);

  const filteredHistory = useMemo(() => {
    return INITIAL_HISTORY.filter(
      (h) =>
        (histServiceFilter === 'ALL' || h.service === histServiceFilter) &&
        (histStatusFilter === 'ALL' || h.curr === histStatusFilter),
    );
  }, [histServiceFilter, histStatusFilter]);

  const overallSummary = useMemo(() => {
    switch (healthMode) {
      case 'OPERATIONAL':
        return {
          iconWrap: 'bg-success-tint text-on-success-tint',
          icon: 'check_circle',
          badgeClass: 'bg-success-tint text-on-success-tint',
          badgeText: 'OPERATIONAL',
          headline: 'All 11 monitored critical services are healthy and within SLA',
          healthy: '11',
          degraded: '0',
          unavail: '0',
          activeSvcVal: '11 / 11',
          activeSvcSub: 'All systems nominal',
          activeSvcSubClass: 'text-success',
        };
      case 'PARTIAL_OUTAGE':
        return {
          iconWrap: 'bg-error text-on-error',
          icon: 'error',
          badgeClass: 'bg-error text-on-error',
          badgeText: 'PARTIAL OUTAGE',
          headline: '10 services healthy · Configured Email Service is unavailable',
          healthy: '10',
          degraded: '0',
          unavail: '1',
          activeSvcVal: '10 / 11',
          activeSvcSub: '1 service unavailable',
          activeSvcSubClass: 'text-error',
        };
      case 'MAJOR_OUTAGE':
        return {
          iconWrap: 'bg-error text-on-error',
          icon: 'crisis_alert',
          badgeClass: 'bg-error text-on-error',
          badgeText: 'MAJOR OUTAGE',
          headline: 'Critical platform services (Backend API & Email) are unavailable',
          healthy: '9',
          degraded: '0',
          unavail: '2',
          activeSvcVal: '9 / 11',
          activeSvcSub: '2 critical outages',
          activeSvcSubClass: 'text-error',
        };
      case 'UNKNOWN':
        return {
          iconWrap: 'bg-cloud-white border border-border text-slate-gray',
          icon: 'help',
          badgeClass: 'bg-cloud-white border border-border text-slate-gray',
          badgeText: 'UNKNOWN (STALE)',
          headline: 'Health information is unavailable or outdated (> 5m stale)',
          healthy: '9',
          degraded: '0',
          unavail: '2',
          activeSvcVal: 'Unavailable',
          activeSvcSub: 'Last check 8m ago',
          activeSvcSubClass: 'text-slate-gray',
        };
      default:
        return {
          iconWrap: 'bg-warning-tint text-on-warning-tint',
          icon: 'warning',
          badgeClass: 'bg-warning-tint text-on-warning-tint',
          badgeText: 'DEGRADED',
          headline: '10 of 11 critical services healthy · 1 service experiencing elevated latency',
          healthy: '10',
          degraded: '1',
          unavail: '0',
          activeSvcVal: '10 / 11',
          activeSvcSub: '1 degraded service',
          activeSvcSubClass: 'text-on-warning-tint',
        };
    }
  }, [healthMode]);

  const apiPreset = API_PRESETS[timeRange];

  const handleRefreshStatus = () => {
    const now = new Date();
    setLastCheckTs(`${now.toISOString().replace('T', ' ').slice(0, 19)} UTC`);
    showToast('Health checks refreshed across all monitored endpoints.', 'success');
  };

  const handleTimeRangeChange = (next: TimeRangeMode) => {
    setTimeRange(next);
    showToast('API performance metrics updated for selected time range.', 'info');
  };

  const handleEnvironmentChange = (next: EnvironmentMode) => {
    setEnv(next);
    showToast(`Switched health telemetry view to ${next} environment.`, 'info');
  };

  const handleAckAlert = (alertId: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, status: 'Acknowledged' } : a)),
    );
    showToast(`Alert ${alertId} acknowledged and recorded in System Activity Logs.`, 'success');
  };

  const handleToggleConfig = (cfgId: string) => {
    setConfigs((prev) =>
      prev.map((c) => {
        if (c.id !== cfgId) return c;
        const nextEnabled = !c.enabled;
        showToast(
          `${c.service} health check ${nextEnabled ? 'enabled' : 'disabled'}.`,
          'info',
        );
        return { ...c, enabled: nextEnabled };
      }),
    );
  };

  const handleSaveConfig = () => {
    const hasInvalid = configs.some((c) => !c.endpoint.startsWith('/healthz/'));
    if (hasInvalid) {
      setConfigErrorBanner(true);
      showToast('Configuration validation failed.', 'error');
      return;
    }
    setConfigErrorBanner(false);
    showToast('Health-check configuration saved and logged to System Activity Logs.', 'success');
  };

  return (
    <PlatformAdminShell
      breadcrumb="System Health Monitoring"
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search service, job ID, or alert..."
    >
      <div className="flex flex-col gap-gutter-lg max-w-[1440px] w-full mx-auto">
        {/* ROLE PERMISSION PREVIEW BAR */}
        <section className="flex flex-wrap items-center justify-between gap-gutter-sm bg-pure-white border border-border rounded-lg px-gutter-md py-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span className="font-mono text-label-sm text-slate-gray">PERMISSION PREVIEW</span>
            <span className="font-body text-body-sm text-midnight">
              {roleMode === 'PLATFORM_ADMIN'
                ? 'Full Platform Infrastructure Telemetry'
                : roleMode === 'AGENCY_ADMIN'
                  ? 'Scoped Agency Service Notices Only'
                  : 'Blocked Access (403)'}
            </span>
          </div>
          <select
            aria-label="Role permission preview"
            value={roleMode}
            onChange={(e) => setRoleMode(e.target.value as RolePreviewMode)}
            className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-deep-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
          >
            <option value="PLATFORM_ADMIN">Role: Platform Admin</option>
            <option value="AGENCY_ADMIN">Role: Agency Admin (Notice Only)</option>
            <option value="AGENT_BLOCKED">Role: Agent / Manager (403)</option>
          </select>
        </section>

        {/* ROLE VIEWS */}
        <AnimatePresence mode="wait">
          {roleMode === 'AGENT_BLOCKED' && (
            <motion.section
              key="role-blocked"
              initial={prefersReduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: 0.22 }}
              className="bg-pure-white border border-error rounded-lg p-gutter-xl flex flex-col items-center justify-center gap-gutter-md text-center"
            >
              <div className="w-12 h-12 rounded-full bg-error text-on-error flex items-center justify-center">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  gpp_bad
                </span>
              </div>
              <h1 className="font-headline text-headline-md text-midnight">403 — Permission Denied</h1>
              <p className="font-body text-body-md text-slate-gray max-w-lg">
                Sales Managers and Real Estate Agents do not have access to platform infrastructure or
                system health monitoring controls.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => navigate('dashboard')}
                  className="h-10 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy inline-flex items-center hover:bg-cloud-white"
                >
                  Return to Agency Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => setRoleMode('PLATFORM_ADMIN')}
                  className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                >
                  Restore Platform Admin
                </button>
              </div>
            </motion.section>
          )}

        {/* ROLE: AGENCY ADMIN SCOPED NOTICE VIEW */}
        {roleMode === 'AGENCY_ADMIN' && (
          <motion.section
            key="role-agency"
            initial={prefersReduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.22 }}
            className="flex flex-col gap-gutter-lg"
          >
            <div className="bg-blue-tint border border-royal-blue rounded-lg p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-title-md text-on-blue-tint"
                  aria-hidden="true"
                >
                  verified_user
                </span>
                <span className="font-body text-body-sm text-on-blue-tint">
                  <strong>Agency Admin View:</strong> Platform infrastructure metrics and internal
                  endpoints are restricted. Showing service notices relevant to{' '}
                  <strong>Skyline Properties</strong>.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setRoleMode('PLATFORM_ADMIN')}
                className="font-body text-label-md text-on-blue-tint underline"
              >
                Restore Platform Admin
              </button>
            </div>

            <div className="bg-pure-white border border-border rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div>
                  <h2 className="font-headline text-title-lg text-midnight">
                    Agency Service Notices
                  </h2>
                  <p className="font-body text-body-sm text-slate-gray">
                    Operational notices affecting your brokerage workspace.
                  </p>
                </div>
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-warning-tint text-on-warning-tint font-mono text-label-sm">
                  MINOR NOTICE
                </span>
              </div>
              <div className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-label-md text-midnight">
                    Automated Email Notifications — Delayed Dispatch
                  </span>
                  <span className="font-mono text-label-sm text-slate-gray tabular-nums">
                    2026-12-13 10:34 UTC
                  </span>
                </div>
                <p className="font-body text-body-sm text-slate-gray">
                  Lead capture and WhatsApp AI qualification are operating normally. Outbound email
                  digests may experience a 2–4 minute delay.
                </p>
              </div>
            </div>
          </motion.section>
        )}

        {/* PLATFORM ADMIN WORKSPACE */}
        {roleMode === 'PLATFORM_ADMIN' && (
          <motion.div
            key="role-platform"
            initial={prefersReduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.22 }}
            className="flex flex-col gap-gutter-lg"
          >
            {/* PAGE HEADER */}
            <section className="flex flex-col xl:flex-row xl:items-start justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <h1 className="font-headline text-headline-md text-midnight">
                    System Health Monitoring
                  </h1>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-cyan-tint text-on-cyan-tint font-mono text-label-sm">
                    ENV: {env}
                  </span>
                </div>
                <p className="font-body text-body-md text-slate-gray text-pretty max-w-2xl">
                  Monitor OMRAYA service availability, infrastructure health, and application
                  performance.
                </p>
                <div className="flex flex-wrap items-center gap-gutter-md text-slate-gray">
                  <div className="inline-flex items-center gap-gutter-xs">
                    <span
                      className="material-symbols-outlined text-title-md text-slate-gray"
                      aria-hidden="true"
                    >
                      schedule
                    </span>
                    <span className="font-body text-body-sm">Last Health Check:</span>
                    <span className="font-mono text-mono-md text-midnight tabular-nums">
                      {lastCheckTs}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAutoRefresh((v) => !v)}
                    className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-pure-white border border-border hover:bg-cloud-white transition-colors"
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        autoRefresh ? 'bg-success' : 'bg-slate-gray'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="font-mono text-label-sm text-midnight">
                      {autoRefresh ? 'AUTO-REFRESH: ON (30S)' : 'AUTO-REFRESH: PAUSED'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <select
                  aria-label="Deployment environment"
                  value={env}
                  onChange={(e) => handleEnvironmentChange(e.target.value as EnvironmentMode)}
                  className="h-10 px-gutter-sm rounded bg-pure-white border border-border font-body text-label-md text-deep-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                >
                  <option value="PRODUCTION">Production</option>
                  <option value="STAGING">Staging</option>
                  <option value="DEVELOPMENT">Development</option>
                </select>

                <select
                  aria-label="Select Time Range"
                  value={timeRange}
                  onChange={(e) => handleTimeRangeChange(e.target.value as TimeRangeMode)}
                  className="h-10 px-gutter-sm rounded bg-pure-white border border-border font-body text-label-md text-deep-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                >
                  <option value="1h">Last 1 Hour</option>
                  <option value="24h">Last 24 Hours</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="custom">Custom Range</option>
                </select>

                <button
                  type="button"
                  onClick={() => navigate('platform-activity-logs')}
                  className="h-10 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy inline-flex items-center gap-gutter-xs hover:bg-cloud-white transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    receipt_long
                  </span>
                  <span>View System Activity</span>
                </button>

                <button
                  type="button"
                  onClick={handleRefreshStatus}
                  className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md inline-flex items-center gap-gutter-xs hover:bg-royal-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    refresh
                  </span>
                  <span>Refresh Status</span>
                </button>
              </div>
            </section>

            {/* SYSTEM STATE PREVIEW BAR */}
            <section
              aria-label="Monitoring state preview"
              className="bg-pure-white border border-border rounded-lg px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm"
            >
              <div className="flex items-center gap-gutter-xs">
                <span
                  className="material-symbols-outlined text-title-md text-slate-gray"
                  aria-hidden="true"
                >
                  tune
                </span>
                <span className="font-body text-label-md text-midnight">
                  System State Preview:
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-gutter-xs">
                {(
                  [
                    ['DEGRADED', 'Degraded (Live)'],
                    ['OPERATIONAL', 'Operational'],
                    ['PARTIAL_OUTAGE', 'Partial Outage'],
                    ['MAJOR_OUTAGE', 'Major Outage'],
                    ['UNKNOWN', 'Unknown / Stale'],
                    ['LOADING', 'Loading'],
                    ['PROVIDER_UNAVAILABLE', 'Provider Unavailable'],
                  ] as Array<[HealthMode, string]>
                ).map(([mode, label]) => {
                  const active = healthMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setHealthMode(mode)}
                      className={`relative h-8 px-gutter-sm rounded font-body text-body-sm transition-colors ${
                        active
                          ? 'text-on-deep-navy'
                          : 'bg-cloud-white border border-border text-deep-navy hover:bg-pure-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="health-mode-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded bg-deep-navy"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <AnimatePresence mode="wait">
              {/* LOADING STATE */}
              {healthMode === 'LOADING' && (
                <motion.section
                  key="health-loading"
                  initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.22 }}
                  className="flex flex-col gap-gutter-md"
                >
                  <div className="bg-pure-white border border-border rounded-lg p-gutter-xl flex flex-col items-center justify-center gap-gutter-md text-center">
                    <div className="w-12 h-12 rounded-full bg-cyan-tint text-on-cyan-tint flex items-center justify-center">
                      <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                        hourglass_top
                      </span>
                    </div>
                    <h2 className="font-headline text-title-lg text-midnight">
                      Loading Health Metrics...
                    </h2>
                    <p className="font-body text-body-md text-slate-gray max-w-md">
                      Querying authenticated service endpoints, PostgreSQL pool telemetry, and worker
                      queues.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
                    <SkeletonShimmer count={3} itemClassName="h-28 rounded-lg border border-border" />
                  </div>
                </motion.section>
              )}

              {/* PROVIDER UNAVAILABLE STATE */}
              {healthMode === 'PROVIDER_UNAVAILABLE' && (
                <motion.section
                  key="health-unavail"
                  initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.22 }}
                  className="bg-pure-white border border-error rounded-lg p-gutter-xl flex flex-col items-center justify-center gap-gutter-md text-center"
                >
                  <div className="w-12 h-12 rounded-full bg-error text-on-error flex items-center justify-center">
                    <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                      cloud_off
                    </span>
                  </div>
                  <h2 className="font-headline text-title-lg text-midnight">
                    Monitoring Provider Unavailable
                  </h2>
                  <p className="font-body text-body-md text-slate-gray max-w-lg">
                    Unable to reach the telemetry collector. Health data is unavailable and services
                    are not marked Operational while checks are missing.
                  </p>
                  <p className="font-mono text-mono-md text-slate-gray tabular-nums">
                    Last successful check: 2026-12-13 10:41:10 UTC (8m ago)
                  </p>
                  <button
                    type="button"
                    onClick={() => setHealthMode('DEGRADED')}
                    className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                  >
                    Retry Connection
                  </button>
                </motion.section>
              )}

              {/* MAIN MONITORING BODY */}
              {healthMode !== 'LOADING' && healthMode !== 'PROVIDER_UNAVAILABLE' && (
                <motion.div
                  key="health-body"
                  initial={prefersReduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="flex flex-col gap-gutter-lg"
                >
                  {/* 4. OVERALL SYSTEM STATUS PANEL */}
                  <FadeIn>
                    <section
                      aria-label="Overall System Status"
                      className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md"
                    >
                      <div className="flex items-start gap-gutter-md">
                        <div
                          className={`w-12 h-12 rounded-md flex items-center justify-center shrink-0 ${overallSummary.iconWrap}`}
                        >
                          <span
                            className="material-symbols-outlined text-title-lg"
                            aria-hidden="true"
                          >
                            {overallSummary.icon}
                          </span>
                        </div>
                        <div className="flex flex-col gap-gutter-xs">
                          <div className="flex flex-wrap items-center gap-gutter-sm">
                            <span className="font-mono text-label-sm text-slate-gray">
                              OVERALL PLATFORM STATUS
                            </span>
                            <span
                              className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-label-sm ${overallSummary.badgeClass}`}
                            >
                              {overallSummary.badgeText}
                            </span>
                          </div>
                          <h2 className="font-headline text-title-lg text-midnight text-balance">
                            {overallSummary.headline}
                          </h2>
                          <p className="font-body text-body-sm text-slate-gray">
                            Calculated from authenticated health-check probes. Services with missing or
                            stale checks are never reported as Operational.
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md shrink-0 border-t lg:border-t-0 lg:border-l border-border pt-gutter-md lg:pt-0 lg:pl-gutter-lg">
                        <div className="flex flex-col gap-gutter-xs">
                          <span className="font-mono text-label-sm text-slate-gray">HEALTHY</span>
                          <span className="font-headline text-headline-md text-on-success-tint tabular-nums">
                            <AnimatedNumber value={Number(overallSummary.healthy)} />
                          </span>
                        </div>
                        <div className="flex flex-col gap-gutter-xs">
                          <span className="font-mono text-label-sm text-slate-gray">DEGRADED</span>
                          <span className="font-headline text-headline-md text-on-warning-tint tabular-nums">
                            <AnimatedNumber value={Number(overallSummary.degraded)} />
                          </span>
                        </div>
                        <div className="flex flex-col gap-gutter-xs">
                          <span className="font-mono text-label-sm text-slate-gray">UNAVAILABLE</span>
                          <span className="font-headline text-headline-md text-error tabular-nums">
                            <AnimatedNumber value={Number(overallSummary.unavail)} />
                          </span>
                        </div>
                        <div className="flex flex-col gap-gutter-xs">
                          <span className="font-mono text-label-sm text-slate-gray">UPDATED</span>
                          <span className="font-mono text-mono-md text-midnight tabular-nums">
                            {lastCheckTs.slice(11)}
                          </span>
                        </div>
                      </div>
                    </section>
                  </FadeIn>

                  {/* 5. SIX SYSTEM OVERVIEW CARDS */}
                  <section aria-label="System Overview Metrics">
                    <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-gutter-md items-stretch">
                  <StaggerItem className="h-full">
                    <div className="omraya-card-hover h-full p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm flex flex-col justify-between gap-gutter-xs">
                      <span className="font-body text-label-md text-slate-gray">
                        API Availability
                      </span>
                      <span className="font-headline text-headline-md text-midnight tabular-nums">
                        {healthMode === 'MAJOR_OUTAGE' ? '92.10%' : '99.94%'}
                      </span>
                      <span className="font-body text-body-sm text-on-success-tint">
                        Target: 99.90%
                      </span>
                    </div>
                  </StaggerItem>

                  <StaggerItem className="h-full">
                    <div className="omraya-card-hover h-full p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm flex flex-col justify-between gap-gutter-xs">
                      <span className="font-body text-label-md text-slate-gray">
                        Avg API Response
                      </span>
                      <span className="font-headline text-headline-md text-midnight tabular-nums">
                        {apiPreset.latency}
                      </span>
                      <span className="font-body text-body-sm text-slate-gray tabular-nums">
                        p95: 318 ms
                      </span>
                    </div>
                  </StaggerItem>

                  <StaggerItem className="h-full">
                    <div className="omraya-card-hover h-full p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm flex flex-col justify-between gap-gutter-xs">
                      <span className="font-body text-label-md text-slate-gray">
                        Database Status
                      </span>
                      <span className="font-headline text-headline-md text-on-success-tint">
                        Healthy
                      </span>
                      <span className="font-body text-body-sm text-slate-gray tabular-nums">
                        PostgreSQL · 18 ms
                      </span>
                    </div>
                  </StaggerItem>

                  <StaggerItem className="h-full">
                    <div className="omraya-card-hover h-full p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm flex flex-col justify-between gap-gutter-xs">
                      <span className="font-body text-label-md text-slate-gray">
                        Background Jobs
                      </span>
                      <span className="font-headline text-headline-md text-midnight tabular-nums">
                        14 queued
                      </span>
                      <span className="font-body text-body-sm text-on-success-tint">
                        Workers active (6/6)
                      </span>
                    </div>
                  </StaggerItem>

                  <StaggerItem className="h-full">
                    <div className="omraya-card-hover h-full p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm flex flex-col justify-between gap-gutter-xs">
                      <span className="font-body text-label-md text-slate-gray">
                        AI Provider Status
                      </span>
                      <span className="font-headline text-headline-md text-on-success-tint">
                        Operational
                      </span>
                      <span className="font-body text-body-sm text-slate-gray tabular-nums">
                        OpenAI · 612 ms
                      </span>
                    </div>
                  </StaggerItem>

                  <StaggerItem className="h-full">
                    <div className="omraya-card-hover h-full p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm flex flex-col justify-between gap-gutter-xs">
                      <span className="font-body text-label-md text-slate-gray">
                        Active Services
                      </span>
                      <span className="font-headline text-headline-md text-midnight tabular-nums">
                        {overallSummary.activeSvcVal}
                      </span>
                      <span className={`font-body text-body-sm ${overallSummary.activeSvcSubClass}`}>
                        {overallSummary.activeSvcSub}
                      </span>
                    </div>
                  </StaggerItem>
                    </StaggerContainer>
                  </section>

                {/* 6. SERVICE HEALTH MONITORING */}
                <section
                  aria-label="Service Health Monitoring"
                  className="bg-pure-white border border-border rounded-lg shadow-sm overflow-hidden"
                >
                  <div className="p-gutter-md lg:p-gutter-lg border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                    <div>
                      <h2 className="font-headline text-title-lg text-midnight">
                        Service Health Monitoring
                      </h2>
                      <p className="font-body text-body-sm text-slate-gray">
                        Live status of deployed OMRAYA application, data, AI, background, and
                        communication services.
                      </p>
                    </div>
                    <select
                      aria-label="Filter by category"
                      value={serviceCatFilter}
                      onChange={(e) => setServiceCatFilter(e.target.value)}
                      className="h-9 px-gutter-sm rounded bg-cloud-white border border-border font-body text-body-sm text-deep-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                    >
                      <option value="ALL">All Categories</option>
                      <option value="Application Services">Application Services</option>
                      <option value="Data Services">Data Services</option>
                      <option value="AI Services">AI Services</option>
                      <option value="Background Services">Background Services</option>
                      <option value="Communication Services">Communication Services</option>
                    </select>
                  </div>

                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-cloud-white border-b border-border">
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Service
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Category
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Status
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Response Time
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Uptime
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Last Checked
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray text-right">
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {filteredServices.length === 0 ? (
                          <tr>
                            <td
                              colSpan={7}
                              className="py-gutter-lg px-gutter-md text-center font-body text-body-sm text-slate-gray"
                            >
                              No services match the active filter.
                            </td>
                          </tr>
                        ) : (
                          filteredServices.map((s) => (
                            <tr key={s.id} className="hover:bg-cloud-white/60 transition-colors">
                              <td className="py-gutter-sm px-gutter-md font-body text-label-md text-midnight">
                                {s.name}
                              </td>
                              <td className="py-gutter-sm px-gutter-md font-body text-body-sm text-slate-gray">
                                {s.category}
                              </td>
                              <td className="py-gutter-sm px-gutter-md">
                                <span
                                  className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-label-sm ${badgeForStatus(
                                    s.status,
                                  )}`}
                                >
                                  {s.status}
                                </span>
                              </td>
                              <td className="py-gutter-sm px-gutter-md font-mono text-mono-md text-midnight tabular-nums">
                                {s.responseTime}
                              </td>
                              <td className="py-gutter-sm px-gutter-md font-mono text-mono-md text-midnight tabular-nums">
                                {s.uptime}
                              </td>
                              <td className="py-gutter-sm px-gutter-md font-mono text-mono-md text-slate-gray tabular-nums">
                                {s.lastChecked}
                              </td>
                              <td className="py-gutter-sm px-gutter-md text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDetailModal({
                                      title: s.name,
                                      rows: [
                                        ['Category', s.category],
                                        ['Status', s.status],
                                        ['Endpoint', s.endpoint],
                                        ['Response Time', s.responseTime],
                                        ['Uptime', s.uptime],
                                        ['Last Checked', s.lastChecked],
                                        ['Summary', s.note],
                                      ],
                                    })
                                  }
                                  className="h-8 px-gutter-sm rounded bg-pure-white border border-border font-body text-body-sm text-deep-navy hover:bg-cloud-white"
                                >
                                  View Details
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="md:hidden p-gutter-md flex flex-col gap-gutter-sm">
                    {filteredServices.map((s) => (
                      <div
                        key={s.id}
                        className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-gutter-xs"
                      >
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <span className="font-body text-label-md text-midnight">{s.name}</span>
                          <span
                            className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-label-sm ${badgeForStatus(
                              s.status,
                            )}`}
                          >
                            {s.status}
                          </span>
                        </div>
                        <span className="font-body text-body-sm text-slate-gray">{s.category}</span>
                        <div className="flex items-center justify-between pt-gutter-xs">
                          <span className="font-mono text-mono-md text-midnight tabular-nums">
                            {s.responseTime} · {s.uptime}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setDetailModal({
                                title: s.name,
                                rows: [
                                  ['Category', s.category],
                                  ['Status', s.status],
                                  ['Endpoint', s.endpoint],
                                  ['Response Time', s.responseTime],
                                  ['Uptime', s.uptime],
                                  ['Last Checked', s.lastChecked],
                                  ['Summary', s.note],
                                ],
                              })
                            }
                            className="font-body text-label-md text-royal-blue"
                          >
                            View Details
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 7. API PERFORMANCE */}
                <section
                  aria-label="API Performance"
                  className="bg-pure-white border border-border rounded-lg p-gutter-md lg:p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                    <div>
                      <h2 className="font-headline text-title-lg text-midnight">API Performance</h2>
                      <p className="font-body text-body-sm text-slate-gray">
                        Gateway latency, request throughput, and error rate across monitored
                        endpoints.
                      </p>
                    </div>
                    <div
                      className="flex flex-wrap items-center gap-gutter-xs"
                      role="group"
                      aria-label="API Performance Time Filter"
                    >
                      {(
                        [
                          ['1h', 'Last 1 Hour'],
                          ['24h', 'Last 24 Hours'],
                          ['7d', 'Last 7 Days'],
                          ['custom', 'Custom Range'],
                        ] as Array<[TimeRangeMode, string]>
                      ).map(([range, label]) => {
                        const active = timeRange === range;
                        return (
                          <button
                            key={range}
                            type="button"
                            onClick={() => handleTimeRangeChange(range)}
                            className={`relative h-8 px-gutter-sm rounded font-body text-body-sm transition-colors ${
                              active
                                ? 'text-on-royal-blue'
                                : 'bg-cloud-white border border-border text-deep-navy hover:bg-pure-white'
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="health-api-range-pill"
                                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                                className="absolute inset-0 rounded bg-royal-blue"
                                aria-hidden="true"
                              />
                            )}
                            <span className="relative z-10">{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 5 API Metrics */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-gutter-md">
                    <div className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                      <span className="font-mono text-label-sm text-slate-gray">
                        AVG RESPONSE TIME
                      </span>
                      <span className="font-headline text-title-lg text-midnight tabular-nums">
                        {apiPreset.latency}
                      </span>
                    </div>
                    <div className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                      <span className="font-mono text-label-sm text-slate-gray">
                        REQUEST VOLUME
                      </span>
                      <span className="font-headline text-title-lg text-midnight tabular-nums">
                        {apiPreset.volume}
                      </span>
                    </div>
                    <div className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                      <span className="font-mono text-label-sm text-slate-gray">
                        SUCCESSFUL REQUESTS
                      </span>
                      <span className="font-headline text-title-lg text-on-success-tint tabular-nums">
                        {apiPreset.success}
                      </span>
                    </div>
                    <div className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                      <span className="font-mono text-label-sm text-slate-gray">
                        FAILED REQUESTS
                      </span>
                      <span className="font-headline text-title-lg text-error tabular-nums">
                        {apiPreset.failed}
                      </span>
                    </div>
                    <div className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-gutter-xs col-span-2 sm:col-span-1">
                      <span className="font-mono text-label-sm text-slate-gray">ERROR RATE</span>
                      <span className="font-headline text-title-lg text-midnight tabular-nums">
                        {apiPreset.errRate}
                      </span>
                    </div>
                  </div>

                  {/* 3 API Charts */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-md">
                    <div className="p-gutter-md rounded-md border border-border bg-pure-white flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-body text-label-md text-midnight">
                          API Response Time Trend
                        </span>
                        <span className="font-mono text-label-sm text-slate-gray">MS</span>
                      </div>
                      <div className="overflow-x-auto">
                        <svg
                          viewBox="0 0 360 140"
                          className="w-full min-w-[280px] h-36"
                          role="img"
                          aria-label="API Response Time Trend chart"
                        >
                          <line
                            x1="0"
                            y1="25"
                            x2="360"
                            y2="25"
                            stroke="#E2E8F0"
                            strokeDasharray="4 4"
                          />
                          <line
                            x1="0"
                            y1="65"
                            x2="360"
                            y2="65"
                            stroke="#E2E8F0"
                            strokeDasharray="4 4"
                          />
                          <line x1="0" y1="105" x2="360" y2="105" stroke="#E2E8F0" />
                          <motion.path
                            key={`area-${timeRange}`}
                            d={apiPreset.area}
                            fill="#D8F6FF"
                            initial={prefersReduced ? false : { opacity: 0 }}
                            animate={{ opacity: 0.6 }}
                            transition={chartTransition}
                          />
                          <motion.polyline
                            key={`line-${timeRange}`}
                            fill="none"
                            stroke="#2563EB"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points={apiPreset.points}
                            initial={prefersReduced ? false : { pathLength: 0, opacity: 0.4 }}
                            animate={{ pathLength: 1, opacity: 1 }}
                            transition={chartTransition}
                          />
                          <text
                            x="10"
                            y="128"
                            fill="#64748B"
                            fontSize="10"
                            fontFamily="Spline Sans Mono"
                          >
                            00:00
                          </text>
                          <text
                            x="165"
                            y="128"
                            fill="#64748B"
                            fontSize="10"
                            fontFamily="Spline Sans Mono"
                          >
                            12:00
                          </text>
                          <text
                            x="315"
                            y="128"
                            fill="#64748B"
                            fontSize="10"
                            fontFamily="Spline Sans Mono"
                          >
                            Now
                          </text>
                        </svg>
                      </div>
                    </div>

                    <div className="p-gutter-md rounded-md border border-border bg-pure-white flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-body text-label-md text-midnight">
                          Request Volume Trend
                        </span>
                        <span className="font-mono text-label-sm text-slate-gray">REQ / HR</span>
                      </div>
                      <div className="overflow-x-auto">
                        <svg
                          viewBox="0 0 360 140"
                          className="w-full min-w-[280px] h-36"
                          role="img"
                          aria-label="Request Volume Trend chart"
                        >
                          <line x1="0" y1="105" x2="360" y2="105" stroke="#E2E8F0" />
                          {apiPreset.bars.map((yVal, i) => {
                            const x = 14 + i * 38;
                            const height = Math.max(10, 105 - yVal);
                            const fill =
                              i < 3 ? '#102A43' : i < 6 ? '#2563EB' : '#06B6D4';
                            return (
                              <motion.rect
                                key={`${timeRange}-${x}`}
                                x={x}
                                width="24"
                                rx="4"
                                fill={fill}
                                initial={prefersReduced ? false : { height: 0, y: 105 }}
                                animate={{ height, y: yVal }}
                                transition={{ ...chartTransition, delay: i * 0.03 }}
                              />
                            );
                          })}
                          <text
                            x="14"
                            y="128"
                            fill="#64748B"
                            fontSize="10"
                            fontFamily="Spline Sans Mono"
                          >
                            -8h
                          </text>
                          <text
                            x="166"
                            y="128"
                            fill="#64748B"
                            fontSize="10"
                            fontFamily="Spline Sans Mono"
                          >
                            -4h
                          </text>
                          <text
                            x="318"
                            y="128"
                            fill="#64748B"
                            fontSize="10"
                            fontFamily="Spline Sans Mono"
                          >
                            Now
                          </text>
                        </svg>
                      </div>
                    </div>

                    <div className="p-gutter-md rounded-md border border-border bg-pure-white flex flex-col justify-between gap-gutter-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-body text-label-md text-midnight">
                          API Success vs Failure
                        </span>
                        <span className="font-mono text-label-sm text-on-success-tint tabular-nums">
                          {apiPreset.okPct.toFixed(2)}% OK
                        </span>
                      </div>
                      <div className="flex flex-col gap-gutter-sm my-auto">
                        <div className="w-full h-4 rounded-full bg-cloud-white overflow-hidden border border-border">
                          <svg
                            viewBox="0 0 100 10"
                            preserveAspectRatio="none"
                            className="w-full h-full block"
                            aria-hidden="true"
                          >
                            <rect x="0" y="0" width="99.4" height="10" fill="#059669" />
                            <rect x="99.4" y="0" width="0.6" height="10" fill="#BA1A1A" />
                          </svg>
                        </div>
                        <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs">
                          <div className="flex items-center gap-gutter-xs">
                            <span
                              className="w-3 h-3 rounded-sm bg-success shrink-0"
                              aria-hidden="true"
                            />
                            <div className="flex flex-col">
                              <span className="font-body text-body-sm text-slate-gray">
                                2xx / 3xx Success
                              </span>
                              <span className="font-mono text-mono-md text-midnight tabular-nums">
                                {apiPreset.success}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-gutter-xs">
                            <span
                              className="w-3 h-3 rounded-sm bg-error shrink-0"
                              aria-hidden="true"
                            />
                            <div className="flex flex-col">
                              <span className="font-body text-body-sm text-slate-gray">
                                4xx / 5xx Failure
                              </span>
                              <span className="font-mono text-mono-md text-error tabular-nums">
                                {apiPreset.failed}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <p className="font-body text-body-sm text-slate-gray">
                        Telemetry aggregated without request payloads or customer PII.
                      </p>
                    </div>
                  </div>
                </section>

                {/* 8. DATABASE MONITORING & 10. AI SERVICE MONITORING */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg items-stretch">
                  {/* Database Monitoring */}
                  <section
                    aria-label="Database Monitoring"
                    className="h-full bg-pure-white border border-border rounded-lg p-gutter-md lg:p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md"
                  >
                    <div className="flex items-start justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-sm">
                        <div className="w-10 h-10 rounded-md bg-cloud-white border border-border flex items-center justify-center text-deep-navy shrink-0">
                          <span
                            className="material-symbols-outlined text-title-md"
                            aria-hidden="true"
                          >
                            database
                          </span>
                        </div>
                        <div>
                          <h2 className="font-headline text-title-lg text-midnight">
                            Database Monitoring
                          </h2>
                          <p className="font-body text-body-sm text-slate-gray">
                            PostgreSQL primary cluster telemetry
                          </p>
                        </div>
                      </div>
                      <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-tint text-on-success-tint font-mono text-label-sm">
                        HEALTHY
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-gutter-md">
                      <div className="p-gutter-sm rounded bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                        <span className="font-mono text-label-sm text-slate-gray">
                          CONNECTION STATUS
                        </span>
                        <span className="font-body text-label-md text-on-success-tint">
                          Connected (TLS)
                        </span>
                      </div>
                      <div className="p-gutter-sm rounded bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                        <span className="font-mono text-label-sm text-slate-gray">
                          ACTIVE CONNECTIONS
                        </span>
                        <span className="font-mono text-mono-md text-midnight tabular-nums">
                          42 / 100
                        </span>
                      </div>
                      <div className="p-gutter-sm rounded bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                        <span className="font-mono text-label-sm text-slate-gray">
                          QUERY RESPONSE TIME
                        </span>
                        <span className="font-mono text-mono-md text-midnight tabular-nums">
                          18.4 ms avg
                        </span>
                      </div>
                      <div className="p-gutter-sm rounded bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                        <span className="font-mono text-label-sm text-slate-gray">
                          LAST HEALTH CHECK
                        </span>
                        <span className="font-mono text-mono-md text-midnight tabular-nums">
                          10:49:40 UTC
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col gap-gutter-sm">
                      <div className="flex flex-col gap-gutter-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-body text-body-sm text-slate-gray">
                            Connection Pool Usage
                          </span>
                          <span className="font-mono text-mono-md text-midnight tabular-nums">
                            42%
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-cloud-white border border-border overflow-hidden">
                          <motion.div
                            className="h-full bg-royal-blue rounded-full"
                            initial={prefersReduced ? false : { width: 0 }}
                            whileInView={{ width: '42%' }}
                            viewport={{ once: true, amount: 0.4 }}
                            transition={chartTransition}
                          />
                        </div>
                      </div>
                      <div className="flex flex-col gap-gutter-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-body text-body-sm text-slate-gray">
                            Database Storage Usage
                          </span>
                          <span className="font-mono text-mono-md text-midnight tabular-nums">
                            68.2 GB / 200 GB (34%)
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-cloud-white border border-border overflow-hidden">
                          <motion.div
                            className="h-full bg-electric-cyan rounded-full"
                            initial={prefersReduced ? false : { width: 0 }}
                            whileInView={{ width: '34%' }}
                            viewport={{ once: true, amount: 0.4 }}
                            transition={chartTransition}
                          />
                        </div>
                      </div>
                    </div>

                    <p className="font-body text-body-sm text-slate-gray">
                      Connection strings, credentials, and query contents are masked at the
                      collector layer.
                    </p>
                  </section>

                  {/* AI Service Monitoring */}
                  <section
                    aria-label="AI Service Monitoring"
                    className="h-full bg-pure-white border border-border rounded-lg p-gutter-md lg:p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md"
                  >
                    <div className="flex items-start justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-sm">
                        <div className="w-10 h-10 rounded-md bg-cyan-tint text-on-cyan-tint flex items-center justify-center shrink-0">
                          <span
                            className="material-symbols-outlined text-title-md"
                            aria-hidden="true"
                          >
                            smart_toy
                          </span>
                        </div>
                        <div>
                          <h2 className="font-headline text-title-lg text-midnight">
                            AI Service Monitoring
                          </h2>
                          <p className="font-body text-body-sm text-slate-gray">
                            Configured AI provider connectivity and latency
                          </p>
                        </div>
                      </div>
                      <span className="px-gutter-sm py-gutter-xs rounded-full bg-success-tint text-on-success-tint font-mono text-label-sm">
                        OPERATIONAL
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-gutter-md">
                      <div className="p-gutter-sm rounded bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                        <span className="font-mono text-label-sm text-slate-gray">AI PROVIDER</span>
                        <span className="font-body text-label-md text-midnight">OpenAI</span>
                      </div>
                      <div className="p-gutter-sm rounded bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                        <span className="font-mono text-label-sm text-slate-gray">
                          MODEL IDENTIFIER
                        </span>
                        <span className="font-mono text-mono-md text-midnight">gpt-4o-mini</span>
                      </div>
                      <div className="p-gutter-sm rounded bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                        <span className="font-mono text-label-sm text-slate-gray">
                          AVG RESPONSE TIME
                        </span>
                        <span className="font-mono text-mono-md text-midnight tabular-nums">
                          612 ms
                        </span>
                      </div>
                      <div className="p-gutter-sm rounded bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                        <span className="font-mono text-label-sm text-slate-gray">
                          LAST HEALTH CHECK
                        </span>
                        <span className="font-mono text-mono-md text-midnight tabular-nums">
                          10:49:38 UTC
                        </span>
                      </div>
                      <div className="p-gutter-sm rounded bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                        <span className="font-mono text-label-sm text-slate-gray">
                          SUCCESSFUL REQUESTS
                        </span>
                        <span className="font-mono text-mono-md text-on-success-tint tabular-nums">
                          18,420
                        </span>
                      </div>
                      <div className="p-gutter-sm rounded bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                        <span className="font-mono text-label-sm text-slate-gray">
                          FAILED REQUESTS
                        </span>
                        <span className="font-mono text-mono-md text-error tabular-nums">14</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-border">
                      <span className="font-body text-body-sm text-slate-gray">
                        API keys and private prompt transcripts are excluded.
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate('platform-ai-monitoring')}
                        className="inline-flex items-center gap-gutter-xs font-body text-label-md text-royal-blue hover:underline"
                      >
                        <span>Open AI Usage Monitoring</span>
                        <span
                          className="material-symbols-outlined text-title-md"
                          aria-hidden="true"
                        >
                          open_in_new
                        </span>
                      </button>
                    </div>
                  </section>
                </div>

                {/* 9. BACKGROUND JOB MONITORING */}
                <section
                  aria-label="Background Job Monitoring"
                  className="bg-pure-white border border-border rounded-lg shadow-sm overflow-hidden"
                >
                  <div className="p-gutter-md lg:p-gutter-lg border-b border-border flex flex-col gap-gutter-md">
                    <div>
                      <h2 className="font-headline text-title-lg text-midnight">
                        Background Job Monitoring
                      </h2>
                      <p className="font-body text-body-sm text-slate-gray">
                        Asynchronous worker queues, scheduled tasks, and safe error summaries.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md">
                      <div className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                        <span className="font-mono text-label-sm text-slate-gray">
                          PENDING JOBS
                        </span>
                        <span className="font-headline text-headline-md text-midnight tabular-nums">
                          14
                        </span>
                      </div>
                      <div className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                        <span className="font-mono text-label-sm text-slate-gray">
                          PROCESSING JOBS
                        </span>
                        <span className="font-headline text-headline-md text-royal-blue tabular-nums">
                          6
                        </span>
                      </div>
                      <div className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                        <span className="font-mono text-label-sm text-slate-gray">
                          COMPLETED JOBS
                        </span>
                        <span className="font-headline text-headline-md text-on-success-tint tabular-nums">
                          4,892
                        </span>
                      </div>
                      <div className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                        <span className="font-mono text-label-sm text-slate-gray">FAILED JOBS</span>
                        <span className="font-headline text-headline-md text-error tabular-nums">
                          3
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-cloud-white border-b border-border">
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Job ID
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Job Type
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Status
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Started At
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Duration
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Retry Count
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray text-right">
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {filteredJobs.map((j) => (
                          <tr key={j.id} className="hover:bg-cloud-white/60 transition-colors">
                            <td className="py-gutter-sm px-gutter-md font-mono text-mono-md text-midnight">
                              {j.id}
                            </td>
                            <td className="py-gutter-sm px-gutter-md font-body text-body-sm text-midnight">
                              {j.type}
                            </td>
                            <td className="py-gutter-sm px-gutter-md">
                              <span
                                className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-label-sm ${badgeForStatus(
                                  j.status,
                                )}`}
                              >
                                {j.status}
                              </span>
                            </td>
                            <td className="py-gutter-sm px-gutter-md font-mono text-mono-md text-slate-gray tabular-nums">
                              {j.startedAt}
                            </td>
                            <td className="py-gutter-sm px-gutter-md font-mono text-mono-md text-midnight tabular-nums">
                              {j.duration}
                            </td>
                            <td className="py-gutter-sm px-gutter-md font-mono text-mono-md text-midnight tabular-nums">
                              {j.retries}
                            </td>
                            <td className="py-gutter-sm px-gutter-md text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  setDetailModal({
                                    title: `Background Job ${j.id}`,
                                    rows: [
                                      ['Job Type', j.type],
                                      ['Status', j.status],
                                      ['Started At', j.startedAt],
                                      ['Duration', j.duration],
                                      ['Retry Count', String(j.retries)],
                                      ['Safe Error / Run Summary', j.summary],
                                    ],
                                  })
                                }
                                className="h-8 px-gutter-sm rounded bg-pure-white border border-border font-body text-body-sm text-deep-navy hover:bg-cloud-white"
                              >
                                View Details
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Jobs */}
                  <div className="md:hidden p-gutter-md flex flex-col gap-gutter-sm">
                    {filteredJobs.map((j) => (
                      <div
                        key={j.id}
                        className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-gutter-xs"
                      >
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <span className="font-mono text-mono-md text-midnight">{j.id}</span>
                          <span
                            className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-label-sm ${badgeForStatus(
                              j.status,
                            )}`}
                          >
                            {j.status}
                          </span>
                        </div>
                        <span className="font-body text-body-sm text-midnight">{j.type}</span>
                        <div className="flex items-center justify-between pt-gutter-xs">
                          <span className="font-mono text-mono-md text-slate-gray tabular-nums">
                            {j.duration} · Retries: {j.retries}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setDetailModal({
                                title: `Background Job ${j.id}`,
                                rows: [
                                  ['Job Type', j.type],
                                  ['Status', j.status],
                                  ['Started At', j.startedAt],
                                  ['Duration', j.duration],
                                  ['Retry Count', String(j.retries)],
                                  ['Safe Error / Run Summary', j.summary],
                                ],
                              })
                            }
                            className="font-body text-label-md text-royal-blue"
                          >
                            View Details
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 11. INFRASTRUCTURE MONITORING */}
                <section
                  aria-label="Infrastructure Monitoring"
                  className="bg-pure-white border border-border rounded-lg p-gutter-md lg:p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                    <div>
                      <h2 className="font-headline text-title-lg text-midnight">
                        Infrastructure Monitoring
                      </h2>
                      <p className="font-body text-body-sm text-slate-gray">
                        Collected compute, memory, storage, network, and container instance
                        telemetry.
                      </p>
                    </div>
                    <span className="px-gutter-sm py-gutter-xs rounded-full bg-cloud-white border border-border font-mono text-label-sm text-slate-gray">
                      COLLECTOR: PROMETHEUS-NODE
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
                    <div className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-body text-label-md text-midnight">
                          CPU Utilization
                        </span>
                        <span className="font-mono text-mono-md text-midnight tabular-nums">
                          38%
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-pure-white border border-border overflow-hidden">
                        <motion.div
                          className="h-full bg-royal-blue rounded-full"
                          initial={prefersReduced ? false : { width: 0 }}
                          whileInView={{ width: '38%' }}
                          viewport={{ once: true, amount: 0.4 }}
                          transition={chartTransition}
                        />
                      </div>
                      <span className="font-body text-body-sm text-slate-gray">
                        8 vCPU allocated · Peak 54% (24h)
                      </span>
                    </div>

                    <div className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-body text-label-md text-midnight">
                          Memory Utilization
                        </span>
                        <span className="font-mono text-mono-md text-midnight tabular-nums">
                          61%
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-pure-white border border-border overflow-hidden">
                        <motion.div
                          className="h-full bg-electric-cyan rounded-full"
                          initial={prefersReduced ? false : { width: 0 }}
                          whileInView={{ width: '61%' }}
                          viewport={{ once: true, amount: 0.4 }}
                          transition={chartTransition}
                        />
                      </div>
                      <span className="font-body text-body-sm text-slate-gray tabular-nums">
                        19.5 GB / 32.0 GB used
                      </span>
                    </div>

                    <div className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-body text-label-md text-midnight">
                          Storage Usage
                        </span>
                        <span className="font-mono text-mono-md text-midnight tabular-nums">
                          44%
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-pure-white border border-border overflow-hidden">
                        <motion.div
                          className="h-full bg-deep-navy rounded-full"
                          initial={prefersReduced ? false : { width: 0 }}
                          whileInView={{ width: '44%' }}
                          viewport={{ once: true, amount: 0.4 }}
                          transition={chartTransition}
                        />
                      </div>
                      <span className="font-body text-body-sm text-slate-gray tabular-nums">
                        176 GB / 400 GB NVMe volume
                      </span>
                    </div>

                    <div className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                      <span className="font-body text-label-md text-midnight">
                        Network Activity
                      </span>
                      <span className="font-mono text-mono-md text-midnight tabular-nums">
                        142 Mbps In · 88 Mbps Out
                      </span>
                      <span className="font-body text-body-sm text-slate-gray">
                        0.00% packet loss
                      </span>
                    </div>

                    <div className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                      <span className="font-body text-label-md text-midnight">
                        Container Status
                      </span>
                      <span className="font-mono text-mono-md text-on-success-tint tabular-nums">
                        12 / 12 Running
                      </span>
                      <span className="font-body text-body-sm text-slate-gray">
                        0 container restarts (24h)
                      </span>
                    </div>

                    <div className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-gutter-xs">
                      <span className="font-body text-label-md text-midnight">
                        Application Instance Health
                      </span>
                      <span className="font-mono text-mono-md text-on-success-tint tabular-nums">
                        3 / 3 Healthy
                      </span>
                      <span className="font-body text-body-sm text-slate-gray">
                        me-central-1 (UAE)
                      </span>
                    </div>
                  </div>
                </section>

                {/* 12. INCIDENT & ALERT OVERVIEW */}
                <section
                  aria-label="Incident and Alert Overview"
                  className="bg-pure-white border border-border rounded-lg shadow-sm overflow-hidden"
                >
                  <div className="p-gutter-md lg:p-gutter-lg border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                    <div>
                      <h2 className="font-headline text-title-lg text-midnight">
                        Incident &amp; Alert Overview
                      </h2>
                      <p className="font-body text-body-sm text-slate-gray">
                        Active operational alerts with acknowledgement and audit trail tracking.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('platform-activity-logs')}
                      className="inline-flex items-center gap-gutter-xs font-body text-label-md text-royal-blue hover:underline"
                    >
                      <span>View Related Logs</span>
                      <span
                        className="material-symbols-outlined text-title-md"
                        aria-hidden="true"
                      >
                        open_in_new
                      </span>
                    </button>
                  </div>

                  {filteredAlerts.length === 0 ? (
                    <div className="p-gutter-xl flex flex-col items-center justify-center gap-gutter-sm text-center">
                      <div className="w-10 h-10 rounded-full bg-success-tint text-on-success-tint flex items-center justify-center">
                        <span
                          className="material-symbols-outlined text-title-md"
                          aria-hidden="true"
                        >
                          check_circle
                        </span>
                      </div>
                      <h3 className="font-headline text-title-md text-midnight">
                        No Active Incidents
                      </h3>
                      <p className="font-body text-body-sm text-slate-gray">
                        All monitored platform services are within configured thresholds.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-cloud-white border-b border-border">
                              <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                                Alert ID
                              </th>
                              <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                                Service
                              </th>
                              <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                                Severity
                              </th>
                              <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                                Description
                              </th>
                              <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                                Started At
                              </th>
                              <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                                Status
                              </th>
                              <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray text-right">
                                Action
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {filteredAlerts.map((a) => (
                              <tr key={a.id} className="hover:bg-cloud-white/60 transition-colors">
                                <td className="py-gutter-sm px-gutter-md font-mono text-mono-md text-midnight">
                                  {a.id}
                                </td>
                                <td className="py-gutter-sm px-gutter-md font-body text-label-md text-midnight">
                                  {a.service}
                                </td>
                                <td className="py-gutter-sm px-gutter-md">
                                  <span
                                    className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-label-sm ${badgeForStatus(
                                      a.severity,
                                    )}`}
                                  >
                                    {a.severity}
                                  </span>
                                </td>
                                <td className="py-gutter-sm px-gutter-md font-body text-body-sm text-slate-gray">
                                  {a.description}
                                </td>
                                <td className="py-gutter-sm px-gutter-md font-mono text-mono-md text-slate-gray tabular-nums">
                                  {a.startedAt}
                                </td>
                                <td className="py-gutter-sm px-gutter-md">
                                  <span
                                    className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-label-sm ${badgeForStatus(
                                      a.status,
                                    )}`}
                                  >
                                    {a.status}
                                  </span>
                                </td>
                                <td className="py-gutter-sm px-gutter-md text-right">
                                  <div className="inline-flex items-center gap-gutter-xs">
                                    {a.status === 'Active' && (
                                      <button
                                        type="button"
                                        onClick={() => handleAckAlert(a.id)}
                                        className="h-8 px-gutter-sm rounded bg-royal-blue text-on-royal-blue font-body text-body-sm hover:bg-royal-blue-hover"
                                      >
                                        Acknowledge
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDetailModal({
                                          title: `Alert ${a.id}`,
                                          rows: [
                                            ['Service', a.service],
                                            ['Severity', a.severity],
                                            ['Status', a.status],
                                            ['Started At', a.startedAt],
                                            ['Description', a.description],
                                          ],
                                        })
                                      }
                                      className="h-8 px-gutter-sm rounded bg-pure-white border border-border font-body text-body-sm text-deep-navy hover:bg-cloud-white"
                                    >
                                      View Details
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="md:hidden p-gutter-md flex flex-col gap-gutter-sm">
                        {filteredAlerts.map((a) => (
                          <div
                            key={a.id}
                            className="p-gutter-md rounded-md bg-cloud-white border border-border flex flex-col gap-gutter-xs"
                          >
                            <div className="flex items-center justify-between gap-gutter-sm">
                              <span className="font-mono text-mono-md text-midnight">
                                {a.id} · {a.service}
                              </span>
                              <span
                                className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-label-sm ${badgeForStatus(
                                  a.status,
                                )}`}
                              >
                                {a.status}
                              </span>
                            </div>
                            <p className="font-body text-body-sm text-slate-gray">
                              {a.description}
                            </p>
                            <div className="flex items-center justify-between pt-gutter-xs">
                              {a.status === 'Active' ? (
                                <button
                                  type="button"
                                  onClick={() => handleAckAlert(a.id)}
                                  className="h-8 px-gutter-sm rounded bg-royal-blue text-on-royal-blue font-body text-body-sm hover:bg-royal-blue-hover"
                                >
                                  Acknowledge
                                </button>
                              ) : (
                                <span />
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setDetailModal({
                                    title: `Alert ${a.id}`,
                                    rows: [
                                      ['Service', a.service],
                                      ['Severity', a.severity],
                                      ['Status', a.status],
                                      ['Started At', a.startedAt],
                                      ['Description', a.description],
                                    ],
                                  })
                                }
                                className="font-body text-label-md text-royal-blue"
                              >
                                View Details
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </section>

                {/* 13. HEALTH CHECK CONFIGURATION */}
                <section
                  aria-label="Health Check Configuration"
                  className="bg-pure-white border border-border rounded-lg shadow-sm overflow-hidden"
                >
                  <div className="p-gutter-md lg:p-gutter-lg border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                    <div>
                      <h2 className="font-headline text-title-lg text-midnight">
                        Health Check Configuration
                      </h2>
                      <p className="font-body text-body-sm text-slate-gray">
                        Authorized internal health-check intervals, timeouts, and alert thresholds.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleSaveConfig}
                      className="h-10 px-gutter-md rounded bg-royal-blue text-on-royal-blue font-body text-label-md inline-flex items-center gap-gutter-xs hover:bg-royal-blue-hover"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        save
                      </span>
                      <span>Save Configuration</span>
                    </button>
                  </div>

                  <AnimatePresence>
                    {configErrorBanner && (
                      <motion.div
                        variants={prefersReduced ? undefined : collapseVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        className="overflow-hidden"
                      >
                        <div className="mx-gutter-md mt-gutter-md p-gutter-sm rounded bg-error text-on-error flex items-center justify-between gap-gutter-sm">
                          <span className="font-body text-body-sm">
                            Health-check configuration failed: Arbitrary external URLs are blocked by
                            security policy. Use validated internal endpoints only.
                          </span>
                          <button
                            type="button"
                            onClick={() => setConfigErrorBanner(false)}
                            className="font-body text-label-md underline"
                          >
                            Dismiss
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-cloud-white border-b border-border">
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Service Name
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Health Check Endpoint
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Check Interval
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Timeout
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Failure Threshold
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                            Alert Config
                          </th>
                          <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray text-right">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {configs.map((c) => (
                          <tr key={c.id}>
                            <td className="py-gutter-sm px-gutter-md font-body text-label-md text-midnight">
                              {c.service}
                            </td>
                            <td className="py-gutter-sm px-gutter-md font-mono text-mono-md text-slate-gray">
                              {c.endpoint}
                            </td>
                            <td className="py-gutter-sm px-gutter-md font-mono text-mono-md text-midnight tabular-nums">
                              {c.interval}
                            </td>
                            <td className="py-gutter-sm px-gutter-md font-mono text-mono-md text-midnight tabular-nums">
                              {c.timeout}
                            </td>
                            <td className="py-gutter-sm px-gutter-md font-mono text-mono-md text-midnight tabular-nums">
                              {c.threshold}
                            </td>
                            <td className="py-gutter-sm px-gutter-md font-body text-body-sm text-slate-gray">
                              {c.alert}
                            </td>
                            <td className="py-gutter-sm px-gutter-md text-right">
                              <div className="inline-flex items-center gap-gutter-xs">
                                <button
                                  type="button"
                                  onClick={() => handleToggleConfig(c.id)}
                                  className={`h-8 px-gutter-sm rounded border border-border font-body text-body-sm ${
                                    c.enabled
                                      ? 'bg-success-tint text-on-success-tint'
                                      : 'bg-cloud-white text-slate-gray'
                                  }`}
                                >
                                  {c.enabled ? 'Enabled' : 'Disabled'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    showToast(
                                      `Authenticated probe to ${c.service} completed (200 OK).`,
                                      'success',
                                    )
                                  }
                                  className="h-8 px-gutter-sm rounded bg-pure-white border border-border font-body text-body-sm text-deep-navy hover:bg-cloud-white"
                                >
                                  Test Check
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* 14. MONITORING HISTORY */}
                <section
                  aria-label="Monitoring History"
                  className="bg-pure-white border border-border rounded-lg shadow-sm overflow-hidden"
                >
                  <div className="p-gutter-md lg:p-gutter-lg border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
                    <div>
                      <h2 className="font-headline text-title-lg text-midnight">
                        Monitoring History
                      </h2>
                      <p className="font-body text-body-sm text-slate-gray">
                        Historical service state transitions linked to System Activity Logs.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-gutter-sm">
                      <select
                        aria-label="Filter history by service"
                        value={histServiceFilter}
                        onChange={(e) => setHistServiceFilter(e.target.value)}
                        className="h-9 px-gutter-sm rounded bg-cloud-white border border-border font-body text-body-sm text-deep-navy"
                      >
                        <option value="ALL">All Services</option>
                        <option value="Configured Email Service">Configured Email Service</option>
                        <option value="Configured AI Provider">Configured AI Provider</option>
                        <option value="Backend API">Backend API</option>
                        <option value="PostgreSQL Database">PostgreSQL Database</option>
                      </select>
                      <select
                        aria-label="Filter history by status"
                        value={histStatusFilter}
                        onChange={(e) => setHistStatusFilter(e.target.value)}
                        className="h-9 px-gutter-sm rounded bg-cloud-white border border-border font-body text-body-sm text-deep-navy"
                      >
                        <option value="ALL">All Statuses</option>
                        <option value="Operational">Operational</option>
                        <option value="Degraded">Degraded</option>
                        <option value="Unavailable">Unavailable</option>
                      </select>
                    </div>
                  </div>

                  {filteredHistory.length === 0 ? (
                    <div className="p-gutter-xl flex flex-col items-center justify-center gap-gutter-sm text-center">
                      <span
                        className="material-symbols-outlined text-title-lg text-slate-gray"
                        aria-hidden="true"
                      >
                        history
                      </span>
                      <h3 className="font-headline text-title-md text-midnight">
                        No Historical Records
                      </h3>
                      <p className="font-body text-body-sm text-slate-gray">
                        No status transitions match the selected service or status filter.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-cloud-white border-b border-border">
                            <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                              Service
                            </th>
                            <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                              Previous Status
                            </th>
                            <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                              Current Status
                            </th>
                            <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                              Changed At
                            </th>
                            <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray">
                              Duration
                            </th>
                            <th className="py-gutter-sm px-gutter-md font-body text-label-md text-slate-gray text-right">
                              Action
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {filteredHistory.map((h) => (
                            <tr key={h.id} className="hover:bg-cloud-white/60 transition-colors">
                              <td className="py-gutter-sm px-gutter-md font-body text-label-md text-midnight">
                                {h.service}
                              </td>
                              <td className="py-gutter-sm px-gutter-md">
                                <span
                                  className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-label-sm ${badgeForStatus(
                                    h.prev,
                                  )}`}
                                >
                                  {h.prev}
                                </span>
                              </td>
                              <td className="py-gutter-sm px-gutter-md">
                                <span
                                  className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-label-sm ${badgeForStatus(
                                    h.curr,
                                  )}`}
                                >
                                  {h.curr}
                                </span>
                              </td>
                              <td className="py-gutter-sm px-gutter-md font-mono text-mono-md text-slate-gray tabular-nums">
                                {h.changedAt}
                              </td>
                              <td className="py-gutter-sm px-gutter-md font-mono text-mono-md text-midnight tabular-nums">
                                {h.duration}
                              </td>
                              <td className="py-gutter-sm px-gutter-md text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDetailModal({
                                      title: `Status Transition — ${h.service}`,
                                      rows: [
                                        ['Previous Status', h.prev],
                                        ['Current Status', h.curr],
                                        ['Changed At', h.changedAt],
                                        ['Duration in Previous State', h.duration],
                                        ['Event Summary', h.detail],
                                      ],
                                    })
                                  }
                                  className="h-8 px-gutter-sm rounded bg-pure-white border border-border font-body text-body-sm text-deep-navy hover:bg-cloud-white"
                                >
                                  View Details
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
        </AnimatePresence>
      </div>

      {/* DIAGNOSTIC DETAILS MODAL */}
      <AnimatedModal
        open={Boolean(detailModal)}
        onClose={() => setDetailModal(null)}
        maxWidthClass="max-w-lg"
        ariaLabelledBy="detail-modal-title"
      >
        {detailModal && (
          <div className="flex flex-col">
            <div className="px-gutter-lg py-gutter-md border-b border-border flex items-center justify-between gap-gutter-sm">
              <h3 id="detail-modal-title" className="font-headline text-title-lg text-midnight">
                {detailModal.title}
              </h3>
              <button
                type="button"
                onClick={() => setDetailModal(null)}
                aria-label="Close modal"
                className="w-8 h-8 rounded flex items-center justify-center text-slate-gray hover:text-midnight hover:bg-cloud-white"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div className="p-gutter-lg flex flex-col gap-gutter-md">
              {detailModal.rows.map(([label, val]) => (
                <div
                  key={label}
                  className="flex items-start justify-between gap-gutter-md py-gutter-xs border-b border-border last:border-b-0"
                >
                  <span className="font-body text-body-sm text-slate-gray shrink-0">{label}</span>
                  <span className="font-mono text-mono-md text-midnight text-right">{val}</span>
                </div>
              ))}
            </div>
            <div className="px-gutter-lg py-gutter-md bg-cloud-white border-t border-border flex items-center justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => {
                  setDetailModal(null);
                  navigate('platform-activity-logs');
                }}
                className="h-9 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy inline-flex items-center hover:bg-cloud-white"
              >
                Open Activity Logs
              </button>
              <button
                type="button"
                onClick={() => setDetailModal(null)}
                className="h-9 px-gutter-md rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </AnimatedModal>
    </PlatformAdminShell>
  );
};
