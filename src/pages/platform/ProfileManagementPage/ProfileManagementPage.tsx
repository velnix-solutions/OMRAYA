import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PlatformAdminShell } from '../../../components/Shell/PlatformAdminShell';
import { useApp } from '../../../context/AppContext';
import { AnimatedModal } from '../../../components/motion/AnimatedModal';
import { microTransition, pageExitTransition, pageTransition } from '../../../animations/transitions';
import { collapseVariants } from '../../../animations/variants';

type ProfileTabId =
  | 'info'
  | 'security'
  | 'notifications'
  | 'preferences'
  | 'activity'
  | 'recovery';

type AuthPreviewMode = 'PLATFORM_ADMIN' | 'UNAUTHORIZED';

interface ActiveSession {
  id: string;
  device: string;
  location: string;
  ip: string;
  lastActive: string;
  current: boolean;
}

interface ActivityEvent {
  id: string;
  activity: string;
  device: string;
  ip: string;
  timestamp: string;
  status: 'Successful' | 'Failed';
}

interface ProfileFormState {
  firstName: string;
  lastName: string;
  displayName: string;
  email: string;
  phone: string;
  jobTitle: string;
}

interface NotificationPrefState {
  accountUpdatesEmail: boolean;
  supportTicketUpdates: boolean;
  systemAlertsInApp: boolean;
}

interface AppPrefState {
  theme: 'Light' | 'Dark' | 'System';
  language: 'English';
  timezone: 'Asia/Dubai (UTC+04:00)' | 'UTC';
  defaultView: 'Platform Overview' | 'Platform Analytics' | 'Support Management';
}

type VerifyActionType =
  | 'RECONFIGURE_MFA'
  | 'DISABLE_MFA'
  | 'REVOKE_OTHER_SESSIONS'
  | 'DEACTIVATE_REQUEST';

interface VerifyModalState {
  action: VerifyActionType;
  title: string;
  description: string;
}

const PROFILE_TABS: Array<{ id: ProfileTabId; label: string; icon: string }> = [
  { id: 'info', label: 'Profile Information', icon: 'person' },
  { id: 'security', label: 'Account Security', icon: 'security' },
  { id: 'notifications', label: 'Notification Preferences', icon: 'notifications' },
  { id: 'preferences', label: 'Application Preferences', icon: 'tune' },
  { id: 'activity', label: 'Login & Account Activity', icon: 'history' },
  { id: 'recovery', label: 'Account Recovery & Actions', icon: 'verified_user' },
];

const INITIAL_PROFILE: ProfileFormState = {
  firstName: 'Saeed',
  lastName: 'Al Nuaimi',
  displayName: 'Saeed Al Nuaimi',
  email: 'saeed@omraya.io',
  phone: '+971 50 412 8890',
  jobTitle: 'Principal Platform Administrator',
};

const INITIAL_SESSIONS: ActiveSession[] = [
  {
    id: 'S-1',
    device: 'Chrome 131 · macOS',
    location: 'Dubai, AE',
    ip: '185.44.12.9',
    lastActive: 'Active now',
    current: true,
  },
  {
    id: 'S-2',
    device: 'Safari 18 · iPadOS',
    location: 'Abu Dhabi, AE',
    ip: '86.98.41.102',
    lastActive: '2h ago',
    current: false,
  },
];

const INITIAL_ACTIVITY: ActivityEvent[] = [
  {
    id: 'ACT-1',
    activity: 'Login (MFA Verified)',
    device: 'Chrome 131 · macOS',
    ip: '185.44.12.9',
    timestamp: '2026-12-13 10:15 UTC',
    status: 'Successful',
  },
  {
    id: 'ACT-2',
    activity: 'Session Revoked',
    device: 'Safari 18 · iPhone',
    ip: '86.98.41.102',
    timestamp: '2026-12-11 19:40 UTC',
    status: 'Successful',
  },
  {
    id: 'ACT-3',
    activity: 'Failed Login Attempt',
    device: 'Firefox 133 · Linux',
    ip: '91.204.88.14',
    timestamp: '2026-12-09 04:12 UTC',
    status: 'Failed',
  },
];

const DEFAULT_NOTIFICATION_PREFS: NotificationPrefState = {
  accountUpdatesEmail: true,
  supportTicketUpdates: true,
  systemAlertsInApp: true,
};

const DEFAULT_APP_PREFS: AppPrefState = {
  theme: 'Light',
  language: 'English',
  timezone: 'Asia/Dubai (UTC+04:00)',
  defaultView: 'Platform Overview',
};

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatUtcNow(): string {
  const iso = new Date().toISOString();
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}

