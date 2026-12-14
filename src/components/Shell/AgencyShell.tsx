import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import type { AppRoute, UserRole } from '../../types';
import { BrandLogo } from '../BrandLogo';
import { AnimatedDropdown } from '../motion/AnimatedDropdown';
import { drawerBackdropVariants } from '../../animations/variants';

interface AgencyShellProps {
  breadcrumb: string;
  searchPlaceholder?: string;
  children: React.ReactNode;
}

const ROLE_LABELS: Record<UserRole, string> = {
  AGENCY_ADMIN: 'Agency Admin',
  SALES_MANAGER: 'Sales Manager',
  REAL_ESTATE_AGENT: 'Real Estate Agent',
  PLATFORM_ADMIN: 'Platform Admin',
};

export const AgencyShell: React.FC<AgencyShellProps> = ({
  breadcrumb,
  searchPlaceholder = 'Search leads, Dubai areas, or advisors...',
  children,
}) => {
  const {
    route,
    navigate,
    user,
    activeRole,
    setActiveRole,
    globalSearch,
    setGlobalSearch,
    logout,
    showToast,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const prefersReduced = useReducedMotion();
  const isManagerOrAdmin = activeRole === 'AGENCY_ADMIN' || activeRole === 'SALES_MANAGER';
  const isAdmin = activeRole === 'AGENCY_ADMIN' || activeRole === 'PLATFORM_ADMIN';

  const navButton = (
    target: AppRoute,
    label: string,
    icon: string,
    isActive: boolean,
  ) => (
    <button
      key={target}
      type="button"
      onClick={() => {
        navigate(target);
        setMobileOpen(false);
      }}
      title={collapsed ? label : undefined}
      className={`relative flex items-center gap-gutter-sm h-10 px-gutter-sm rounded text-left transition-colors ${
        isActive
          ? 'text-on-deep-navy'
          : 'text-navy-muted hover:bg-navy-surface/70 hover:text-on-deep-navy'
      }`}
    >
      {isActive && (
        <motion.span
          layoutId={prefersReduced ? undefined : 'agency-nav-pill'}
          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
          className="absolute inset-0 rounded bg-navy-surface border-l-2 border-electric-cyan"
          aria-hidden="true"
        />
      )}
      <span
        className={`relative z-10 material-symbols-outlined text-title-md shrink-0 ${
          isActive ? 'text-cyan-glow' : ''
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

      {/* LEFT SIDEBAR */}
      <aside
        aria-label="Primary Sidebar"
        className={`sidebar-transition fixed inset-y-0 left-0 z-50 lg:static lg:shrink-0 bg-deep-navy text-on-deep-navy border-r border-navy-border flex flex-col justify-between ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${collapsed ? 'w-[72px]' : 'w-[250px]'}`}
      >
        <div className="flex flex-col">
          <div className="h-16 px-gutter-md border-b border-navy-border flex items-center justify-between gap-gutter-sm">
            <button
              type="button"
              onClick={() => navigate('landing')}
              className="inline-flex items-center min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan rounded"
            >
              <BrandLogo variant="dark" compact={collapsed} />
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

          <nav aria-label="Workspace Navigation" className="p-gutter-md flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              {!collapsed && (
                <span className="px-gutter-sm font-mono text-label-sm text-navy-muted">
                  WORKSPACE
                </span>
              )}
              {navButton('dashboard', 'Overview', 'dashboard', route === 'dashboard')}
              {navButton(
                'leads',
                'Leads',
                'group',
                route === 'leads' || route === 'lead-details',
              )}
              {navButton('chatbot', 'AI Chatbot', 'smart_toy', route === 'chatbot')}
              {navButton('assignments', 'Assignments', 'assignment_ind', route === 'assignments')}
              {navButton('followups', 'Follow-ups', 'event_upcoming', route === 'followups')}
            </div>

            {isManagerOrAdmin && (
              <div className="flex flex-col gap-gutter-xs">
                {!collapsed && (
                  <span className="px-gutter-sm font-mono text-label-sm text-navy-muted">
                    MANAGEMENT
                  </span>
                )}
                {navButton('agents', 'Agents', 'badge', route === 'agents')}
                {navButton('reports', 'Reports & Analytics', 'bar_chart', route === 'reports')}
              </div>
            )}

            {isAdmin && (
              <div className="flex flex-col gap-gutter-xs">
                {!collapsed && (
                  <span className="px-gutter-sm font-mono text-label-sm text-navy-muted">
                    CONFIGURATION
                  </span>
                )}
                {navButton('settings', 'Settings', 'settings', route === 'settings')}
              </div>
            )}

            <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-navy-border">
              {!collapsed && (
                <span className="px-gutter-sm font-mono text-label-sm text-navy-muted">
                  GLOBAL CONSOLE
                </span>
              )}
              <button
                type="button"
                onClick={() => navigate('platform-dashboard')}
                title={collapsed ? 'Platform Admin' : undefined}
                className="flex items-center gap-gutter-sm h-10 px-gutter-sm rounded text-navy-muted hover:bg-navy-surface hover:text-cyan-glow text-left transition-colors"
              >
                <span className="material-symbols-outlined text-title-md shrink-0" aria-hidden="true">
                  admin_panel_settings
                </span>
                {!collapsed && (
                  <span className="font-body text-label-md truncate">Platform Admin</span>
                )}
              </button>
            </div>
          </nav>
        </div>

        <div className="p-gutter-md border-t border-navy-border flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-9 h-9 rounded-full bg-royal-blue text-on-royal-blue flex items-center justify-center font-headline text-label-md shrink-0">
              {user?.initials || 'LA'}
            </div>
            {!collapsed && (
              <div className="flex flex-col min-w-0">
                <span className="font-body text-label-md text-on-deep-navy truncate">
                  {user?.name || 'Layla Al Mansoori'}
                </span>
                <span className="font-body text-body-sm text-navy-muted truncate">
                  {ROLE_LABELS[activeRole]}
                </span>
              </div>
            )}
          </div>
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
            <nav aria-label="Breadcrumb" className="flex items-center gap-gutter-xs text-body-sm">
              <span className="font-body text-body-sm text-slate-gray">Workspace</span>
              <span className="text-slate-gray">/</span>
              <span className="font-body text-label-md text-midnight truncate">{breadcrumb}</span>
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
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label="Global search"
                className="h-10 w-full pl-10 pr-gutter-md rounded-md bg-cloud-white border border-border font-body text-body-sm text-midnight placeholder:text-slate-gray focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm relative">
            <select
              aria-label="Preview role view"
              value={activeRole === 'PLATFORM_ADMIN' ? 'AGENCY_ADMIN' : activeRole}
              onChange={(e) => {
                const next = e.target.value as UserRole;
                setActiveRole(next);
                showToast(`Switched preview view to ${ROLE_LABELS[next]}`, 'info');
              }}
              className="hidden sm:block h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-deep-navy focus:border-royal-blue focus:ring-royal-blue"
            >
              <option value="AGENCY_ADMIN">Role: Agency Admin</option>
              <option value="SALES_MANAGER">Role: Sales Manager</option>
              <option value="REAL_ESTATE_AGENT">Role: Real Estate Agent</option>
            </select>

            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setProfileOpen(false);
              }}
              aria-label="Notifications"
              className="relative inline-flex items-center justify-center w-10 h-10 rounded border border-border text-deep-navy hover:bg-cloud-white"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                notifications
              </span>
              <span
                className="w-2 h-2 rounded-full bg-electric-cyan absolute top-2 right-2"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() =>
                showToast('RERA compliance guides and keyboard shortcuts are in Settings.', 'info')
              }
              aria-label="Help"
              className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded border border-border text-deep-navy hover:bg-cloud-white"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                help
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setProfileOpen((v) => !v);
                setNotifOpen(false);
              }}
              aria-label="User profile menu"
              className="inline-flex items-center gap-gutter-xs h-10 px-gutter-sm rounded border border-border hover:bg-cloud-white"
            >
              <span className="w-7 h-7 rounded-full bg-deep-navy text-on-deep-navy flex items-center justify-center font-headline text-label-sm">
                {user?.initials || 'LA'}
              </span>
              <span className="material-symbols-outlined text-title-md text-slate-gray" aria-hidden="true">
                expand_more
              </span>
            </button>

            <AnimatedDropdown
              open={notifOpen}
              className="absolute right-0 top-12 w-80 bg-pure-white border border-border rounded-lg shadow-xl p-gutter-md z-40 flex flex-col gap-gutter-sm"
            >
              <div className="flex items-center justify-between pb-gutter-xs border-b border-border">
                <span className="font-body text-label-md text-midnight">Notifications</span>
                <span className="font-mono text-label-sm text-royal-blue">2 NEW</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  navigate('lead-details', 'LD-9401');
                }}
                className="p-gutter-sm rounded bg-cloud-white border border-border flex flex-col gap-gutter-xs text-left hover:border-royal-blue"
              >
                <span className="font-body text-label-md text-midnight">
                  New Hot Lead · Score 94
                </span>
                <span className="font-body text-body-sm text-slate-gray">
                  Nadia Mansour (Palm Jumeirah) viewing confirmed.
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  navigate('followups');
                }}
                className="p-gutter-sm rounded bg-warning-tint border border-border flex flex-col gap-gutter-xs text-left hover:border-royal-blue"
              >
                <span className="font-body text-label-md text-on-warning-tint">
                  Overdue Follow-up Alert
                </span>
                <span className="font-body text-body-sm text-on-warning-tint">
                  Hassan Al Suwaidi meeting requires outcome log.
                </span>
              </button>
            </AnimatedDropdown>

            <AnimatedDropdown
              open={profileOpen}
              className="absolute right-0 top-12 w-60 bg-pure-white border border-border rounded-lg shadow-xl p-gutter-sm z-40 flex flex-col gap-1"
            >
              <div className="px-gutter-sm py-gutter-xs border-b border-border">
                <div className="font-body text-label-md text-midnight">
                  {user?.name || 'Tariq Al Mansoori'}
                </div>
                <div className="font-body text-body-sm text-slate-gray">
                  {user?.agencyName || 'OMRAYA Prime Properties'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  navigate('settings');
                }}
                className="flex items-center gap-2 px-gutter-sm py-2 rounded text-left font-body text-body-sm text-midnight hover:bg-cloud-white"
              >
                <span className="material-symbols-outlined text-title-md text-slate-gray">
                  settings
                </span>
                Agency Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  navigate('platform-dashboard');
                }}
                className="flex items-center gap-2 px-gutter-sm py-2 rounded text-left font-body text-body-sm text-midnight hover:bg-cloud-white"
              >
                <span className="material-symbols-outlined text-title-md text-slate-gray">
                  admin_panel_settings
                </span>
                Platform Admin Console
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  logout();
                }}
                className="flex items-center gap-2 px-gutter-sm py-2 rounded text-left font-body text-body-sm text-error hover:bg-cloud-white"
              >
                <span className="material-symbols-outlined text-title-md">logout</span>
                Sign Out
              </button>
            </AnimatedDropdown>
          </div>
        </header>

        <main className="flex-1 p-gutter-md lg:p-gutter-lg">{children}</main>
      </div>
    </div>
  );
};
