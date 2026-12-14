import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import type { AppRoute } from '../../types';
import { BrandLogo } from '../BrandLogo';
import { AnimatedDropdown } from '../motion/AnimatedDropdown';
import { drawerBackdropVariants, fadeInUpVariants } from '../../animations/variants';

interface PlatformAdminShellProps {
  breadcrumb: string;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  children: React.ReactNode;
}

export const PlatformAdminShell: React.FC<PlatformAdminShellProps> = ({
  breadcrumb,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search agencies, admins, or users...',
  children,
}) => {
  const {
    route,
    navigate,
    user,
    globalSearch,
    setGlobalSearch,
    healthServices,
    platformAlerts,
    setPlatformAlerts,
    apiFetch,
    logout,
    showToast,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [accessMode, setAccessMode] = useState<'PLATFORM_ADMIN' | 'AGENCY_USER'>('PLATFORM_ADMIN');
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const prefersReduced = useReducedMotion();
  const operationalCount = healthServices.filter((s) => s.status === 'OPERATIONAL').length;
  const totalServices = healthServices.length || 5;
  const unackedCount = platformAlerts.filter((a) => !a.acknowledged).length;

  const navBtn = (target: AppRoute, label: string, icon: string, active: boolean) => (
    <button
      key={label}
      type="button"
      onClick={() => {
        navigate(target);
        setMobileOpen(false);
      }}
      title={collapsed ? label : undefined}
      className={`relative flex items-center gap-gutter-sm h-10 px-gutter-sm rounded text-left transition-colors ${
        active
          ? 'text-on-deep-navy'
          : 'text-navy-muted hover:bg-navy-surface/70 hover:text-on-deep-navy'
      }`}
    >
      {active && (
        <motion.span
          layoutId={prefersReduced ? undefined : 'platform-nav-pill'}
          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          className="absolute inset-0 rounded bg-navy-surface border-l-2 border-electric-cyan"
          aria-hidden="true"
        />
      )}
      <span
        className={`relative z-10 material-symbols-outlined text-title-md shrink-0 ${
          active ? 'text-cyan-glow' : ''
        }`}
        aria-hidden="true"
      >
        {icon}
      </span>
      {!collapsed && (
        <span className="relative z-10 font-body text-label-md truncate">{label}</span>
      )}
    </button>
  );

  const handleAcknowledge = async (id: string) => {
    try {
      await apiFetch(`/api/platform/alerts/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ acknowledged: true }),
      });
      setPlatformAlerts((prev) =>
        prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)),
      );
      showToast('Alert acknowledged.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <div className="min-h-screen bg-cloud-white text-midnight font-body flex">
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            variants={prefersReduced ? undefined : drawerBackdropVariants}
            initial={prefersReduced ? { opacity: 1 } : 'hidden'}
            animate={prefersReduced ? { opacity: 1 } : 'visible'}
            exit={prefersReduced ? { opacity: 0 } : 'exit'}
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 z-40 bg-midnight/60 backdrop-blur-[2px] lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* PLATFORM ADMIN SIDEBAR */}
      <aside
        aria-label="Platform Admin Sidebar"
        className={`sidebar-transition fixed inset-y-0 left-0 z-50 lg:static lg:shrink-0 bg-deep-navy text-on-deep-navy border-r border-navy-border flex flex-col justify-between ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${collapsed ? 'w-[76px]' : 'w-[260px]'}`}
      >
        <div className="flex flex-col">
          <div className="h-16 px-gutter-md border-b border-navy-border flex items-center justify-between gap-gutter-sm">
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="inline-flex items-center min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan rounded"
            >
              <BrandLogo variant="dark" subtitle="PLATFORM ADMIN" compact={collapsed} />
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded text-navy-muted hover:text-on-deep-navy hover:bg-navy-surface"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <nav aria-label="Platform Navigation" className="p-gutter-md flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              {!collapsed && (
                <span className="px-gutter-sm font-mono text-label-sm text-navy-muted">
                  PLATFORM
                </span>
              )}
              {navBtn('platform-dashboard', 'Overview', 'dashboard', route === 'platform-dashboard')}
              {navBtn(
                'platform-agencies',
                'Agency Management',
                'apartment',
                route === 'platform-agencies',
              )}
              {navBtn(
                'platform-users',
                'User Management',
                'manage_accounts',
                route === 'platform-users',
              )}
              {navBtn(
                'platform-analytics',
                'Platform Analytics',
                'analytics',
                route === 'platform-analytics',
              )}
              {navBtn(
                'platform-ai-monitoring',
                'AI Usage Monitoring',
                'smart_toy',
                route === 'platform-ai-monitoring',
              )}
            </div>

            <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-navy-border">
              {!collapsed && (
                <span className="px-gutter-sm font-mono text-label-sm text-navy-muted">
                  OPERATIONS
                </span>
              )}
              {navBtn(
                'platform-system-health',
                'System Health Monitoring',
                'monitor_heart',
                route === 'platform-system-health',
              )}
              {navBtn(
                'platform-integrations',
                'Integration Management',
                'hub',
                route === 'platform-integrations',
              )}
              {navBtn(
                'platform-activity-logs',
                'System Activity Logs',
                'receipt_long',
                route === 'platform-activity-logs',
              )}
              {navBtn(
                'platform-support',
                'Support Management',
                'support_agent',
                route === 'platform-support',
              )}
              {navBtn(
                'platform-notifications',
                'Notification Management',
                'campaign',
                route === 'platform-notifications',
              )}
            </div>

            <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-navy-border">
              {!collapsed && (
                <span className="px-gutter-sm font-mono text-label-sm text-navy-muted">
                  SWITCH CONTEXT
                </span>
              )}
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className="flex items-center gap-gutter-sm h-10 px-gutter-sm rounded text-navy-muted hover:bg-navy-surface hover:text-cyan-glow text-left transition-colors"
              >
                <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                  storefront
                </span>
                {!collapsed && (
                  <span className="font-body text-label-md truncate">Agency CRM Workspace</span>
                )}
              </button>
            </div>
          </nav>
        </div>

        <div className="p-gutter-md border-t border-navy-border flex flex-col gap-gutter-sm">
          <button
            type="button"
            onClick={() => {
              navigate('platform-profile');
              setMobileOpen(false);
            }}
            title={collapsed ? 'My Profile' : undefined}
            aria-current={route === 'platform-profile' ? 'page' : undefined}
            className={`flex items-center gap-gutter-sm p-gutter-xs rounded text-left transition-colors ${
              route === 'platform-profile'
                ? 'bg-navy-surface border-l-2 border-electric-cyan'
                : 'hover:bg-navy-surface'
            }`}
          >
            <div className="w-9 h-9 rounded-full bg-royal-blue text-on-royal-blue flex items-center justify-center font-headline text-label-md shrink-0">
              {user?.initials || 'SA'}
            </div>
            {!collapsed && (
              <div className="flex flex-col min-w-0">
                <span className="font-body text-label-md text-on-deep-navy truncate">
                  {user?.name || 'Saeed Al Nuaimi'}
                </span>
                <span className="font-body text-body-sm text-navy-muted">Platform Admin</span>
              </div>
            )}
          </button>
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-gutter-sm h-9 px-gutter-sm rounded text-navy-muted hover:bg-navy-surface hover:text-on-deep-navy transition-colors"
          >
            <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
              logout
            </span>
            {!collapsed && <span className="font-body text-label-md">Logout</span>}
          </button>
        </div>
      </aside>

      {/* MAIN COLUMN */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-pure-white border-b border-border px-gutter-md lg:px-gutter-lg flex items-center justify-between gap-gutter-md sticky top-0 z-30">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded border border-border text-deep-navy hover:bg-cloud-white"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                menu
              </span>
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-label="Collapse sidebar"
              className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded border border-border text-slate-gray hover:text-deep-navy hover:bg-cloud-white"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                dock_to_left
              </span>
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-xs">
              <span className="font-body text-body-sm text-slate-gray">Platform</span>
              <span className="text-slate-gray">/</span>
              <span className="font-body text-label-md text-midnight">{breadcrumb}</span>
            </nav>
          </div>

          <div className="hidden md:flex flex-1 max-w-md">
            <div className="relative w-full">
              <span
                className="material-symbols-outlined text-title-md text-slate-gray absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={searchValue !== undefined ? searchValue : globalSearch}
                onChange={(e) =>
                  onSearchChange ? onSearchChange(e.target.value) : setGlobalSearch(e.target.value)
                }
                placeholder={searchPlaceholder}
                aria-label="Global search"
                className="h-10 w-full pl-10 pr-gutter-md rounded-md bg-cloud-white border border-border font-body text-body-sm text-midnight placeholder:text-slate-gray focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm relative">
            <button
              type="button"
              onClick={() => navigate('platform-system-health')}
              className={`hidden sm:inline-flex items-center gap-gutter-xs h-9 px-gutter-sm rounded-full font-body text-label-sm ${
                operationalCount === totalServices
                  ? 'bg-success-tint text-on-success-tint'
                  : 'bg-warning-tint text-on-warning-tint'
              }`}
            >
              <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                monitor_heart
              </span>
              <span>
                {operationalCount}/{totalServices} Services Operational
              </span>
            </button>

            <select
              aria-label="Access level preview"
              value={accessMode}
              onChange={(e) =>
                setAccessMode(e.target.value as 'PLATFORM_ADMIN' | 'AGENCY_USER')
              }
              className="hidden sm:block h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-deep-navy"
            >
              <option value="PLATFORM_ADMIN">Auth: Platform Admin</option>
              <option value="AGENCY_USER">Auth: Agency User (Blocked)</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setAlertsOpen((v) => !v);
                setProfileMenuOpen(false);
              }}
              aria-label="Platform alerts"
              className="relative inline-flex items-center justify-center w-10 h-10 rounded border border-border text-deep-navy hover:bg-cloud-white"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                notifications
              </span>
              {unackedCount > 0 && (
                <span
                  className="w-2 h-2 rounded-full bg-electric-cyan absolute top-2 right-2"
                  aria-hidden="true"
                />
              )}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((v) => !v);
                  setAlertsOpen(false);
                }}
                aria-expanded={profileMenuOpen}
                aria-haspopup="true"
                aria-label="Account profile menu"
                className="inline-flex items-center gap-gutter-xs h-9 pl-1 pr-2 rounded-full border border-border bg-cloud-white hover:bg-pure-white"
              >
                <span className="w-7 h-7 rounded-full bg-deep-navy text-on-deep-navy flex items-center justify-center font-headline text-label-sm">
                  {user?.initials || 'SA'}
                </span>
                <span className="material-symbols-outlined text-title-md text-slate-gray" aria-hidden="true">
                  expand_more
                </span>
              </button>

              <AnimatedDropdown
                open={profileMenuOpen}
                className="absolute right-0 mt-2 w-52 bg-pure-white border border-border rounded-lg shadow-lg p-gutter-xs z-40 flex flex-col font-body text-body-sm"
              >
                <div className="px-gutter-sm py-1.5 border-b border-border">
                  <div className="font-label text-midnight truncate">
                    {user?.name || 'Saeed Al Nuaimi'}
                  </div>
                  <div className="font-mono text-label-sm text-slate-gray">Platform Admin</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    navigate('platform-profile');
                  }}
                  className="text-left px-gutter-sm py-2 rounded hover:bg-cloud-white text-midnight"
                >
                  My Profile &amp; Security
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    logout();
                  }}
                  className="text-left px-gutter-sm py-2 rounded hover:bg-cloud-white text-error"
                >
                  Sign Out
                </button>
              </AnimatedDropdown>
            </div>

            <AnimatedDropdown
              open={alertsOpen}
              className="absolute right-0 top-12 w-80 sm:w-96 bg-pure-white border border-border rounded-lg shadow-xl z-40 overflow-hidden"
            >
              <div className="px-gutter-md py-gutter-sm bg-cloud-white border-b border-border flex items-center justify-between">
                <span className="font-body text-label-md text-midnight">Platform Alerts</span>
                <span className="font-mono text-label-sm text-royal-blue">
                  {unackedCount} UNREAD
                </span>
              </div>
              <div className="divide-y divide-border max-h-80 overflow-y-auto">
                {platformAlerts.map((al) => (
                  <div key={al.id} className="p-gutter-sm flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-body text-label-md text-midnight">{al.title}</span>
                      <span className="font-mono text-label-sm text-slate-gray">
                        {al.timestamp}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-body text-body-sm text-slate-gray">{al.source}</span>
                      {!al.acknowledged && (
                        <button
                          type="button"
                          onClick={() => handleAcknowledge(al.id)}
                          className="font-body text-label-sm text-royal-blue hover:underline"
                        >
                          Acknowledge
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </AnimatedDropdown>
          </div>
        </header>

        <main className="flex-1 p-gutter-md lg:p-gutter-lg">
          <AnimatePresence mode="wait" initial={false}>
            {accessMode === 'AGENCY_USER' ? (
              <motion.div
                key="forbidden"
                variants={prefersReduced ? undefined : fadeInUpVariants}
                initial={prefersReduced ? { opacity: 1 } : 'hidden'}
                animate={prefersReduced ? { opacity: 1 } : 'visible'}
                exit={{ opacity: 0 }}
                className="max-w-xl mx-auto mt-gutter-xl p-gutter-xl bg-pure-white border border-error rounded-lg shadow-sm text-center flex flex-col items-center gap-gutter-md"
              >
                <div className="w-12 h-12 rounded-full bg-error/10 text-error flex items-center justify-center">
                  <span className="material-symbols-outlined text-headline-md">gpp_bad</span>
                </div>
                <span className="font-mono text-label-sm text-error">HTTP 403 · FORBIDDEN</span>
                <h2 className="font-headline text-headline-md text-midnight">
                  Platform Admin Clearance Required
                </h2>
                <p className="font-body text-body-md text-slate-gray">
                  Agency-scoped accounts cannot access multi-tenant provisioning, global user audits, or platform infrastructure monitors.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => setAccessMode('PLATFORM_ADMIN')}
                    className="h-10 px-gutter-md rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                  >
                    Restore Platform Admin Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('dashboard')}
                    className="h-10 px-gutter-md rounded border border-border text-midnight font-body text-label-md hover:bg-cloud-white"
                  >
                    Return to Agency Workspace
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="allowed"
                initial={prefersReduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                {children}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};
