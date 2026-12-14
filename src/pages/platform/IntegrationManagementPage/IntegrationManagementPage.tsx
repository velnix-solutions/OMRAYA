import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PlatformAdminShell } from '../../../components/Shell/PlatformAdminShell';
import { useApp } from '../../../context/AppContext';
import { AnimatedDrawer } from '../../../components/motion/AnimatedDrawer';
import { AnimatedNumber } from '../../../components/motion/AnimatedNumber';
import { FadeIn } from '../../../components/motion/FadeIn';
import { SkeletonShimmer } from '../../../components/motion/SkeletonShimmer';
import { StaggerContainer, StaggerItem } from '../../../components/motion/StaggerContainer';
import { microTransition, pageExitTransition, pageTransition } from '../../../animations/transitions';
import { collapseVariants } from '../../../animations/variants';

type RoleModeOption = 'PLATFORM_ADMIN' | 'AGENCY_ADMIN' | 'AGENT_BLOCKED';
type ViewStateOption = 'ready' | 'loading' | 'empty' | 'error';

type IntegrationCategory =
  | 'AI Providers'
  | 'Communication'
  | 'Lead Capture'
  | 'CRM & Business Tools'
  | 'Infrastructure';

type IntegrationStatus =
  | 'Connected'
  | 'Error'
  | 'Pending Setup'
  | 'Not Configured'
  | 'Disconnected';

interface IntegrationItem {
  id: string;
  name: string;
  provider: string;
  category: IntegrationCategory;
  scope: 'Platform' | 'Agency';
  status: IntegrationStatus;
  desc: string;
  lastCheck: string;
  lastSync: string;
  created: string;
  updated: string;
  configVersion: string;
  icon: string;
  meta: Record<string, string>;
}

interface WebhookItem {
  id: string;
  name: string;
  integration: string;
  endpoint: string;
  events: string;
  status: 'Active' | 'Disabled';
  lastEvent: string;
  result: string;
}

interface AgencyIntegrationRow {
  agency: string;
  integration: string;
  provider: string;
  status: IntegrationStatus;
  lastCheck: string;
  lastActivity: string;
}

interface IntegrationLogItem {
  id: string;
  integration: string;
  provider: string;
  type: 'Connection' | 'Sync' | 'Webhook' | 'Test';
  status: 'Success' | 'Failed' | 'Pending';
  ts: string;
  dur: string;
  detail: string;
}

type DrawerMode =
  | { kind: 'add' }
  | { kind: 'details'; item: IntegrationItem }
  | { kind: 'configure'; item: IntegrationItem }
  | { kind: 'log'; log: IntegrationLogItem }
  | null;

const INITIAL_INTEGRATIONS: IntegrationItem[] = [
  {
    id: 'INT-101',
    name: 'OpenAI API',
    provider: 'OpenAI',
    category: 'AI Providers',
    scope: 'Platform',
    status: 'Connected',
    desc: 'Primary LLM inference for property inquiry qualification and chat.',
    lastCheck: '2026-12-13 10:34 UTC',
    lastSync: 'Real-time',
    created: '2026-01-14',
    updated: '2026-12-10',
    configVersion: 'v2.4',
    icon: 'smart_toy',
    meta: { Model: 'gpt-4o-mini', Timeout: '10,000 ms', 'Rate Limit': '500 req/min' },
  },
  {
    id: 'INT-102',
    name: 'Anthropic Claude',
    provider: 'Anthropic',
    category: 'AI Providers',
    scope: 'Platform',
    status: 'Connected',
    desc: 'Secondary reasoning provider for long-form lead summaries.',
    lastCheck: '2026-12-13 10:34 UTC',
    lastSync: 'Real-time',
    created: '2026-03-02',
    updated: '2026-12-08',
    configVersion: 'v1.8',
    icon: 'psychology',
    meta: { Model: 'claude-3-5-sonnet', Timeout: '12,000 ms', 'Rate Limit': '250 req/min' },
  },
  {
    id: 'INT-103',
    name: 'SendGrid Email Service',
    provider: 'SendGrid',
    category: 'Communication',
    scope: 'Platform',
    status: 'Connected',
    desc: 'Transactional notifications, agent invites, and follow-up reminders.',
    lastCheck: '2026-12-13 10:32 UTC',
    lastSync: '2026-12-13 10:30 UTC',
    created: '2026-01-10',
    updated: '2026-11-28',
    configVersion: 'v3.1',
    icon: 'mail',
    meta: {
      'Sender Name': 'OMRAYA Notifications',
      'Sender Email': 'noreply@omraya.io',
      TLS: 'Enforced',
    },
  },
  {
    id: 'INT-104',
    name: 'WhatsApp Business Platform',
    provider: 'Meta Cloud API',
    category: 'Communication',
    scope: 'Agency',
    status: 'Error',
    desc: 'Two-way WhatsApp lead intake and verified template messaging.',
    lastCheck: '2026-12-13 10:33 UTC',
    lastSync: '2026-12-13 09:45 UTC',
    created: '2026-04-18',
    updated: '2026-12-13',
    configVersion: 'v2.0',
    icon: 'chat',
    meta: {
      'Phone Number ID': 'pn_9948210',
      Webhook: 'Enabled',
      'Last Error': 'Token expired for 1 agency workspace',
    },
  },
  {
    id: 'INT-105',
    name: 'Website Lead Forms',
    provider: 'OMRAYA Embed',
    category: 'Lead Capture',
    scope: 'Agency',
    status: 'Connected',
    desc: 'Embeddable property inquiry capture forms with origin validation.',
    lastCheck: '2026-12-13 10:35 UTC',
    lastSync: '2026-12-13 10:34 UTC',
    created: '2026-01-12',
    updated: '2026-12-01',
    configVersion: 'v1.5',
    icon: 'web',
    meta: { 'Allowed Origins': '48 verified domains', Captcha: 'Turnstile Active' },
  },
  {
    id: 'INT-106',
    name: 'Website AI Chatbot',
    provider: 'OMRAYA Widget',
    category: 'Lead Capture',
    scope: 'Agency',
    status: 'Connected',
    desc: 'Conversational property assistant embedded on agency portals.',
    lastCheck: '2026-12-13 10:35 UTC',
    lastSync: 'Real-time',
    created: '2026-02-04',
    updated: '2026-12-11',
    configVersion: 'v2.2',
    icon: 'forum',
    meta: { 'Active Embeds': '41 workspaces', 'Stream Mode': 'SSE' },
  },
  {
    id: 'INT-107',
    name: 'HubSpot CRM',
    provider: 'HubSpot',
    category: 'CRM & Business Tools',
    scope: 'Agency',
    status: 'Pending Setup',
    desc: 'Bidirectional qualified lead synchronization to HubSpot Deals.',
    lastCheck: 'Not checked',
    lastSync: 'Never',
    created: '2026-12-10',
    updated: '2026-12-10',
    configVersion: 'v0.1',
    icon: 'sync_alt',
    meta: { 'OAuth App': 'Awaiting consent', 'Sync Interval': '15 min' },
  },
  {
    id: 'INT-108',
    name: 'Salesforce Connector',
    provider: 'Salesforce',
    category: 'CRM & Business Tools',
    scope: 'Agency',
    status: 'Not Configured',
    desc: 'Enterprise CRM lead and opportunity export.',
    lastCheck: 'Not checked',
    lastSync: 'Never',
    created: '—',
    updated: '—',
    configVersion: '—',
    icon: 'cloud_sync',
    meta: { Status: 'Coming Soon / Not Configured' },
  },
  {
    id: 'INT-109',
    name: 'S3 Cloud Storage',
    provider: 'AWS S3',
    category: 'Infrastructure',
    scope: 'Platform',
    status: 'Connected',
    desc: 'Encrypted storage for agency logos, floorplans, and exports.',
    lastCheck: '2026-12-13 10:35 UTC',
    lastSync: '2026-12-13 10:35 UTC',
    created: '2026-01-05',
    updated: '2026-11-19',
    configVersion: 'v4.0',
    icon: 'cloud_upload',
    meta: { Bucket: 'omraya-prod-assets', Encryption: 'AES-256 KMS' },
  },
  {
    id: 'INT-110',
    name: 'Background Job Services',
    provider: 'BullMQ / Redis',
    category: 'Infrastructure',
    scope: 'Platform',
    status: 'Disconnected',
    desc: 'Async export rendering and scheduled follow-up digest workers.',
    lastCheck: '2026-12-13 10:15 UTC',
    lastSync: 'Paused',
    created: '2026-01-05',
    updated: '2026-12-13',
    configVersion: 'v2.9',
    icon: 'memory',
    meta: { Queues: 'exports, webhooks, digests', State: 'Maintenance pause' },
  },
];

