import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  AgencySettingsState,
  Agent,
  AppRoute,
  AssignmentRecord,
  AuditLogEntry,
  AuthUser,
  ChatbotConversation,
  FollowUp,
  HealthService,
  Lead,
  PlatformAgency,
  PlatformAlert,
  PlatformUser,
  UserRole,
} from '../types';
import {
  clearStoredSession,
  handleBrowserApi,
  loadStoredSession,
  saveStoredSession,
} from '../data/browserStore';

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'info' | 'success' | 'error';
}

interface AppContextValue {
  route: AppRoute;
  navigate: (next: AppRoute, leadId?: string) => void;
  selectedLeadId: string;
  setSelectedLeadId: (id: string) => void;
  user: AuthUser | null;
  token: string;
  activeRole: UserRole;
  setActiveRole: (role: UserRole) => void;
  globalSearch: string;
  setGlobalSearch: (val: string) => void;
  loadingWorkspace: boolean;
  leads: Lead[];
  setLeads: React.Dispatch<React.SetStateAction<Lead[]>>;
  followUps: FollowUp[];
  setFollowUps: React.Dispatch<React.SetStateAction<FollowUp[]>>;
  agents: Agent[];
  setAgents: React.Dispatch<React.SetStateAction<Agent[]>>;
  conversations: ChatbotConversation[];
  setConversations: React.Dispatch<React.SetStateAction<ChatbotConversation[]>>;
  assignments: AssignmentRecord[];
  setAssignments: React.Dispatch<React.SetStateAction<AssignmentRecord[]>>;
  settings: AgencySettingsState | null;
  setSettings: React.Dispatch<React.SetStateAction<AgencySettingsState | null>>;
  platformAgencies: PlatformAgency[];
  setPlatformAgencies: React.Dispatch<React.SetStateAction<PlatformAgency[]>>;
  platformUsers: PlatformUser[];
  setPlatformUsers: React.Dispatch<React.SetStateAction<PlatformUser[]>>;
  auditLogs: AuditLogEntry[];
  healthServices: HealthService[];
  setHealthServices: React.Dispatch<React.SetStateAction<HealthService[]>>;
  platformAlerts: PlatformAlert[];
  setPlatformAlerts: React.Dispatch<React.SetStateAction<PlatformAlert[]>>;
  toasts: ToastItem[];
  showToast: (message: string, tone?: 'info' | 'success' | 'error') => void;
  dismissToast: (id: string) => void;
  apiFetch: <T = unknown>(url: string, init?: RequestInit) => Promise<T>;
  loginWithCredentials: (email: string, password: string) => Promise<AuthUser>;
  enterDemoWorkspace: (role?: UserRole, targetRoute?: AppRoute) => Promise<void>;
  registerAgency: (payload: {
    agencyName: string;
    fullName: string;
    email: string;
    password: string;
    city: string;
    reraOrn: string;
  }) => Promise<AuthUser>;
  logout: () => void;
  refreshWorkspace: (overrideToken?: string, overrideRole?: UserRole) => Promise<void>;
  downloadCsv: (filename: string, headers: string[], rows: Array<Array<string | number>>) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const ROUTE_FROM_HASH: Record<string, AppRoute> = {
  '': 'landing',
  '/': 'landing',
  '/login': 'login',
  '/register': 'register',
  '/forgot-password': 'forgot-password',
  '/dashboard': 'dashboard',
  '/leads': 'leads',
  '/lead-details': 'lead-details',
  '/chatbot': 'chatbot',
  '/assignments': 'assignments',
  '/followups': 'followups',
  '/agents': 'agents',
  '/reports': 'reports',
  '/settings': 'settings',
  '/platform': 'platform-dashboard',
  '/platform/agencies': 'platform-agencies',
  '/platform/users': 'platform-users',
  '/platform/analytics': 'platform-analytics',
  '/platform/ai-monitoring': 'platform-ai-monitoring',
  '/platform/integrations': 'platform-integrations',
  '/platform/activity-logs': 'platform-activity-logs',
  '/platform/support': 'platform-support',
  '/platform/notifications': 'platform-notifications',
  '/platform/profile': 'platform-profile',
  '/platform/system-health': 'platform-system-health',
};

const HASH_FROM_ROUTE: Record<AppRoute, string> = {
  landing: '#/',
  login: '#/login',
  register: '#/register',
  'forgot-password': '#/forgot-password',
  dashboard: '#/dashboard',
  leads: '#/leads',
  'lead-details': '#/lead-details',
  chatbot: '#/chatbot',
  assignments: '#/assignments',
  followups: '#/followups',
  agents: '#/agents',
  reports: '#/reports',
  settings: '#/settings',
  'platform-dashboard': '#/platform',
  'platform-agencies': '#/platform/agencies',
  'platform-users': '#/platform/users',
  'platform-analytics': '#/platform/analytics',
  'platform-ai-monitoring': '#/platform/ai-monitoring',
  'platform-integrations': '#/platform/integrations',
  'platform-activity-logs': '#/platform/activity-logs',
  'platform-support': '#/platform/support',
  'platform-notifications': '#/platform/notifications',
  'platform-profile': '#/platform/profile',
  'platform-system-health': '#/platform/system-health',
};

function parseInitialRoute(): AppRoute {
  const hash = window.location.hash.replace(/^#/, '');
  return ROUTE_FROM_HASH[hash] || 'landing';
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>(parseInitialRoute);
  const [selectedLeadId, setSelectedLeadId] = useState<string>('LD-9401');
  const [initialSession] = useState(loadStoredSession);
  const [user, setUser] = useState<AuthUser | null>(initialSession?.user ?? null);
  const [token, setToken] = useState<string>(initialSession?.token ?? '');
  const [activeRole, setActiveRoleState] = useState<UserRole>(
    initialSession?.user.role ?? 'AGENCY_ADMIN',
  );
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [loadingWorkspace, setLoadingWorkspace] = useState<boolean>(false);

  const [leads, setLeads] = useState<Lead[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [conversations, setConversations] = useState<ChatbotConversation[]>([]);
  const [assignments, setAssignments] = useState<AssignmentRecord[]>([]);
  const [settings, setSettings] = useState<AgencySettingsState | null>(null);

  const [platformAgencies, setPlatformAgencies] = useState<PlatformAgency[]>([]);
  const [platformUsers, setPlatformUsers] = useState<PlatformUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [healthServices, setHealthServices] = useState<HealthService[]>([]);
  const [platformAlerts, setPlatformAlerts] = useState<PlatformAlert[]>([]);

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, tone: 'info' | 'success' | 'error' = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast],
  );

  const apiFetchWithToken = useCallback(
    async <T = unknown,>(url: string, init: RequestInit = {}, overrideToken?: string): Promise<T> => {
      const activeTok = overrideToken ?? token;
      if (activeTok.startsWith('local.')) {
        return handleBrowserApi<T>(url, init, activeTok);
      }
      const headers = new Headers(init.headers || {});
      if (!headers.has('Content-Type') && init.body) {
        headers.set('Content-Type', 'application/json');
      }
      if (activeTok) {
        headers.set('Authorization', `Bearer ${activeTok}`);
      }
      let res: Response;
      try {
        res = await fetch(url, { ...init, headers });
      } catch {
        return handleBrowserApi<T>(url, init, activeTok);
      }
      let data: unknown = null;
      let parseFailed = false;
      try {
        data = await res.json();
      } catch {
        parseFailed = true;
      }
      if (!res.ok) {
        if (
          res.status === 404 ||
          res.status === 502 ||
          res.status === 503 ||
          res.status === 504 ||
          (res.status === 500 && parseFailed)
        ) {
          return handleBrowserApi<T>(url, init, activeTok);
        }
        const errMsg =
          data && typeof data === 'object' && 'error' in data
            ? String((data as { error?: string }).error || '')
            : '';
        throw new Error(errMsg || `Request failed (${res.status})`);
      }
      if (parseFailed && res.headers.get('Content-Type')?.includes('text/html')) {
        return handleBrowserApi<T>(url, init, activeTok);
      }
      if (parseFailed || data === null || typeof data !== 'object') {
        throw new Error('Server returned an unexpected non-JSON response.');
      }
      return data as T;
    },
    [token],
  );

  const apiFetch = useCallback(
    <T = unknown,>(url: string, init?: RequestInit) => apiFetchWithToken<T>(url, init),
    [apiFetchWithToken],
  );

  const refreshWorkspace = useCallback(
    async (overrideToken?: string, overrideRole?: UserRole) => {
      const tok = overrideToken ?? token;
      const roleToUse = overrideRole ?? activeRole;
      if (!tok) return;
      setLoadingWorkspace(true);
      try {
        const [leadsRes, fuRes, agRes, convRes, asnRes, setRes] = await Promise.all([
          apiFetchWithToken<{ leads?: Lead[] }>('/api/leads', {}, tok),
          apiFetchWithToken<{ followUps?: FollowUp[] }>('/api/followups', {}, tok),
          apiFetchWithToken<{ agents?: Agent[] }>('/api/agents', {}, tok),
          apiFetchWithToken<{ conversations?: ChatbotConversation[] }>('/api/conversations', {}, tok),
          apiFetchWithToken<{ assignments?: AssignmentRecord[] }>('/api/assignments', {}, tok),
          apiFetchWithToken<{ settings?: AgencySettingsState }>('/api/settings', {}, tok),
        ]);
        if (Array.isArray(leadsRes?.leads)) setLeads(leadsRes.leads.filter(Boolean));
        if (Array.isArray(fuRes?.followUps)) setFollowUps(fuRes.followUps.filter(Boolean));
        if (Array.isArray(agRes?.agents)) setAgents(agRes.agents.filter(Boolean));
        if (Array.isArray(convRes?.conversations)) {
          setConversations(convRes.conversations.filter(Boolean));
        }
        if (Array.isArray(asnRes?.assignments)) setAssignments(asnRes.assignments.filter(Boolean));
        if (setRes?.settings) setSettings(setRes.settings);

        if (roleToUse === 'PLATFORM_ADMIN') {
          const plat = await apiFetchWithToken<{
            agencies?: PlatformAgency[];
            users?: PlatformUser[];
            auditLogs?: AuditLogEntry[];
            healthServices?: HealthService[];
            alerts?: PlatformAlert[];
          }>('/api/platform/overview', {}, tok);
          if (Array.isArray(plat?.agencies)) setPlatformAgencies(plat.agencies.filter(Boolean));
          if (Array.isArray(plat?.users)) setPlatformUsers(plat.users.filter(Boolean));
          if (Array.isArray(plat?.auditLogs)) setAuditLogs(plat.auditLogs.filter(Boolean));
          if (Array.isArray(plat?.healthServices)) {
            setHealthServices(plat.healthServices.filter(Boolean));
          }
          if (Array.isArray(plat?.alerts)) setPlatformAlerts(plat.alerts.filter(Boolean));
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingWorkspace(false);
      }
    },
    [token, activeRole, apiFetchWithToken],
  );

  const enterDemoWorkspace = useCallback(
    async (role: UserRole = 'AGENCY_ADMIN', targetRoute?: AppRoute) => {
      try {
        const data = await apiFetchWithToken<{ token: string; user: AuthUser }>('/api/auth/demo', {
          method: 'POST',
          body: JSON.stringify({ role }),
        });
        saveStoredSession({ token: data.token, user: data.user });
        setToken(data.token);
        setUser(data.user);
        setActiveRoleState(data.user.role);
        await refreshWorkspace(data.token, data.user.role);
        if (targetRoute) {
          setRoute(targetRoute);
          window.location.hash = HASH_FROM_ROUTE[targetRoute];
        }
      } catch (err) {
        showToast((err as Error).message || 'Failed to enter demo workspace.', 'error');
        throw err;
      }
    },
    [apiFetchWithToken, refreshWorkspace, showToast],
  );

  const setActiveRole = useCallback(
    (nextRole: UserRole) => {
      setActiveRoleState(nextRole);
      if (nextRole === 'PLATFORM_ADMIN' && (!user || user.role !== 'PLATFORM_ADMIN')) {
        void enterDemoWorkspace('PLATFORM_ADMIN').catch(() => undefined);
      }
    },
    [user, enterDemoWorkspace],
  );

  const loginWithCredentials = useCallback(
    async (email: string, password: string): Promise<AuthUser> => {
      const authData = await apiFetchWithToken<{ token: string; user: AuthUser }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        },
      );
      saveStoredSession({ token: authData.token, user: authData.user });
      setToken(authData.token);
      setUser(authData.user);
      setActiveRoleState(authData.user.role);
      await refreshWorkspace(authData.token, authData.user.role);
      return authData.user;
    },
    [apiFetchWithToken, refreshWorkspace],
  );