export const ProfileManagementPage: React.FC = () => {
  const { user, navigate, logout, showToast } = useApp();

  const [authPreview, setAuthPreview] = useState<AuthPreviewMode>('PLATFORM_ADMIN');
  const [activeTab, setActiveTab] = useState<ProfileTabId>('info');
  const [searchQuery, setSearchQuery] = useState('');

  const [savedProfile, setSavedProfile] = useState<ProfileFormState>(() => ({
    ...INITIAL_PROFILE,
    displayName: user?.name || INITIAL_PROFILE.displayName,
    email: user?.email || INITIAL_PROFILE.email,
  }));
  const [profileForm, setProfileForm] = useState<ProfileFormState>(() => ({
    ...INITIAL_PROFILE,
    displayName: user?.name || INITIAL_PROFILE.displayName,
    email: user?.email || INITIAL_PROFILE.email,
  }));
  const [avatarDataUrl, setAvatarDataUrl] = useState<string>('');
  const [emailPending, setEmailPending] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [mfaEnabled, setMfaEnabled] = useState(true);
  const [mfaUpdatedAt, setMfaUpdatedAt] = useState('2026-10-12');
  const [sessions, setSessions] = useState<ActiveSession[]>(INITIAL_SESSIONS);
  const [activityLog, setActivityLog] = useState<ActivityEvent[]>(INITIAL_ACTIVITY);
  const [deactivationRequested, setDeactivationRequested] = useState(false);

  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefState>(DEFAULT_NOTIFICATION_PREFS);
  const [savedNotifPrefs, setSavedNotifPrefs] = useState<NotificationPrefState>(
    DEFAULT_NOTIFICATION_PREFS,
  );

  const [appPrefs, setAppPrefs] = useState<AppPrefState>(DEFAULT_APP_PREFS);
  const [savedAppPrefs, setSavedAppPrefs] = useState<AppPrefState>(DEFAULT_APP_PREFS);

  const [verifyModal, setVerifyModal] = useState<VerifyModalState | null>(null);
  const [verifyCode, setVerifyCode] = useState('');

  const firstNameInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const isDirty = useMemo(() => {
    const profileChanged =
      profileForm.firstName !== savedProfile.firstName ||
      profileForm.lastName !== savedProfile.lastName ||
      profileForm.displayName !== savedProfile.displayName ||
      profileForm.email !== savedProfile.email ||
      profileForm.phone !== savedProfile.phone ||
      profileForm.jobTitle !== savedProfile.jobTitle;

    const notifChanged =
      notifPrefs.accountUpdatesEmail !== savedNotifPrefs.accountUpdatesEmail ||
      notifPrefs.supportTicketUpdates !== savedNotifPrefs.supportTicketUpdates ||
      notifPrefs.systemAlertsInApp !== savedNotifPrefs.systemAlertsInApp;

    const appChanged =
      appPrefs.theme !== savedAppPrefs.theme ||
      appPrefs.language !== savedAppPrefs.language ||
      appPrefs.timezone !== savedAppPrefs.timezone ||
      appPrefs.defaultView !== savedAppPrefs.defaultView;

    return profileChanged || notifChanged || appChanged;
  }, [profileForm, savedProfile, notifPrefs, savedNotifPrefs, appPrefs, savedAppPrefs]);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter(
      (s) =>
        s.device.toLowerCase().includes(q) ||
        s.location.toLowerCase().includes(q) ||
        s.ip.toLowerCase().includes(q),
    );
  }, [sessions, searchQuery]);

  const filteredActivity = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activityLog;
    return activityLog.filter(
      (a) =>
        a.activity.toLowerCase().includes(q) ||
        a.device.toLowerCase().includes(q) ||
        a.ip.toLowerCase().includes(q) ||
        a.status.toLowerCase().includes(q),
    );
  }, [activityLog, searchQuery]);

  const appendActivity = (activity: string, status: 'Successful' | 'Failed' = 'Successful') => {
    const entry: ActivityEvent = {
      id: `ACT-${Date.now()}`,
      activity,
      device: 'Chrome 131 · macOS',
      ip: '185.44.12.9',
      timestamp: formatUtcNow(),
      status,
    };
    setActivityLog((prev) => [entry, ...prev]);
  };

  const handleEditProfile = () => {
    setActiveTab('info');
    window.setTimeout(() => {
      firstNameInputRef.current?.focus();
    }, 20);
  };

  const handleSaveProfileChanges = () => {
    const first = profileForm.firstName.trim();
    const last = profileForm.lastName.trim();
    const disp = profileForm.displayName.trim();
    const email = profileForm.email.trim();
    if (!first || !last || !disp || !email.includes('@')) {
      showToast('Please complete all required profile fields with a valid email.', 'error');
      return;
    }
    const emailChanged = email.toLowerCase() !== INITIAL_PROFILE.email.toLowerCase();
    setSavedProfile({
      ...profileForm,
      firstName: first,
      lastName: last,
      displayName: disp,
      email,
    });
    setSavedNotifPrefs(notifPrefs);
    setSavedAppPrefs(appPrefs);

    if (emailChanged) {
      setEmailPending(true);
      showToast(`Profile saved. Email verification sent to ${email}.`, 'success');
    } else {
      setEmailPending(false);
      showToast('Profile updated successfully.', 'success');
    }
    appendActivity('Profile Details Updated');
  };

  const handleDiscardChanges = () => {
    setProfileForm(savedProfile);
    setNotifPrefs(savedNotifPrefs);
    setAppPrefs(savedAppPrefs);
    showToast('Unsaved changes discarded.', 'info');
  };

  const handlePhotoSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      showToast('Please select a PNG, JPG, or WebP image.', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast('Image must be 2MB or smaller.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarDataUrl(reader.result);
        showToast('Profile photo updated.', 'success');
        appendActivity('Profile Photo Updated');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUpdatePassword = () => {
    if (!currentPassword || newPassword.length < 12 || newPassword !== confirmPassword) {
      showToast(
        'Password update failed: enter current password and ensure new passwords match (min 12 chars).',
        'error',
      );
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setSessions((prev) => prev.filter((s) => s.current));
    appendActivity('Password Updated');
    showToast('Password updated. Other active sessions invalidated.', 'success');
  };

  const handleRevokeSession = (sessionId: string) => {
    const target = sessions.find((s) => s.id === sessionId);
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    appendActivity(`Session Revoked (${target?.device || sessionId})`);
    showToast('Session revoked and logged to audit trail.', 'success');
  };

  const openVerifyModal = (action: VerifyActionType, title: string, description: string) => {
    setVerifyCode('');
    setVerifyModal({ action, title, description });
  };

  const handleConfirmVerifyModal = () => {
    if (!verifyModal) return;
    if (verifyCode.trim().length < 6) {
      showToast('Please enter a 6-digit MFA code to proceed.', 'error');
      return;
    }

    switch (verifyModal.action) {
      case 'RECONFIGURE_MFA':
        setMfaEnabled(true);
        setMfaUpdatedAt(new Date().toISOString().slice(0, 10));
        appendActivity('MFA Authenticator Reconfigured');
        break;
      case 'DISABLE_MFA':
        setMfaEnabled(false);
        setMfaUpdatedAt(new Date().toISOString().slice(0, 10));
        appendActivity('MFA Temporarily Disabled');
        break;
      case 'REVOKE_OTHER_SESSIONS':
        setSessions((prev) => prev.filter((s) => s.current));
        appendActivity('Signed Out Other Sessions');
        break;
      case 'DEACTIVATE_REQUEST':
        setDeactivationRequested(true);
        appendActivity('Account Deactivation Requested');
        break;
    }

    const label = verifyModal.title;
    setVerifyModal(null);
    showToast(`${label} completed and recorded in audit logs.`, 'success');
  };

  const handleSaveNotifPrefs = () => {
    setSavedNotifPrefs(notifPrefs);
    showToast('Personal notification preferences saved.', 'success');
  };

  const handleResetNotifPrefs = () => {
    setNotifPrefs(DEFAULT_NOTIFICATION_PREFS);
    setSavedNotifPrefs(DEFAULT_NOTIFICATION_PREFS);
    showToast('Notification preferences reset to personal defaults.', 'info');
  };

  const handleSaveAppPrefs = () => {
    setSavedAppPrefs(appPrefs);
    showToast('Application preferences saved.', 'success');
  };

  const handleOpenDefaultDashboard = () => {
    if (appPrefs.defaultView === 'Platform Analytics') {
      navigate('platform-analytics');
    } else if (appPrefs.defaultView === 'Support Management') {
      navigate('platform-support');
    } else {
      navigate('platform-dashboard');
    }
  };

  const overviewInitials = computeInitials(savedProfile.displayName);

  return (
    <PlatformAdminShell
      breadcrumb="My Profile"
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search sessions or account activity..."
    >
      <div className="flex flex-col gap-gutter-lg max-w-[1440px] w-full mx-auto">
        {/* TOP PERMISSION PREVIEW BAR */}
        <section className="flex flex-wrap items-center justify-between gap-gutter-sm bg-pure-white border border-border rounded-lg px-gutter-md py-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span className="font-mono text-label-sm text-slate-gray">AUTH CONTEXT</span>
            <span className="font-body text-body-sm text-midnight">
              {authPreview === 'PLATFORM_ADMIN'
                ? `${savedProfile.displayName} (Platform Admin)`
                : 'Unauthenticated Session Preview'}
            </span>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <select
              aria-label="Role permission preview"
              value={authPreview}
              onChange={(e) => setAuthPreview(e.target.value as AuthPreviewMode)}
              className="h-9 px-gutter-sm rounded border border-border bg-cloud-white font-body text-body-sm text-deep-navy focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
            >
              <option value="PLATFORM_ADMIN">Auth: {savedProfile.displayName}</option>
              <option value="UNAUTHORIZED">Auth: Unauthenticated (403)</option>
            </select>
          </div>
        </section>

        <AnimatePresence mode="wait">
          {authPreview === 'UNAUTHORIZED' ? (
            <motion.section
              key="unauthorized"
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
                403 — Authentication Required
              </h1>
              <p className="font-body text-body-md text-slate-gray max-w-lg">
                Sign in as an authorized administrator to view or update your personal profile and
                security settings.
              </p>
              <div className="flex items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="h-10 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy inline-flex items-center hover:bg-cloud-white"
                >
                  Go to Login
                </button>
                <button
                  type="button"
                  onClick={() => setAuthPreview('PLATFORM_ADMIN')}
                  className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                >
                  Restore Session
                </button>
              </div>
            </motion.section>
          ) : (
            <motion.div
              key="authorized"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
              transition={pageTransition}
              className="flex flex-col gap-gutter-lg"
            >
              {/* EMAIL VERIFICATION PENDING BANNER */}
              <AnimatePresence>
                {emailPending && (
                  <motion.div
                    variants={collapseVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="overflow-hidden"
                  >
                    <div className="bg-warning-tint border border-on-warning-tint/30 rounded-lg px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-sm">
                        <span
                          className="material-symbols-outlined text-title-md text-on-warning-tint"
                          aria-hidden="true"
                        >
                          mark_email_unread
                        </span>
                        <span className="font-body text-body-sm text-on-warning-tint">
                          Email verification pending for your updated work email (
                          {savedProfile.email}). Check your inbox to confirm.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          showToast(`Verification email resent to ${savedProfile.email}.`, 'success')
                        }
                        className="font-body text-label-md text-on-warning-tint underline"
                      >
                        Resend Verification
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* DEACTIVATION REQUEST BANNER */}
              <AnimatePresence>
                {deactivationRequested && (
                  <motion.div
                    variants={collapseVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="overflow-hidden"
                  >
                    <div className="bg-blue-tint border border-royal-blue/30 rounded-lg px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-sm">
                        <span
                          className="material-symbols-outlined text-title-md text-on-blue-tint"
                          aria-hidden="true"
                        >
                          admin_panel_settings
                        </span>
                        <span className="font-body text-body-sm text-on-blue-tint">
                          Account deactivation request submitted for administrative governance
                          review.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setDeactivationRequested(false);
                          appendActivity('Account Deactivation Request Withdrawn');
                          showToast('Deactivation request withdrawn.', 'info');
                        }}
                        className="font-body text-label-md text-on-blue-tint underline"
                      >
                        Withdraw Request
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

            {/* PAGE HEADER */}
            <section className="flex flex-col xl:flex-row xl:items-center justify-between gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <h1 className="font-headline text-headline-md text-midnight">My Profile</h1>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-cyan-tint text-on-cyan-tint font-mono text-label-sm">
                    DEMO WORKSPACE
                  </span>
                  {isDirty && (
                    <span className="px-gutter-sm py-gutter-xs rounded-full bg-warning-tint text-on-warning-tint font-mono text-label-sm">
                      UNSAVED CHANGES
                    </span>
                  )}
                </div>
                <p className="font-body text-body-md text-slate-gray">
                  Manage your personal information, account security, and application preferences.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={handleEditProfile}
                  className="h-10 px-gutter-md rounded bg-pure-white border border-border font-body text-label-md text-deep-navy inline-flex items-center gap-gutter-xs hover:bg-cloud-white transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    edit
                  </span>
                  <span>Edit Profile</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveProfileChanges}
                  className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md inline-flex items-center gap-gutter-xs hover:bg-royal-blue-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan transition-colors"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    save
                  </span>
                  <span>Save Changes</span>
                </button>
              </div>
            </section>

            {/* TWO-COLUMN LAYOUT */}
            <div className="flex flex-col lg:flex-row gap-gutter-lg items-start">
              {/* LEFT: PROFILE OVERVIEW CARD + NAVIGATION */}
              <div className="w-full lg:w-72 shrink-0 flex flex-col gap-gutter-md">
                <section
                  aria-label="Profile Overview"
                  className="bg-pure-white border border-border rounded-lg p-gutter-md shadow-sm flex flex-col gap-gutter-md"
                >
                  <div className="flex items-center gap-gutter-sm">
                    {avatarDataUrl ? (
                      <img
                        src={avatarDataUrl}
                        alt={savedProfile.displayName}
                        className="w-14 h-14 rounded-full object-cover border border-border shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-deep-navy text-on-deep-navy flex items-center justify-center font-headline text-title-lg shrink-0">
                        {overviewInitials}
                      </div>
                    )}
                    <div className="flex flex-col min-w-0">
                      <h2 className="font-headline text-title-md text-midnight truncate">
                        {savedProfile.displayName}
                      </h2>
                      <span className="font-mono text-label-sm text-slate-gray truncate">
                        {savedProfile.email}
                      </span>
                      <span className="mt-1 self-start px-2 py-0.5 rounded-full bg-blue-tint text-on-blue-tint font-mono text-label-sm">
                        Platform Admin
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1 border-t border-border pt-gutter-sm font-body text-body-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-gray">Status</span>
                      <span className="px-2 py-0.5 rounded-full bg-success-tint text-on-success-tint font-mono text-label-sm">
                        Active
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-gray">Created</span>
                      <span className="font-mono text-midnight tabular-nums">2025-11-04</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-gray">Last Login</span>
                      <span className="font-mono text-midnight tabular-nums">10:15 UTC</span>
                    </div>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handlePhotoSelected}
                    className="hidden"
                    aria-label="Upload profile photo"
                  />

                  <div className="flex gap-gutter-xs">
                    <button
                      type="button"
                      onClick={() => {
                        showToast('Select PNG, JPG, or WebP image (max 2MB).', 'info');
                        fileInputRef.current?.click();
                      }}
                      className="flex-1 h-9 rounded border border-border bg-cloud-white font-body text-label-sm text-deep-navy hover:bg-pure-white"
                    >
                      Change Photo
                    </button>
                    <button
                      type="button"
                      onClick={handleEditProfile}
                      className="flex-1 h-9 rounded border border-border bg-pure-white font-body text-label-sm text-deep-navy hover:bg-cloud-white"
                    >
                      Edit Profile
                    </button>
                  </div>
                  {avatarDataUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarDataUrl('');
                        showToast('Reverted to initials avatar.', 'info');
                      }}
                      className="text-left font-body text-label-sm text-slate-gray hover:text-midnight"
                    >
                      Remove uploaded photo
                    </button>
                  )}
                </section>

                {/* MOBILE SECTION SELECT */}
                <div className="lg:hidden">
                  <label htmlFor="mobile-tab-select" className="sr-only">
                    Profile section
                  </label>
                  <select
                    id="mobile-tab-select"
                    value={activeTab}
                    onChange={(e) => setActiveTab(e.target.value as ProfileTabId)}
                    className="w-full h-11 px-gutter-md rounded-lg border border-border bg-pure-white font-body text-label-md text-deep-navy"
                  >
                    {PROFILE_TABS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* DESKTOP PROFILE NAVIGATION */}
                <nav
                  aria-label="Profile Sections"
                  className="hidden lg:flex bg-pure-white border border-border rounded-lg p-gutter-sm shadow-sm flex-col gap-1"
                >
                  {PROFILE_TABS.map((t) => {
                    const active = t.id === activeTab;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setActiveTab(t.id)}
                        className={`relative flex items-center gap-gutter-sm h-10 px-gutter-sm rounded text-left font-body text-label-md transition-colors ${
                          active
                            ? 'text-on-blue-tint'
                            : 'text-slate-gray hover:bg-cloud-white hover:text-midnight'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="profile-nav-pill"
                            transition={microTransition}
                            className="absolute inset-0 rounded bg-blue-tint"
                          />
                        )}
                        <span
                          className="material-symbols-outlined text-title-md shrink-0 relative z-10"
                          aria-hidden="true"
                        >
                          {t.icon}
                        </span>
                        <span className="truncate relative z-10">{t.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* RIGHT: SELECTED PROFILE SETTINGS */}
              <div className="flex-1 min-w-0 w-full flex flex-col gap-gutter-lg">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={activeTab ? pageTransition : pageExitTransition}
                    className="flex flex-col gap-gutter-lg"
                  >
                    {/* 5. PROFILE INFORMATION */}
                    {activeTab === 'info' && (
                  <section className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
                    <div className="border-b border-border pb-gutter-sm">
                      <h2 className="font-headline text-title-lg text-midnight">
                        Profile Information
                      </h2>
                      <p className="font-body text-body-sm text-slate-gray">
                        Personal identity details. Administrative role cannot be modified from this
                        screen.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                      <div className="flex flex-col gap-1">
                        <label htmlFor="p-first" className="text-label-sm text-deep-navy">
                          First Name
                        </label>
                        <input
                          ref={firstNameInputRef}
                          id="p-first"
                          type="text"
                          value={profileForm.firstName}
                          onChange={(e) =>
                            setProfileForm((prev) => ({ ...prev, firstName: e.target.value }))
                          }
                          required
                          className="h-10 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label htmlFor="p-last" className="text-label-sm text-deep-navy">
                          Last Name
                        </label>
                        <input
                          id="p-last"
                          type="text"
                          value={profileForm.lastName}
                          onChange={(e) =>
                            setProfileForm((prev) => ({ ...prev, lastName: e.target.value }))
                          }
                          required
                          className="h-10 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label htmlFor="p-disp" className="text-label-sm text-deep-navy">
                          Display Name
                        </label>
                        <input
                          id="p-disp"
                          type="text"
                          value={profileForm.displayName}
                          onChange={(e) =>
                            setProfileForm((prev) => ({ ...prev, displayName: e.target.value }))
                          }
                          required
                          className="h-10 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label htmlFor="p-email" className="text-label-sm text-deep-navy">
                          Work Email (Verification required if changed)
                        </label>
                        <input
                          id="p-email"
                          type="email"
                          value={profileForm.email}
                          onChange={(e) =>
                            setProfileForm((prev) => ({ ...prev, email: e.target.value }))
                          }
                          required
                          className="h-10 px-gutter-sm rounded border border-border bg-cloud-white font-mono text-body-sm focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label htmlFor="p-phone" className="text-label-sm text-deep-navy">
                          Phone Number
                        </label>
                        <input
                          id="p-phone"
                          type="tel"
                          value={profileForm.phone}
                          onChange={(e) =>
                            setProfileForm((prev) => ({ ...prev, phone: e.target.value }))
                          }
                          className="h-10 px-gutter-sm rounded border border-border bg-cloud-white font-mono text-body-sm focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label htmlFor="p-title" className="text-label-sm text-deep-navy">
                          Job Title
                        </label>
                        <input
                          id="p-title"
                          type="text"
                          value={profileForm.jobTitle}
                          onChange={(e) =>
                            setProfileForm((prev) => ({ ...prev, jobTitle: e.target.value }))
                          }
                          className="h-10 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-gutter-sm pt-gutter-xs">
                      <button
                        type="button"
                        onClick={handleDiscardChanges}
                        className="h-9 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveProfileChanges}
                        className="h-9 px-gutter-md rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                      >
                        Save Changes
                      </button>
                    </div>
                  </section>
                )}

                {/* 6. ACCOUNT SECURITY */}
                {activeTab === 'security' && (
                  <section className="flex flex-col gap-gutter-lg">
                    {/* Change Password */}
                    <div className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
                      <div className="border-b border-border pb-gutter-sm">
                        <h2 className="font-headline text-title-lg text-midnight">
                          Change Password
                        </h2>
                        <p className="font-body text-body-sm text-slate-gray">
                          Minimum 12 characters. Updating your password invalidates other active
                          sessions.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
                        <div className="flex flex-col gap-1">
                          <label htmlFor="pw-cur" className="text-label-sm text-deep-navy">
                            Current Password
                          </label>
                          <input
                            id="pw-cur"
                            type="password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            placeholder="••••••••••••"
                            className="h-10 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label htmlFor="pw-new" className="text-label-sm text-deep-navy">
                            New Password
                          </label>
                          <input
                            id="pw-new"
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Min 12 characters"
                            className="h-10 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label htmlFor="pw-conf" className="text-label-sm text-deep-navy">
                            Confirm New Password
                          </label>
                          <input
                            id="pw-conf"
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter password"
                            className="h-10 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-gutter-sm">
                        <button
                          type="button"
                          onClick={handleUpdatePassword}
                          className="h-9 px-gutter-md rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                        >
                          Update Password
                        </button>
                      </div>
                    </div>

                    {/* MFA */}
                    <div className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
                      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                        <div>
                          <h2 className="font-headline text-title-lg text-midnight">
                            Multi-Factor Authentication (MFA)
                          </h2>
                          <p className="font-body text-body-sm text-slate-gray">
                            Method: Authenticator App (TOTP) · Last updated {mfaUpdatedAt}
                          </p>
                        </div>
                        <span
                          className={`px-gutter-sm py-0.5 rounded-full font-mono text-label-sm ${
                            mfaEnabled
                              ? 'bg-success-tint text-on-success-tint'
                              : 'bg-warning-tint text-on-warning-tint'
                          }`}
                        >
                          {mfaEnabled ? 'ENABLED' : 'DISABLED'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-gutter-sm">
                        <button
                          type="button"
                          onClick={() =>
                            openVerifyModal(
                              'RECONFIGURE_MFA',
                              'Reconfigure MFA',
                              'Verify your identity before rotating your TOTP authenticator secret.',
                            )
                          }
                          className="h-9 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white"
                        >
                          Configure MFA
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openVerifyModal(
                              'DISABLE_MFA',
                              'Disable MFA',
                              'Platform policy requires MFA for Platform Admin accounts. Confirm identity verification if authorized override is enabled.',
                            )
                          }
                          className="h-9 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-error hover:bg-cloud-white"
                        >
                          Disable MFA
                        </button>
                      </div>
                    </div>

                    {/* Active Sessions */}
                    <div className="bg-pure-white border border-border rounded-lg shadow-sm overflow-hidden flex flex-col">
                      <div className="p-gutter-lg border-b border-border flex flex-wrap items-center justify-between gap-gutter-sm">
                        <div>
                          <h2 className="font-headline text-title-lg text-midnight">
                            Active Sessions
                          </h2>
                          <p className="font-body text-body-sm text-slate-gray">
                            Session tokens are never exposed in the browser.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            openVerifyModal(
                              'REVOKE_OTHER_SESSIONS',
                              'Sign Out Other Sessions',
                              'Revoke all active sessions except your current browser session?',
                            )
                          }
                          disabled={sessions.filter((s) => !s.current).length === 0}
                          className="h-9 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-error hover:bg-cloud-white disabled:opacity-50"
                        >
                          Sign Out Other Sessions
                        </button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse font-body text-body-sm">
                          <thead className="bg-cloud-white border-b border-border text-deep-navy">
                            <tr>
                              <th className="py-2.5 px-gutter-sm">Device</th>
                              <th className="py-2.5 px-gutter-sm">Location</th>
                              <th className="py-2.5 px-gutter-sm">IP Address</th>
                              <th className="py-2.5 px-gutter-sm">Last Active</th>
                              <th className="py-2.5 px-gutter-sm">Status</th>
                              <th className="py-2.5 px-gutter-sm text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {filteredSessions.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={6}
                                  className="py-gutter-lg px-gutter-md text-center text-slate-gray"
                                >
                                  No active sessions match your filter.
                                </td>
                              </tr>
                            ) : (
                              filteredSessions.map((s) => (
                                <tr key={s.id}>
                                  <td className="py-2.5 px-gutter-sm font-label text-midnight">
                                    {s.device}
                                  </td>
                                  <td className="py-2.5 px-gutter-sm text-slate-gray">
                                    {s.location}
                                  </td>
                                  <td className="py-2.5 px-gutter-sm font-mono text-slate-gray tabular-nums">
                                    {s.ip}
                                  </td>
                                  <td className="py-2.5 px-gutter-sm font-mono text-slate-gray tabular-nums">
                                    {s.lastActive}
                                  </td>
                                  <td className="py-2.5 px-gutter-sm">
                                    <span
                                      className={`px-2 py-0.5 rounded-full font-mono text-label-sm ${
                                        s.current
                                          ? 'bg-success-tint text-on-success-tint'
                                          : 'bg-blue-tint text-on-blue-tint'
                                      }`}
                                    >
                                      {s.current ? 'Current' : 'Active'}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-gutter-sm text-right">
                                    {s.current ? (
                                      <span className="text-slate-gray font-mono text-label-sm">
                                        —
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => handleRevokeSession(s.id)}
                                        className="h-8 px-gutter-sm rounded border border-border bg-pure-white font-body text-label-sm text-error hover:bg-cloud-white"
                                      >
                                        Revoke
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </section>
                )}

                {/* 7. NOTIFICATION PREFERENCES */}
                {activeTab === 'notifications' && (
                  <section className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
                    <div className="border-b border-border pb-gutter-sm">
                      <h2 className="font-headline text-title-lg text-midnight">
                        Notification Preferences
                      </h2>
                      <p className="font-body text-body-sm text-slate-gray">
                        Personal alert preferences. Mandatory security alerts remain enabled per
                        platform policy.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm font-body text-body-sm">
                      <label className="p-gutter-sm rounded border border-border bg-cloud-white/60 flex items-center justify-between gap-2">
                        <span className="text-midnight">Security Alerts (Mandatory)</span>
                        <input
                          type="checkbox"
                          checked
                          disabled
                          className="rounded border-border text-royal-blue"
                        />
                      </label>
                      <label className="p-gutter-sm rounded border border-border flex items-center justify-between gap-2 cursor-pointer hover:bg-cloud-white/50">
                        <span className="text-midnight">Account Updates (Email)</span>
                        <input
                          type="checkbox"
                          checked={notifPrefs.accountUpdatesEmail}
                          onChange={(e) =>
                            setNotifPrefs((prev) => ({
                              ...prev,
                              accountUpdatesEmail: e.target.checked,
                            }))
                          }
                          className="rounded border-border text-royal-blue"
                        />
                      </label>
                      <label className="p-gutter-sm rounded border border-border flex items-center justify-between gap-2 cursor-pointer hover:bg-cloud-white/50">
                        <span className="text-midnight">Support Ticket Updates</span>
                        <input
                          type="checkbox"
                          checked={notifPrefs.supportTicketUpdates}
                          onChange={(e) =>
                            setNotifPrefs((prev) => ({
                              ...prev,
                              supportTicketUpdates: e.target.checked,
                            }))
                          }
                          className="rounded border-border text-royal-blue"
                        />
                      </label>
                      <label className="p-gutter-sm rounded border border-border flex items-center justify-between gap-2 cursor-pointer hover:bg-cloud-white/50">
                        <span className="text-midnight">System &amp; Integration Alerts (In-App)</span>
                        <input
                          type="checkbox"
                          checked={notifPrefs.systemAlertsInApp}
                          onChange={(e) =>
                            setNotifPrefs((prev) => ({
                              ...prev,
                              systemAlertsInApp: e.target.checked,
                            }))
                          }
                          className="rounded border-border text-royal-blue"
                        />
                      </label>
                    </div>
                    <div className="flex justify-end gap-gutter-sm">
                      <button
                        type="button"
                        onClick={handleResetNotifPrefs}
                        className="h-9 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white"
                      >
                        Reset to Defaults
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveNotifPrefs}
                        className="h-9 px-gutter-md rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                      >
                        Save Preferences
                      </button>
                    </div>
                  </section>
                )}

                {/* 8. APPLICATION PREFERENCES */}
                {activeTab === 'preferences' && (
                  <section className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
                    <div className="border-b border-border pb-gutter-sm">
                      <h2 className="font-headline text-title-lg text-midnight">
                        Application Preferences
                      </h2>
                      <p className="font-body text-body-sm text-slate-gray">
                        Personal interface settings that do not affect global platform defaults.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                      <div className="flex flex-col gap-1">
                        <label htmlFor="ap-theme" className="text-label-sm text-deep-navy">
                          Theme
                        </label>
                        <select
                          id="ap-theme"
                          value={appPrefs.theme}
                          onChange={(e) =>
                            setAppPrefs((prev) => ({
                              ...prev,
                              theme: e.target.value as AppPrefState['theme'],
                            }))
                          }
                          className="h-10 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm"
                        >
                          <option value="Light">Light</option>
                          <option value="Dark">Dark</option>
                          <option value="System">System</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label htmlFor="ap-lang" className="text-label-sm text-deep-navy">
                          Language
                        </label>
                        <select
                          id="ap-lang"
                          value={appPrefs.language}
                          onChange={(e) =>
                            setAppPrefs((prev) => ({
                              ...prev,
                              language: e.target.value as AppPrefState['language'],
                            }))
                          }
                          className="h-10 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm"
                        >
                          <option value="English">English</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label htmlFor="ap-tz" className="text-label-sm text-deep-navy">
                          Timezone
                        </label>
                        <select
                          id="ap-tz"
                          value={appPrefs.timezone}
                          onChange={(e) =>
                            setAppPrefs((prev) => ({
                              ...prev,
                              timezone: e.target.value as AppPrefState['timezone'],
                            }))
                          }
                          className="h-10 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm"
                        >
                          <option value="Asia/Dubai (UTC+04:00)">Asia/Dubai (UTC+04:00)</option>
                          <option value="UTC">UTC</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1">
                        <label htmlFor="ap-view" className="text-label-sm text-deep-navy">
                          Default Dashboard View
                        </label>
                        <select
                          id="ap-view"
                          value={appPrefs.defaultView}
                          onChange={(e) =>
                            setAppPrefs((prev) => ({
                              ...prev,
                              defaultView: e.target.value as AppPrefState['defaultView'],
                            }))
                          }
                          className="h-10 px-gutter-sm rounded border border-border bg-cloud-white text-body-sm"
                        >
                          <option value="Platform Overview">Platform Overview</option>
                          <option value="Platform Analytics">Platform Analytics</option>
                          <option value="Support Management">Support Management</option>
                        </select>
                      </div>
                    </div>
                    <div className="flex flex-wrap justify-end gap-gutter-sm pt-gutter-xs">
                      <button
                        type="button"
                        onClick={handleOpenDefaultDashboard}
                        className="h-9 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white"
                      >
                        Preview Default View
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveAppPrefs}
                        className="h-9 px-gutter-md rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
                      >
                        Save Preferences
                      </button>
                    </div>
                  </section>
                )}

                {/* 9. LOGIN & ACCOUNT ACTIVITY */}
                {activeTab === 'activity' && (
                  <section className="bg-pure-white border border-border rounded-lg shadow-sm overflow-hidden flex flex-col">
                    <div className="p-gutter-lg border-b border-border flex flex-wrap items-center justify-between gap-gutter-sm">
                      <div>
                        <h2 className="font-headline text-title-lg text-midnight">
                          Login &amp; Account Activity
                        </h2>
                        <p className="font-body text-body-sm text-slate-gray">
                          Recent authentication, password, MFA, and session events for your account.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('platform-activity-logs')}
                        className="font-body text-label-md text-royal-blue hover:underline"
                      >
                        Open System Activity Logs
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse font-body text-body-sm">
                        <thead className="bg-cloud-white border-b border-border text-deep-navy">
                          <tr>
                            <th className="py-2.5 px-gutter-sm">Activity</th>
                            <th className="py-2.5 px-gutter-sm">Device</th>
                            <th className="py-2.5 px-gutter-sm">IP Address</th>
                            <th className="py-2.5 px-gutter-sm">Timestamp</th>
                            <th className="py-2.5 px-gutter-sm">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {filteredActivity.length === 0 ? (
                            <tr>
                              <td
                                colSpan={5}
                                className="py-gutter-lg px-gutter-md text-center text-slate-gray"
                              >
                                No account activity entries match your search.
                              </td>
                            </tr>
                          ) : (
                            filteredActivity.map((item) => (
                              <tr key={item.id}>
                                <td className="py-2.5 px-gutter-sm font-label text-midnight">
                                  {item.activity}
                                </td>
                                <td className="py-2.5 px-gutter-sm text-slate-gray">
                                  {item.device}
                                </td>
                                <td className="py-2.5 px-gutter-sm font-mono text-slate-gray tabular-nums">
                                  {item.ip}
                                </td>
                                <td className="py-2.5 px-gutter-sm font-mono text-slate-gray tabular-nums">
                                  {item.timestamp}
                                </td>
                                <td className="py-2.5 px-gutter-sm">
                                  <span
                                    className={`px-2 py-0.5 rounded-full font-mono text-label-sm ${
                                      item.status === 'Successful'
                                        ? 'bg-success-tint text-on-success-tint'
                                        : 'bg-error text-on-error'
                                    }`}
                                  >
                                    {item.status}
                                  </span>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                {/* 10 & 11. ACCOUNT RECOVERY & ACTIONS */}
                {activeTab === 'recovery' && (
                  <section className="flex flex-col gap-gutter-lg">
                    <div className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
                      <div className="border-b border-border pb-gutter-sm">
                        <h2 className="font-headline text-title-lg text-midnight">
                          Account Recovery
                        </h2>
                        <p className="font-body text-body-sm text-slate-gray">
                          Verified recovery channels. Sensitive values are masked.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm font-body text-body-sm">
                        <div className="p-gutter-sm rounded border border-border">
                          <span className="text-slate-gray">Recovery Email</span>
                          <div className="font-mono text-on-success-tint mt-1">
                            Verified (s***@omraya.io)
                          </div>
                        </div>
                        <div className="p-gutter-sm rounded border border-border">
                          <span className="text-slate-gray">Registered Phone</span>
                          <div className="font-mono text-on-success-tint mt-1">
                            Verified (+971 ** *** 8890)
                          </div>
                        </div>
                        <div className="p-gutter-sm rounded border border-border">
                          <span className="text-slate-gray">Recovery Access</span>
                          <div className="font-mono text-midnight mt-1">Enabled</div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-pure-white border border-border rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
                      <div className="border-b border-border pb-gutter-sm">
                        <h2 className="font-headline text-title-lg text-midnight">
                          Account Actions
                        </h2>
                        <p className="font-body text-body-sm text-slate-gray">
                          Platform Admin accounts require authorized administrative review for
                          deactivation.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-gutter-sm">
                        <button
                          type="button"
                          onClick={logout}
                          className="h-10 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-deep-navy inline-flex items-center hover:bg-cloud-white"
                        >
                          Sign Out
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openVerifyModal(
                              'REVOKE_OTHER_SESSIONS',
                              'Sign Out Other Sessions',
                              'Sign out all other active sessions across your devices?',
                            )
                          }
                          className="h-10 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white"
                        >
                          Sign Out Other Sessions
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openVerifyModal(
                              'DEACTIVATE_REQUEST',
                              'Request Account Deactivation',
                              'Platform Admin deactivation cannot be performed via unrestricted self-service. Submit an authorized deactivation request for administrative review?',
                            )
                          }
                          className="h-10 px-gutter-md rounded bg-error text-on-error font-body text-label-md hover:opacity-90"
                        >
                          Request Account Deactivation
                        </button>
                      </div>
                    </div>
                  </section>
                )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* IDENTITY VERIFICATION / CONFIRMATION MODAL */}
      <AnimatedModal
        open={Boolean(verifyModal)}
        onClose={() => setVerifyModal(null)}
        maxWidthClass="max-w-md"
        panelClassName="bg-pure-white border border-border rounded-lg shadow-xl p-gutter-lg flex flex-col gap-gutter-md"
        ariaLabelledBy="verify-title"
      >
        {verifyModal && (
          <>
            <h2 id="verify-title" className="font-headline text-title-lg text-midnight">
              {verifyModal.title}
            </h2>
            <p className="font-body text-body-sm text-slate-gray">{verifyModal.description}</p>
            <div className="flex flex-col gap-1">
              <label htmlFor="verify-code" className="text-label-sm text-deep-navy">
                Enter 6-digit MFA Code
              </label>
              <input
                id="verify-code"
                type="text"
                maxLength={6}
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="h-10 px-gutter-sm rounded border border-border bg-cloud-white font-mono text-body-sm focus:bg-pure-white focus:border-royal-blue focus:ring-2 focus:ring-royal-blue/20 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setVerifyModal(null)}
                className="h-10 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-deep-navy hover:bg-cloud-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmVerifyModal}
                className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md hover:bg-royal-blue-hover"
              >
                Verify &amp; Proceed
              </button>
            </div>
          </>
        )}
      </AnimatedModal>
    </PlatformAdminShell>
  );
};