const INITIAL_WEBHOOKS: WebhookItem[] = [
  {
    id: 'WH-01',
    name: 'WhatsApp Inbound Hook',
    integration: 'WhatsApp Business Platform',
    endpoint: 'https://api.omraya.io/v1/hooks/wa',
    events: 'message.received, status.updated',
    status: 'Active',
    lastEvent: '2026-12-13 10:31 UTC',
    result: '200 OK',
  },
  {
    id: 'WH-02',
    name: 'Website Form Capture Hook',
    integration: 'Website Lead Forms',
    endpoint: 'https://api.omraya.io/v1/hooks/forms',
    events: 'lead.submitted',
    status: 'Active',
    lastEvent: '2026-12-13 10:34 UTC',
    result: '200 OK',
  },
  {
    id: 'WH-03',
    name: 'HubSpot Deal Sync Hook',
    integration: 'HubSpot CRM',
    endpoint: 'https://api.omraya.io/v1/hooks/hubspot',
    events: 'deal.updated',
    status: 'Disabled',
    lastEvent: '—',
    result: 'Pending Setup',
  },
];

const AGENCY_INTEGRATIONS: AgencyIntegrationRow[] = [
  {
    agency: 'Skyline Properties',
    integration: 'Website AI Chatbot',
    provider: 'OMRAYA Widget',
    status: 'Connected',
    lastCheck: '10:34 UTC',
    lastActivity: 'Lead captured 2m ago',
  },
  {
    agency: 'Oasis Realty Group',
    integration: 'WhatsApp Business Platform',
    provider: 'Meta Cloud API',
    status: 'Error',
    lastCheck: '10:33 UTC',
    lastActivity: 'Auth refresh failed 45m ago',
  },
  {
    agency: 'Al Noor Brokerage',
    integration: 'Website Lead Forms',
    provider: 'OMRAYA Embed',
    status: 'Connected',
    lastCheck: '10:32 UTC',
    lastActivity: 'Form submission 9m ago',
  },
  {
    agency: 'Marina Crest Homes',
    integration: 'Website AI Chatbot',
    provider: 'OMRAYA Widget',
    status: 'Connected',
    lastCheck: '10:31 UTC',
    lastActivity: 'Qualification synced 14m ago',
  },
  {
    agency: 'Desert Rose Estates',
    integration: 'HubSpot CRM',
    provider: 'HubSpot',
    status: 'Pending Setup',
    lastCheck: '—',
    lastActivity: 'Awaiting OAuth authorization',
  },
];

const INITIAL_LOGS: IntegrationLogItem[] = [
  {
    id: 'EVT-5041',
    integration: 'OpenAI API',
    provider: 'OpenAI',
    type: 'Test',
    status: 'Success',
    ts: '2026-12-13 10:34 UTC',
    dur: '184ms',
    detail: 'Health endpoint returned HTTP 200. Latency within SLA.',
  },
  {
    id: 'EVT-5040',
    integration: 'WhatsApp Business Platform',
    provider: 'Meta Cloud API',
    type: 'Connection',
    status: 'Failed',
    ts: '2026-12-13 10:33 UTC',
    dur: '412ms',
    detail: 'Authentication Failed: OAuth token expired for Oasis Realty Group.',
  },
  {
    id: 'EVT-5039',
    integration: 'Website Lead Forms',
    provider: 'OMRAYA Embed',
    type: 'Webhook',
    status: 'Success',
    ts: '2026-12-13 10:31 UTC',
    dur: '64ms',
    detail: 'HMAC-SHA256 signature verified; payload deduplicated and queued.',
  },
  {
    id: 'EVT-5038',
    integration: 'SendGrid Email Service',
    provider: 'SendGrid',
    type: 'Sync',
    status: 'Success',
    ts: '2026-12-13 10:30 UTC',
    dur: '290ms',
    detail: 'Delivered 142 queued notification emails.',
  },
  {
    id: 'EVT-5037',
    integration: 'HubSpot CRM',
    provider: 'HubSpot',
    type: 'Connection',
    status: 'Pending',
    ts: '2026-12-13 09:50 UTC',
    dur: '—',
    detail: 'Awaiting workspace administrator OAuth consent.',
  },
  {
    id: 'EVT-5036',
    integration: 'S3 Cloud Storage',
    provider: 'AWS S3',
    type: 'Test',
    status: 'Success',
    ts: '2026-12-13 09:30 UTC',
    dur: '95ms',
    detail: 'Bucket write/read probe succeeded.',
  },
];

const CATEGORIES: Array<'ALL' | IntegrationCategory> = [
  'ALL',
  'AI Providers',
  'Communication',
  'Lead Capture',
  'CRM & Business Tools',
  'Infrastructure',
];