  const registerAgency = useCallback(
    async (payload: {
      agencyName: string;
      fullName: string;
      email: string;
      password: string;
      city: string;
      reraOrn: string;
    }): Promise<AuthUser> => {
      const authData = await apiFetchWithToken<{ token: string; user: AuthUser }>(
        '/api/auth/register-agency',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
      );
      saveStoredSession({ token: authData.token, user: authData.user });
      setToken(authData.token);
      setUser(authData.user);
      setActiveRoleState(authData.user.role);
      await refreshWorkspace(authData.token, authData.user.role);
      return authData.user;
    },
    [apiFetchWithToken, refreshWorkspace],
  );

  const logout = useCallback(() => {
    clearStoredSession();
    setToken('');
    setUser(null);
    setRoute('login');
    window.location.hash = HASH_FROM_ROUTE.login;
    showToast('Signed out of OMRAYA workspace.', 'info');
  }, [showToast]);

  const navigate = useCallback(
    (next: AppRoute, leadId?: string) => {
      if (leadId) setSelectedLeadId(leadId);
      setRoute(next);
      window.location.hash = HASH_FROM_ROUTE[next] || '#/';
      window.scrollTo({ top: 0, behavior: 'auto' });

      const isPlatformRoute = next.startsWith('platform-');
      const isAgencyRoute = [
        'dashboard',
        'leads',
        'lead-details',
        'chatbot',
        'assignments',
        'followups',
        'agents',
        'reports',
        'settings',
      ].includes(next);

      if (isPlatformRoute && (!token || user?.role !== 'PLATFORM_ADMIN')) {
        void enterDemoWorkspace('PLATFORM_ADMIN').catch(() => undefined);
      } else if (isAgencyRoute && !token) {
        void enterDemoWorkspace('AGENCY_ADMIN').catch(() => undefined);
      }
    },
    [token, user?.role, enterDemoWorkspace],
  );

