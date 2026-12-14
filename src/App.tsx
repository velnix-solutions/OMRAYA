import React from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { AppProvider, useApp } from './context/AppContext';
import { PageTransition } from './components/motion/PageTransition';
import { toastVariants } from './animations/variants';
import { AgencyDashboardPage } from './pages/agency/AgencyDashboardPage';
import { AgencySettingsPage } from './pages/agency/AgencySettingsPage';
import { AgentManagementPage } from './pages/agency/AgentManagementPage';
import { AiChatbotPage } from './pages/agency/AiChatbotPage';
import { AiUsageMonitoringPage } from './pages/platform/AiUsageMonitoringPage';
import { FollowupManagementPage } from './pages/agency/FollowupManagementPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { IntegrationManagementPage } from './pages/platform/IntegrationManagementPage';
import { LandingPage } from './pages/public/LandingPage';
import { LeadAssignmentPage } from './pages/agency/LeadAssignmentPage';
import { LeadDetailsPage } from './pages/agency/LeadDetailsPage';
import { LeadManagementPage } from './pages/agency/LeadManagementPage';
import { LoginPage } from './pages/auth/LoginPage';
import { NotificationManagementPage } from './pages/platform/NotificationManagementPage';
import { PlatformAdminDashboardPage } from './pages/platform/PlatformAdminDashboardPage';
import { PlatformAgenciesPage } from './pages/platform/PlatformAgenciesPage';
import { PlatformAnalyticsPage } from './pages/platform/PlatformAnalyticsPage';
import { PlatformUsersPage } from './pages/platform/PlatformUsersPage';
import { ProfileManagementPage } from './pages/platform/ProfileManagementPage';
import { RegisterAgencyPage } from './pages/auth/RegisterAgencyPage';
import { ReportsAnalyticsPage } from './pages/agency/ReportsAnalyticsPage';
import { SupportManagementPage } from './pages/platform/SupportManagementPage';
import { SystemActivityLogsPage } from './pages/platform/SystemActivityLogsPage';
import { SystemHealthMonitoringPage } from './pages/platform/SystemHealthMonitoringPage';

const ToastOverlay: React.FC = () => {
  const { toasts, dismissToast } = useApp();
  const prefersReduced = useReducedMotion();

  return (
    <div
      aria-live="polite"
      className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            role="status"
            layout={!prefersReduced}
            variants={prefersReduced ? undefined : toastVariants}
            initial={prefersReduced ? { opacity: 1 } : 'hidden'}
            animate={prefersReduced ? { opacity: 1 } : 'visible'}
            exit={prefersReduced ? { opacity: 0 } : 'exit'}
            className={`pointer-events-auto px-gutter-md py-gutter-sm rounded-md shadow-xl border flex items-center justify-between gap-gutter-md text-body-sm ${
              t.tone === 'error'
                ? 'bg-error text-on-error border-error'
                : 'bg-deep-navy text-on-deep-navy border-navy-border'
            }`}
          >
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="opacity-75 hover:opacity-100"
            >
              <span className="material-symbols-outlined text-title-md">close</span>
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

const renderRoutePage = (route: string) => {
  switch (route) {
    case 'landing':
      return <LandingPage />;
    case 'login':
      return <LoginPage />;
    case 'register':
      return <RegisterAgencyPage />;
    case 'forgot-password':
      return <ForgotPasswordPage />;
    case 'dashboard':
      return <AgencyDashboardPage />;
    case 'leads':
      return <LeadManagementPage />;
    case 'lead-details':
      return <LeadDetailsPage />;
    case 'chatbot':
      return <AiChatbotPage />;
    case 'assignments':
      return <LeadAssignmentPage />;
    case 'followups':
      return <FollowupManagementPage />;
    case 'agents':
      return <AgentManagementPage />;
    case 'reports':
      return <ReportsAnalyticsPage />;
    case 'settings':
      return <AgencySettingsPage />;
    case 'platform-dashboard':
      return <PlatformAdminDashboardPage />;
    case 'platform-agencies':
      return <PlatformAgenciesPage />;
    case 'platform-users':
      return <PlatformUsersPage />;
    case 'platform-analytics':
      return <PlatformAnalyticsPage />;
    case 'platform-ai-monitoring':
      return <AiUsageMonitoringPage />;
    case 'platform-integrations':
      return <IntegrationManagementPage />;
    case 'platform-activity-logs':
      return <SystemActivityLogsPage />;
    case 'platform-support':
      return <SupportManagementPage />;
    case 'platform-notifications':
      return <NotificationManagementPage />;
    case 'platform-profile':
      return <ProfileManagementPage />;
    case 'platform-system-health':
      return <SystemHealthMonitoringPage />;
    default:
      return <LandingPage />;
  }
};

const RouteView: React.FC = () => {
  const { route } = useApp();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <PageTransition key={route}>{renderRoutePage(route)}</PageTransition>
    </AnimatePresence>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <RouteView />
        <ToastOverlay />
      </AppProvider>
    </MotionConfig>
  );
}