function statusBadgeClass(status: string): string {
  if (status === 'Connected' || status === 'Active' || status === 'Success') {
    return 'bg-success-tint text-on-success-tint';
  }
  if (status === 'Pending Setup' || status === 'Pending') {
    return 'bg-warning-tint text-on-warning-tint';
  }
  if (status === 'Error' || status === 'Failed') {
    return 'bg-error text-on-error';
  }
  if (status === 'Disconnected' || status === 'Disabled') {
    return 'bg-cloud-white text-deep-navy border border-border';
  }
  return 'bg-cloud-white text-slate-gray border border-border';
}

export const IntegrationManagementPage: React.FC = () => {
  const { navigate, showToast } = useApp();

  const [search, setSearch] = useState('');
  const [roleMode, setRoleMode] = useState<RoleModeOption>('PLATFORM_ADMIN');
  const [activeCategory, setActiveCategory] = useState<'ALL' | IntegrationCategory>('ALL');
  const [viewState, setViewState] = useState<ViewStateOption>('ready');
  const [lastRefreshed, setLastRefreshed] = useState('Checked 10:35 UTC');

  const [integrations, setIntegrations] = useState<IntegrationItem[]>(INITIAL_INTEGRATIONS);
  const [webhooks, setWebhooks] = useState<WebhookItem[]>(INITIAL_WEBHOOKS);
  const [logs, setLogs] = useState<IntegrationLogItem[]>(INITIAL_LOGS);

  const [logTypeFilter, setLogTypeFilter] = useState('ALL');
  const [logStatusFilter, setLogStatusFilter] = useState('ALL');
  const [logDateFilter, setLogDateFilter] = useState('ALL');

  const [drawer, setDrawer] = useState<DrawerMode>(null);

  // Add Integration drawer state
  const [addCat, setAddCat] = useState<IntegrationCategory>('AI Providers');
  const [addProv, setAddProv] = useState('');
  const [addName, setAddName] = useState('');
  const [addScope, setAddScope] = useState<'Platform' | 'Agency'>('Platform');
  const [addSecret, setAddSecret] = useState('');
  const [addDesc, setAddDesc] = useState('');

  // Configure Integration drawer state
  const [cfgMeta, setCfgMeta] = useState<Record<string, string>>({});
  const [cfgRotateSecret, setCfgRotateSecret] = useState('');

  const logsSectionRef = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const scopedIntegrations = useMemo(() => {
    return roleMode === 'AGENCY_ADMIN'
      ? integrations.filter((i) => i.scope === 'Agency')
      : integrations;
  }, [integrations, roleMode]);

  const summary = useMemo(() => {
    return {
      total: scopedIntegrations.length,
      connected: scopedIntegrations.filter((i) => i.status === 'Connected').length,
      disconnected: scopedIntegrations.filter((i) => i.status === 'Disconnected').length,
      failed: scopedIntegrations.filter((i) => i.status === 'Error').length,
      pending: scopedIntegrations.filter(
        (i) => i.status === 'Pending Setup' || i.status === 'Not Configured',
      ).length,
    };
  }, [scopedIntegrations]);

  const visibleIntegrations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedIntegrations.filter((i) => {
      if (activeCategory !== 'ALL' && i.category !== activeCategory) return false;
      if (
        q &&
        !i.name.toLowerCase().includes(q) &&
        !i.provider.toLowerCase().includes(q) &&
        !i.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [scopedIntegrations, activeCategory, search]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (logTypeFilter !== 'ALL' && l.type !== logTypeFilter) return false;
      if (logStatusFilter !== 'ALL' && l.status !== logStatusFilter) return false;
      if (logDateFilter === 'Today' && !l.ts.startsWith('2026-12-13')) return false;
      if (
        q &&
        !l.id.toLowerCase().includes(q) &&
        !l.integration.toLowerCase().includes(q) &&
        !l.provider.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [logs, logTypeFilter, logStatusFilter, logDateFilter, search]);

  const refreshStatus = () => {
    setViewState('loading');
    window.setTimeout(() => {
      setViewState('ready');
      const now = new Date();
      const hh = String(now.getUTCHours()).padStart(2, '0');
      const mm = String(now.getUTCMinutes()).padStart(2, '0');
      setLastRefreshed(`Checked ${hh}:${mm} UTC`);
      showToast('Integration health checks refreshed.', 'success');
    }, 350);
  };

  const resetFilters = () => {
    setSearch('');
    setLogTypeFilter('ALL');
    setLogStatusFilter('ALL');
    setLogDateFilter('ALL');
    setViewState('ready');
    setActiveCategory('ALL');
  };

  const runConnectionTest = (item: IntegrationItem) => {
    const now = new Date();
    const hh = String(now.getUTCHours()).padStart(2, '0');
    const mm = String(now.getUTCMinutes()).padStart(2, '0');
    const stamp = `2026-12-13 ${hh}:${mm} UTC`;

    if (item.status === 'Error') {
      setLogs((prev) => [
        {
          id: `EVT-${5042 + prev.length}`,
          integration: item.name,
          provider: item.provider,
          type: 'Test',
          status: 'Failed',
          ts: stamp,
          dur: '390ms',
          detail: 'Authentication Failed: OAuth token expired.',
        },
        ...prev,
      ]);
      showToast(`Test result for ${item.name}: Authentication Failed (token expired).`, 'error');
      return;
    }

    setIntegrations((prev) =>
      prev.map((x) => (x.id === item.id ? { ...x, lastCheck: stamp } : x)),
    );
    setLogs((prev) => [
      {
        id: `EVT-${5042 + prev.length}`,
        integration: item.name,
        provider: item.provider,
        type: 'Test',
        status: 'Success',
        ts: stamp,
        dur: '142ms',
        detail: `Connection probe succeeded for ${item.provider}.`,
      },
      ...prev,
    ]);
    showToast(`Test result for ${item.name}: Connection Successful.`, 'success');
  };

  const disconnectIntegration = (item: IntegrationItem) => {
    setIntegrations((prev) =>
      prev.map((x) =>
        x.id === item.id ? { ...x, status: 'Disconnected', lastSync: 'Paused' } : x,
      ),
    );
    showToast(`${item.name} disconnected.`, 'info');
  };

  const toggleWebhook = (wh: WebhookItem) => {
    const nextStatus = wh.status === 'Active' ? 'Disabled' : 'Active';
    setWebhooks((prev) =>
      prev.map((w) => (w.id === wh.id ? { ...w, status: nextStatus } : w)),
    );
    showToast(`${wh.name} is now ${nextStatus}.`, 'info');
  };

  const openAddDrawer = () => {
    setAddCat('AI Providers');
    setAddProv('');
    setAddName('');
    setAddScope(roleMode === 'AGENCY_ADMIN' ? 'Agency' : 'Platform');
    setAddSecret('');
    setAddDesc('');
    setDrawer({ kind: 'add' });
  };

  const saveNewIntegration = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addName.trim() || !addProv.trim() || !addSecret.trim()) {
      showToast('Please complete all required configuration fields.', 'error');
      return;
    }
    const newItem: IntegrationItem = {
      id: `INT-${111 + integrations.length}`,
      name: addName.trim(),
      provider: addProv.trim(),
      category: addCat,
      scope: addScope,
      status: 'Pending Setup',
      desc: addDesc.trim() || 'Configured via Platform Admin.',
      lastCheck: 'Pending test',
      lastSync: 'Never',
      created: '2026-12-13',
      updated: '2026-12-13',
      configVersion: 'v1.0',
      icon: 'hub',
      meta: { 'Credential Status': 'Stored in Vault (Redacted)' },
    };
    setIntegrations((prev) => [newItem, ...prev]);
    setDrawer(null);
    showToast(
      `${newItem.name} saved with Pending Setup status. Run Test Connection to verify.`,
      'success',
    );
  };

  const openConfigureDrawer = (item: IntegrationItem) => {
    setCfgMeta({ ...item.meta });
    setCfgRotateSecret('');
    setDrawer({ kind: 'configure', item });
  };

  const saveConfiguration = (item: IntegrationItem) => {
    setIntegrations((prev) =>
      prev.map((x) =>
        x.id === item.id
          ? {
              ...x,
              meta: { ...cfgMeta },
              updated: '2026-12-13',
              status: x.status === 'Not Configured' ? 'Pending Setup' : x.status,
            }
          : x,
      ),
    );
    setDrawer(null);
    showToast(
      cfgRotateSecret.trim()
        ? `Updated configuration and rotated vault credential for ${item.name}.`
        : `Updated configuration for ${item.name}.`,
      'success',
    );
  };

  return (
    <PlatformAdminShell
      breadcrumb="Integration Management"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search integrations, providers, or event IDs..."
    >
      <div className="max-w-[1440px] mx-auto pb-16 flex flex-col gap-gutter-lg">
        {/* 403 ACCESS DENIED STATE */}
        <AnimatePresence mode="wait">
          {roleMode === 'AGENT_BLOCKED' ? (
            <motion.section
              key="blocked"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={pageTransition}
              className="bg-pure-white border border-error rounded-lg p-gutter-xl flex flex-col items-center justify-center gap-gutter-md text-center"
            >
              <div className="w-12 h-12 rounded-full bg-error text-on-error flex items-center justify-center">
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  gpp_bad
                </span>
              </div>
              <h1 className="font-headline text-headline-md text-midnight">
                403 — Integration Management Restricted
              </h1>
              <p className="font-body text-body-md text-slate-gray max-w-lg">
                Sales Managers and Real Estate Agents cannot access platform-level integration
                configurations or webhook endpoints.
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
          ) : (
            <motion.div
              key="main"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
              transition={pageTransition}
              className="flex flex-col gap-gutter-lg"
            >
              {/* AGENCY ADMIN SCOPED BANNER */}
              <AnimatePresence>
                {roleMode === 'AGENCY_ADMIN' && (
                  <motion.div
                    variants={collapseVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="overflow-hidden"
                  >
                    <div className="bg-blue-tint border border-royal-blue rounded-lg px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-sm">
                        <span
                          className="material-symbols-outlined text-title-md text-on-blue-tint"
                          aria-hidden="true"
                        >
                          verified_user
                        </span>
                        <span className="font-body text-body-sm text-on-blue-tint">
                          Scoped View: Showing agency-permitted integrations for{' '}
                          <strong>Skyline Properties</strong>. Platform-level credentials and
                          infrastructure services are hidden.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setRoleMode('PLATFORM_ADMIN')}
                        className="font-body text-label-md text-on-blue-tint underline"
                      >
                        Switch to Platform Admin
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

            {/* 3. PAGE HEADER */}
            <section className="flex flex-col xl:flex-row xl:items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <h1 className="font-headline text-headline-md text-midnight">
                    Integration Management
                  </h1>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-cyan-tint text-on-cyan-tint font-mono text-label-sm">
                    DEMO WORKSPACE
                  </span>
                  <span className="font-mono text-label-sm text-slate-gray">{lastRefreshed}</span>
                </div>
                <p className="font-body text-body-md text-slate-gray">
                  Monitor external services, manage platform connections, and review integration
                  health.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() =>
                    logsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="h-10 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy inline-flex items-center gap-gutter-xs hover:bg-cloud-white transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    receipt_long
                  </span>
                  <span>Integration Logs</span>
                </button>

                <button
                  type="button"
                  onClick={refreshStatus}
                  className="h-10 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy inline-flex items-center gap-gutter-xs hover:bg-cloud-white transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    refresh
                  </span>
                  <span>Refresh Status</span>
                </button>

                <button
                  type="button"
                  onClick={openAddDrawer}
                  className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md inline-flex items-center gap-gutter-xs hover:bg-royal-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    add_link
                  </span>
                  <span>Add Integration</span>
                </button>
              </div>
            </section>

            {/* 4. FIVE SUMMARY CARDS */}
            <StaggerContainer
              aria-label="Integration Summary"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md"
            >
              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">
                    Total Integrations
                  </span>
                  <span className="font-headline text-headline-md text-midnight tabular-nums">
                    <AnimatedNumber value={summary.total} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">
                    Registered configurations
                  </span>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">Connected</span>
                  <span className="font-headline text-headline-md text-on-success-tint tabular-nums">
                    <AnimatedNumber value={summary.connected} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">
                    Verified active checks
                  </span>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">Disconnected</span>
                  <span className="font-headline text-headline-md text-midnight tabular-nums">
                    <AnimatedNumber value={summary.disconnected} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">Manually paused</span>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">Failed</span>
                  <span className="font-headline text-headline-md text-error tabular-nums">
                    <AnimatedNumber value={summary.failed} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">
                    Connection or sync error
                  </span>
                </div>
              </StaggerItem>

              <StaggerItem>
                <div className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-md text-slate-gray">Pending Setup</span>
                  <span className="font-headline text-headline-md text-on-warning-tint tabular-nums">
                    <AnimatedNumber value={summary.pending} />
                  </span>
                  <span className="font-body text-body-sm text-slate-gray">
                    Awaiting configuration
                  </span>
                </div>
              </StaggerItem>
            </StaggerContainer>

            {/* CATEGORY FILTER, ROLE PREVIEW & STATE PREVIEW */}
            <section
              aria-label="Category and State Filters"
              className="bg-pure-white border border-border rounded-lg px-gutter-md py-gutter-sm shadow-sm flex flex-wrap items-center justify-between gap-gutter-sm"
            >
              <div
                className="flex flex-wrap items-center gap-gutter-xs"
                role="tablist"
                aria-label="Integration categories"
              >
                {CATEGORIES.map((cat) => {
                  const active = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveCategory(cat)}
                      className={`relative h-9 px-gutter-sm rounded font-body text-label-md transition-colors ${
                        active ? 'text-on-deep-navy' : 'text-slate-gray hover:bg-cloud-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="integration-cat-pill"
                          transition={microTransition}
                          className="absolute inset-0 rounded bg-deep-navy"
                        />
                      )}
                      <span className="relative z-10">
                        {cat === 'ALL' ? 'All Categories' : cat}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <label htmlFor="int-role-preview" className="font-body text-body-sm text-slate-gray">
                  Permission View:
                </label>
                <select
                  id="int-role-preview"
                  value={roleMode}
                  onChange={(e) => setRoleMode(e.target.value as RoleModeOption)}
                  className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-deep-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                >
                  <option value="PLATFORM_ADMIN">Role: Platform Admin</option>
                  <option value="AGENCY_ADMIN">Role: Agency Admin (Scoped)</option>
                  <option value="AGENT_BLOCKED">Role: Sales Manager / Agent (403)</option>
                </select>

                <label
                  htmlFor="int-view-state-select"
                  className="font-body text-body-sm text-slate-gray"
                >
                  State:
                </label>
                <select
                  id="int-view-state-select"
                  value={viewState}
                  onChange={(e) => setViewState(e.target.value as ViewStateOption)}
                  className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-deep-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                >
                  <option value="ready">Live Data</option>
                  <option value="loading">Loading</option>
                  <option value="empty">Empty State</option>
                  <option value="error">API Error</option>
                </select>
              </div>
            </section>

            {/* LOADING / EMPTY / ERROR / READY STATES */}
            <AnimatePresence mode="wait">
              {viewState === 'loading' && (
                <motion.section
                  key="loading"
                  initial={prefersReducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={pageExitTransition}
                  aria-live="polite"
                >
                  <SkeletonShimmer
                    count={3}
                    className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md"
                    itemClassName="h-44 rounded-lg border border-border"
                  />
                </motion.section>
              )}

              {viewState === 'empty' && (
                <motion.section
                  key="empty"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={pageTransition}
                  className="bg-pure-white border border-border rounded-lg p-gutter-xl flex flex-col items-center justify-center gap-gutter-md text-center"
                >
                  <span
                    className="material-symbols-outlined text-headline-lg text-slate-gray"
                    aria-hidden="true"
                  >
                    hub
                  </span>
                  <h2 className="font-headline text-title-lg text-midnight">
                    No Integrations Found
                  </h2>
                  <p className="font-body text-body-md text-slate-gray max-w-md">
                    No configured integrations match your current category or search query.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                  >
                    Reset Filters
                  </button>
                </motion.section>
              )}

              {viewState === 'error' && (
                <motion.section
                  key="error"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={pageTransition}
                  className="bg-pure-white border border-error rounded-lg p-gutter-xl flex flex-col items-center justify-center gap-gutter-md text-center"
                >
                  <span
                    className="material-symbols-outlined text-headline-lg text-error"
                    aria-hidden="true"
                  >
                    cloud_off
                  </span>
                  <h2 className="font-headline text-title-lg text-midnight">
                    Unable to Load Integration Health
                  </h2>
                  <p className="font-body text-body-md text-slate-gray max-w-md">
                    The integration registry service could not be reached. Retry to verify
                    connection statuses.
                  </p>
                  <button
                    type="button"
                    onClick={refreshStatus}
                    className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                  >
                    Retry
                  </button>
                </motion.section>
              )}

              {/* READY CONTENT */}
              {viewState === 'ready' && (
                <motion.div
                  key="ready"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={pageTransition}
                  className="flex flex-col gap-gutter-lg"
                >
                  {/* 5 & 6. INTEGRATION CARDS GRID */}
                  <section
                    aria-label="Configured Integrations"
                    className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md"
                  >
                    {visibleIntegrations.length === 0 ? (
                      <div className="col-span-full bg-pure-white border border-border rounded-lg p-gutter-lg text-center text-slate-gray font-body text-body-sm">
                        No integrations match the active filter.
                      </div>
                    ) : (
                      visibleIntegrations.map((i, idx) => (
                        <FadeIn key={i.id} delay={Math.min(idx * 0.03, 0.18)}>
                          <article className="h-full bg-pure-white border border-border rounded-lg p-gutter-md shadow-sm omraya-card-hover flex flex-col justify-between gap-gutter-md">
                        <div className="flex flex-col gap-gutter-sm">
                          <div className="flex items-start justify-between gap-gutter-sm">
                            <div className="flex items-center gap-gutter-sm min-w-0">
                              <div className="w-10 h-10 rounded-lg bg-cloud-white border border-border flex items-center justify-center text-deep-navy shrink-0">
                                <span
                                  className="material-symbols-outlined text-title-lg"
                                  aria-hidden="true"
                                >
                                  {i.icon}
                                </span>
                              </div>
                              <div className="flex flex-col min-w-0">
                                <h3 className="font-headline text-title-md text-midnight truncate">
                                  {i.name}
                                </h3>
                                <span className="font-mono text-label-sm text-slate-gray">
                                  {i.category} · {i.scope}
                                </span>
                              </div>
                            </div>
                            <span
                              className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm shrink-0 ${statusBadgeClass(i.status)}`}
                            >
                              {i.status}
                            </span>
                          </div>

                          <p className="font-body text-body-sm text-slate-gray">{i.desc}</p>

                          <div className="grid grid-cols-2 gap-gutter-xs border-t border-border pt-gutter-sm font-body text-body-sm">
                            <div>
                              <span className="text-slate-gray">Last Check</span>
                              <div className="font-mono text-label-sm text-midnight">
                                {i.lastCheck}
                              </div>
                            </div>
                            <div>
                              <span className="text-slate-gray">Last Sync</span>
                              <div className="font-mono text-label-sm text-midnight">
                                {i.lastSync}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-gutter-xs border-t border-border pt-gutter-sm">
                          <button
                            type="button"
                            onClick={() => openConfigureDrawer(i)}
                            className="h-8 px-gutter-sm rounded bg-royal-blue text-on-royal-blue font-body text-label-sm hover:bg-royal-blue-hover transition-colors"
                          >
                            Configure
                          </button>
                          <button
                            type="button"
                            onClick={() => setDrawer({ kind: 'details', item: i })}
                            className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-sm text-deep-navy hover:bg-cloud-white transition-colors"
                          >
                            View Details
                          </button>
                          {i.status !== 'Not Configured' && (
                            <button
                              type="button"
                              onClick={() => runConnectionTest(i)}
                              className="h-8 px-gutter-sm rounded border border-border bg-cloud-white font-body text-label-sm text-deep-navy hover:bg-pure-white transition-colors"
                            >
                              Test Connection
                            </button>
                          )}
                          {i.status === 'Connected' && (
                            <button
                              type="button"
                              onClick={() => disconnectIntegration(i)}
                              className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-sm text-error hover:bg-cloud-white transition-colors"
                            >
                              Disconnect
                            </button>
                          )}
                        </div>
                      </article>
                    </FadeIn>
                      ))
                    )}
                  </section>

                {/* 12. WEBHOOK MANAGEMENT */}
                <section
                  aria-label="Webhook Management"
                  className="bg-pure-white border border-border rounded-lg shadow-sm overflow-hidden flex flex-col"
                >
                  <div className="p-gutter-lg border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                    <div className="flex flex-col gap-gutter-xs">
                      <h2 className="font-headline text-title-lg text-midnight">
                        Webhook Management
                      </h2>
                      <p className="font-body text-body-sm text-slate-gray">
                        Signed inbound &amp; outbound webhooks with HMAC signature verification,
                        replay protection, and idempotent delivery.
                      </p>
                    </div>
                    <span className="px-gutter-sm py-0.5 rounded-full bg-cyan-tint text-on-cyan-tint font-mono text-label-sm self-start">
                      HMAC-SHA256 VERIFIED
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-cloud-white border-b border-border">
                        <tr>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Webhook Name
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Integration
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Endpoint
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Event Types
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Status
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Last Event / Result
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy text-right"
                          >
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border font-body text-body-sm text-midnight">
                        {webhooks.map((w) => (
                          <tr key={w.id} className="hover:bg-cloud-white/60 transition-colors">
                            <td className="py-gutter-sm px-gutter-md font-label text-midnight">
                              {w.name}
                            </td>
                            <td className="py-gutter-sm px-gutter-md text-deep-navy">
                              {w.integration}
                            </td>
                            <td className="py-gutter-sm px-gutter-md font-mono text-label-sm text-slate-gray">
                              {w.endpoint}
                            </td>
                            <td className="py-gutter-sm px-gutter-md font-mono text-label-sm text-midnight">
                              {w.events}
                            </td>
                            <td className="py-gutter-sm px-gutter-md">
                              <span
                                className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm ${statusBadgeClass(w.status)}`}
                              >
                                {w.status}
                              </span>
                            </td>
                            <td className="py-gutter-sm px-gutter-md font-mono text-label-sm text-slate-gray">
                              {w.lastEvent} · {w.result}
                            </td>
                            <td className="py-gutter-sm px-gutter-md text-right">
                              <div className="inline-flex items-center gap-gutter-xs">
                                <button
                                  type="button"
                                  onClick={() =>
                                    showToast(`Webhook signature test sent to ${w.name}.`, 'success')
                                  }
                                  className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-sm text-deep-navy hover:bg-cloud-white"
                                >
                                  Test
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleWebhook(w)}
                                  className="h-8 px-gutter-sm rounded border border-border bg-cloud-white font-body text-label-sm text-deep-navy hover:bg-pure-white"
                                >
                                  {w.status === 'Active' ? 'Disable' : 'Enable'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* 13. AGENCY-LEVEL INTEGRATION MANAGEMENT (Hidden in Scoped Agency Admin View) */}
                {roleMode !== 'AGENCY_ADMIN' && (
                  <section
                    aria-label="Agency-Level Integration Management"
                    className="bg-pure-white border border-border rounded-lg shadow-sm overflow-hidden flex flex-col"
                  >
                    <div className="p-gutter-lg border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                      <div className="flex flex-col gap-gutter-xs">
                        <h2 className="font-headline text-title-lg text-midnight">
                          Agency-Level Integration Status
                        </h2>
                        <p className="font-body text-body-sm text-slate-gray">
                          Review connected services per agency. Agency-specific secrets and private
                          tokens are never exposed.
                        </p>
                      </div>
                      <span className="font-mono text-label-sm text-slate-gray">
                        {AGENCY_INTEGRATIONS.length} agency connections
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-cloud-white border-b border-border">
                          <tr>
                            <th
                              scope="col"
                              className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                            >
                              Agency
                            </th>
                            <th
                              scope="col"
                              className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                            >
                              Integration
                            </th>
                            <th
                              scope="col"
                              className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                            >
                              Provider
                            </th>
                            <th
                              scope="col"
                              className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                            >
                              Status
                            </th>
                            <th
                              scope="col"
                              className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                            >
                              Last Check
                            </th>
                            <th
                              scope="col"
                              className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                            >
                              Last Activity
                            </th>
                            <th
                              scope="col"
                              className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy text-right"
                            >
                              Action
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border font-body text-body-sm text-midnight">
                          {AGENCY_INTEGRATIONS.map((a) => (
                            <tr
                              key={`${a.agency}-${a.integration}`}
                              className="hover:bg-cloud-white/60 transition-colors"
                            >
                              <td className="py-gutter-sm px-gutter-md font-label text-midnight">
                                {a.agency}
                              </td>
                              <td className="py-gutter-sm px-gutter-md text-deep-navy">
                                {a.integration}
                              </td>
                              <td className="py-gutter-sm px-gutter-md font-mono text-label-sm text-slate-gray">
                                {a.provider}
                              </td>
                              <td className="py-gutter-sm px-gutter-md">
                                <span
                                  className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm ${statusBadgeClass(a.status)}`}
                                >
                                  {a.status}
                                </span>
                              </td>
                              <td className="py-gutter-sm px-gutter-md font-mono text-label-sm text-slate-gray">
                                {a.lastCheck}
                              </td>
                              <td className="py-gutter-sm px-gutter-md text-slate-gray">
                                {a.lastActivity}
                              </td>
                              <td className="py-gutter-sm px-gutter-md text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    showToast(
                                      `Viewing non-secret integration summary for ${a.agency}.`,
                                      'info',
                                    )
                                  }
                                  className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-sm text-deep-navy hover:bg-cloud-white"
                                >
                                  View Details
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                {/* 11. INTEGRATION LOGS */}
                <section
                  id="sec-integration-logs"
                  ref={logsSectionRef}
                  aria-label="Integration Logs"
                  className="bg-pure-white border border-border rounded-lg shadow-sm overflow-hidden flex flex-col"
                >
                  <div className="p-gutter-lg border-b border-border flex flex-col gap-gutter-md">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
                      <div className="flex flex-col gap-gutter-xs">
                        <h2 className="font-headline text-title-lg text-midnight">
                          Integration Logs
                        </h2>
                        <p className="font-body text-body-sm text-slate-gray">
                          Diagnostic event stream for connection checks, sync runs, and webhook
                          deliveries.
                        </p>
                      </div>
                      <span className="font-mono text-label-sm text-slate-gray">
                        Showing {filteredLogs.length} events
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
                      <select
                        value={logTypeFilter}
                        onChange={(e) => setLogTypeFilter(e.target.value)}
                        aria-label="Filter by event type"
                        className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                      >
                        <option value="ALL">All Event Types</option>
                        <option value="Connection">Connection</option>
                        <option value="Sync">Sync</option>
                        <option value="Webhook">Webhook</option>
                        <option value="Test">Test</option>
                      </select>

                      <select
                        value={logStatusFilter}
                        onChange={(e) => setLogStatusFilter(e.target.value)}
                        aria-label="Filter by status"
                        className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                      >
                        <option value="ALL">All Statuses</option>
                        <option value="Success">Success</option>
                        <option value="Failed">Failed</option>
                        <option value="Pending">Pending</option>
                      </select>

                      <select
                        value={logDateFilter}
                        onChange={(e) => setLogDateFilter(e.target.value)}
                        aria-label="Filter by date range"
                        className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                      >
                        <option value="ALL">Last 7 Days</option>
                        <option value="Today">Today</option>
                      </select>

                      <button
                        type="button"
                        onClick={resetFilters}
                        className="h-9 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white transition-colors"
                      >
                        Clear Filters
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-cloud-white border-b border-border">
                        <tr>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Event ID
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Integration
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Provider
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Event Type
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Status
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy"
                          >
                            Timestamp
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy text-right"
                          >
                            Duration
                          </th>
                          <th
                            scope="col"
                            className="py-gutter-sm px-gutter-md font-body text-label-md text-deep-navy text-right"
                          >
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border font-body text-body-sm text-midnight">
                        {filteredLogs.length === 0 ? (
                          <tr>
                            <td
                              colSpan={8}
                              className="py-gutter-lg text-center text-slate-gray"
                            >
                              No integration events match the active filters.
                            </td>
                          </tr>
                        ) : (
                          filteredLogs.map((l) => (
                            <tr
                              key={l.id}
                              className="hover:bg-cloud-white/60 transition-colors"
                            >
                              <td className="py-gutter-sm px-gutter-md font-mono text-label-sm text-royal-blue">
                                {l.id}
                              </td>
                              <td className="py-gutter-sm px-gutter-md text-midnight">
                                {l.integration}
                              </td>
                              <td className="py-gutter-sm px-gutter-md text-deep-navy">
                                {l.provider}
                              </td>
                              <td className="py-gutter-sm px-gutter-md">{l.type}</td>
                              <td className="py-gutter-sm px-gutter-md">
                                <span
                                  className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm ${statusBadgeClass(l.status)}`}
                                >
                                  {l.status}
                                </span>
                              </td>
                              <td className="py-gutter-sm px-gutter-md font-mono text-label-sm text-slate-gray">
                                {l.ts}
                              </td>
                              <td className="py-gutter-sm px-gutter-md text-right font-mono tabular-nums">
                                {l.dur}
                              </td>
                              <td className="py-gutter-sm px-gutter-md text-right">
                                <button
                                  type="button"
                                  onClick={() => setDrawer({ kind: 'log', log: l })}
                                  className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-sm text-deep-navy hover:bg-cloud-white"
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
                </section>
                </motion.div>
              )}
            </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* RIGHT DRAWER: ADD / CONFIGURE / DETAILS / LOG DIAGNOSTICS */}
      <AnimatedDrawer
        open={Boolean(drawer)}
        onClose={() => setDrawer(null)}
        widthClass="max-w-lg"
        panelClassName="bg-pure-white h-full overflow-hidden shadow-xl border-border flex flex-col justify-between"
        ariaLabel="Integration Drawer"
      >
        {drawer && (
          <>
            <div className="p-gutter-lg border-b border-border flex items-center justify-between gap-gutter-sm">
              <div className="flex flex-col">
                <span className="font-mono text-label-sm text-slate-gray">
                  {drawer.kind === 'add'
                    ? 'NEW INTEGRATION'
                    : drawer.kind === 'configure'
                      ? 'CONFIGURATION'
                      : drawer.kind === 'details'
                        ? `${drawer.item.id} · ${drawer.item.category.toUpperCase()}`
                        : 'EVENT DIAGNOSTICS'}
                </span>
                <h2 className="font-headline text-title-lg text-midnight">
                  {drawer.kind === 'add'
                    ? 'Add Integration'
                    : drawer.kind === 'configure'
                      ? `Configure ${drawer.item.name}`
                      : drawer.kind === 'details'
                        ? drawer.item.name
                        : drawer.log.id}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawer(null)}
                aria-label="Close drawer"
                className="w-9 h-9 rounded border border-border text-slate-gray hover:text-midnight hover:bg-cloud-white inline-flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md">
              {drawer.kind === 'add' && (
                <form
                  id="add-int-form"
                  onSubmit={saveNewIntegration}
                  className="flex flex-col gap-gutter-sm"
                >
                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="add-cat"
                      className="font-body text-label-sm text-deep-navy"
                    >
                      Integration Category
                    </label>
                    <select
                      id="add-cat"
                      value={addCat}
                      onChange={(e) => setAddCat(e.target.value as IntegrationCategory)}
                      className="h-10 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                    >
                      <option value="AI Providers">AI Providers</option>
                      <option value="Communication">Communication</option>
                      <option value="Lead Capture">Lead Capture</option>
                      <option value="CRM & Business Tools">CRM &amp; Business Tools</option>
                      <option value="Infrastructure">Infrastructure</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="add-prov"
                      className="font-body text-label-sm text-deep-navy"
                    >
                      Integration Provider
                    </label>
                    <input
                      id="add-prov"
                      type="text"
                      value={addProv}
                      onChange={(e) => setAddProv(e.target.value)}
                      placeholder="e.g. Google Gemini, HubSpot"
                      required
                      className="h-10 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="add-name"
                      className="font-body text-label-sm text-deep-navy"
                    >
                      Integration Name
                    </label>
                    <input
                      id="add-name"
                      type="text"
                      value={addName}
                      onChange={(e) => setAddName(e.target.value)}
                      placeholder="Display name"
                      required
                      className="h-10 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="add-scope"
                      className="font-body text-label-sm text-deep-navy"
                    >
                      Scope
                    </label>
                    <select
                      id="add-scope"
                      value={addScope}
                      onChange={(e) => setAddScope(e.target.value as 'Platform' | 'Agency')}
                      className="h-10 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                    >
                      <option value="Platform">Platform Scope</option>
                      <option value="Agency">Agency Scope</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="add-secret"
                      className="font-body text-label-sm text-deep-navy"
                    >
                      API Credential (Write-only, stored in Vault)
                    </label>
                    <input
                      id="add-secret"
                      type="password"
                      value={addSecret}
                      onChange={(e) => setAddSecret(e.target.value)}
                      placeholder="••••••••••••"
                      required
                      className="h-10 px-gutter-sm rounded border border-border bg-cloud-white font-mono text-body-sm text-midnight focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="add-desc"
                      className="font-body text-label-sm text-deep-navy"
                    >
                      Description (Optional)
                    </label>
                    <textarea
                      id="add-desc"
                      rows={2}
                      value={addDesc}
                      onChange={(e) => setAddDesc(e.target.value)}
                      placeholder="Operational purpose..."
                      className="p-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                    />
                  </div>
                </form>
              )}

              {drawer.kind === 'details' && (
                <>
                  <div className="p-gutter-md rounded-lg border border-border bg-cloud-white flex items-start gap-gutter-sm">
                    <span
                      className="material-symbols-outlined text-title-md text-deep-navy shrink-0"
                      aria-hidden="true"
                    >
                      shield_lock
                    </span>
                    <p className="font-body text-body-sm text-slate-gray">
                      Credentials are managed in secrets vault. API keys, tokens, and passwords are
                      never returned to the browser.
                    </p>
                  </div>

                  <div className="flex flex-col divide-y divide-border border border-border rounded-lg font-body text-body-sm">
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Provider</span>
                      <span className="text-midnight">{drawer.item.provider}</span>
                    </div>
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Scope</span>
                      <span className="text-midnight">{drawer.item.scope}</span>
                    </div>
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Connection Status</span>
                      <span className="font-mono text-midnight">{drawer.item.status}</span>
                    </div>
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Last Health Check</span>
                      <span className="font-mono text-midnight">{drawer.item.lastCheck}</span>
                    </div>
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Last Sync</span>
                      <span className="font-mono text-midnight">{drawer.item.lastSync}</span>
                    </div>
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Credential Status</span>
                      <span className="font-mono text-on-success-tint">Vault Encrypted</span>
                    </div>
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Config Version</span>
                      <span className="font-mono text-slate-gray">{drawer.item.configVersion}</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-headline text-title-md text-midnight">
                      Non-Sensitive Configuration
                    </h3>
                    <div className="flex flex-col divide-y divide-border border border-border rounded-lg font-body text-body-sm">
                      {Object.entries(drawer.item.meta).map(([k, v]) => (
                        <div key={k} className="p-gutter-sm flex justify-between">
                          <span className="text-slate-gray">{k}</span>
                          <span className="font-mono text-midnight">{v}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {drawer.kind === 'configure' && (
                <form className="flex flex-col gap-gutter-sm">
                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="cfg-prov"
                      className="font-body text-label-sm text-deep-navy"
                    >
                      Provider
                    </label>
                    <input
                      id="cfg-prov"
                      type="text"
                      value={drawer.item.provider}
                      readOnly
                      className="h-10 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-slate-gray"
                    />
                  </div>
                  {Object.entries(cfgMeta).map(([k, v]) => (
                    <div key={k} className="flex flex-col gap-gutter-xs">
                      <label
                        htmlFor={`cfg-${k}`}
                        className="font-body text-label-sm text-deep-navy"
                      >
                        {k}
                      </label>
                      <input
                        id={`cfg-${k}`}
                        type="text"
                        value={v}
                        onChange={(e) =>
                          setCfgMeta((prev) => ({ ...prev, [k]: e.target.value }))
                        }
                        className="h-10 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-midnight focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                      />
                    </div>
                  ))}
                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="cfg-rot"
                      className="font-body text-label-sm text-deep-navy"
                    >
                      Rotate Secret Credential (Optional)
                    </label>
                    <input
                      id="cfg-rot"
                      type="password"
                      value={cfgRotateSecret}
                      onChange={(e) => setCfgRotateSecret(e.target.value)}
                      placeholder="Enter new key to rotate (leave blank to keep)"
                      className="h-10 px-gutter-sm rounded border border-border bg-cloud-white font-mono text-body-sm text-midnight focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                    />
                  </div>
                </form>
              )}

              {drawer.kind === 'log' && (
                <>
                  <div className="flex flex-col divide-y divide-border border border-border rounded-lg font-body text-body-sm">
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Integration</span>
                      <span className="text-midnight">{drawer.log.integration}</span>
                    </div>
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Provider</span>
                      <span className="text-midnight">{drawer.log.provider}</span>
                    </div>
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Event Type</span>
                      <span className="text-midnight">{drawer.log.type}</span>
                    </div>
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Status</span>
                      <span className="font-mono text-midnight">{drawer.log.status}</span>
                    </div>
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Duration</span>
                      <span className="font-mono text-midnight">{drawer.log.dur}</span>
                    </div>
                    <div className="p-gutter-sm flex justify-between">
                      <span className="text-slate-gray">Timestamp</span>
                      <span className="font-mono text-slate-gray">{drawer.log.ts}</span>
                    </div>
                  </div>
                  <div className="p-gutter-md rounded-lg border border-border bg-cloud-white flex flex-col gap-gutter-xs">
                    <span className="font-body text-label-md text-deep-navy">
                      Safe Diagnostic Summary
                    </span>
                    <p className="font-body text-body-sm text-slate-gray">{drawer.log.detail}</p>
                  </div>
                </>
              )}
            </div>

            <div className="p-gutter-lg border-t border-border bg-cloud-white flex items-center justify-end gap-gutter-sm">
              {drawer.kind === 'add' && (
                <>
                  <button
                    type="button"
                    onClick={() => setDrawer(null)}
                    className="h-10 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => showToast('Safe connection probe sent.', 'info')}
                    className="h-10 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white"
                  >
                    Test Connection
                  </button>
                  <button
                    type="submit"
                    form="add-int-form"
                    className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                  >
                    Save Configuration
                  </button>
                </>
              )}

              {drawer.kind === 'details' && (
                <>
                  <button
                    type="button"
                    onClick={() => runConnectionTest(drawer.item)}
                    className="h-10 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white"
                  >
                    Test Connection
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawer(null)}
                    className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                  >
                    Close
                  </button>
                </>
              )}

              {drawer.kind === 'configure' && (
                <>
                  <button
                    type="button"
                    onClick={() => setDrawer(null)}
                    className="h-10 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => runConnectionTest(drawer.item)}
                    className="h-10 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white"
                  >
                    Test Connection
                  </button>
                  <button
                    type="button"
                    onClick={() => saveConfiguration(drawer.item)}
                    className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                  >
                    Save Changes
                  </button>
                </>
              )}

              {drawer.kind === 'log' && (
                <button
                  type="button"
                  onClick={() => setDrawer(null)}
                  className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                >
                  Close
                </button>
              )}
            </div>
          </>
        )}
      </AnimatedDrawer>
    </PlatformAdminShell>
  );
};