  // Sync browser hash navigation (Back / Forward) & bootstrap direct deep link
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace(/^#/, '');
      const next = ROUTE_FROM_HASH[hash] || 'landing';
      setRoute(next);
    };
    window.addEventListener('hashchange', handleHashChange);

    // If user lands directly on an internal hash route, auto-authenticate demo workspace
    const initial = parseInitialRoute();
    if (initial.startsWith('platform-') && !token) {
      void enterDemoWorkspace('PLATFORM_ADMIN').catch(() => undefined);
    } else if (
      [
        'dashboard',
        'leads',
        'lead-details',
        'chatbot',
        'assignments',
        'followups',
        'agents',
        'reports',
        'settings',
      ].includes(initial) &&
      !token
    ) {
      void enterDemoWorkspace('AGENCY_ADMIN').catch(() => undefined);
    }

    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [token, enterDemoWorkspace]);

  useEffect(() => {
    if (initialSession?.token) {
      void refreshWorkspace(initialSession.token, initialSession.user.role);
    }
  }, [initialSession, refreshWorkspace]);

  const downloadCsv = useCallback(
    (filename: string, headers: string[], rows: Array<Array<string | number>>) => {
      const escape = (v: string | number) => {
        const s = String(v ?? '');
        return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`Exported ${filename}`, 'success');
    },
    [showToast],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      navigate,
      selectedLeadId,
      setSelectedLeadId,
      user,
      token,
      activeRole,
      setActiveRole,
      globalSearch,
      setGlobalSearch,
      loadingWorkspace,
      leads,
      setLeads,
      followUps,
      setFollowUps,
      agents,
      setAgents,
      conversations,
      setConversations,
      assignments,
      setAssignments,
      settings,
      setSettings,
      platformAgencies,
      setPlatformAgencies,
      platformUsers,
      setPlatformUsers,
      auditLogs,
      healthServices,
      setHealthServices,
      platformAlerts,
      setPlatformAlerts,
      toasts,
      showToast,
      dismissToast,
      apiFetch,
      loginWithCredentials,
      enterDemoWorkspace,
      registerAgency,
      logout,
      refreshWorkspace,
      downloadCsv,
    }),
    [
      route,
      navigate,
      selectedLeadId,
      user,
      token,
      activeRole,
      setActiveRole,
      globalSearch,
      loadingWorkspace,
      leads,
      followUps,
      agents,
      conversations,
      assignments,
      settings,
      platformAgencies,
      platformUsers,
      auditLogs,
      healthServices,
      platformAlerts,
      toasts,
      showToast,
      dismissToast,
      apiFetch,
      loginWithCredentials,
      enterDemoWorkspace,
      registerAgency,
      logout,
      refreshWorkspace,
      downloadCsv,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
