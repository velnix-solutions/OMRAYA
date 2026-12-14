import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { PlatformAdminShell } from '../../../components/Shell/PlatformAdminShell';
import { useApp } from '../../../context/AppContext';
import {
  AnimatedDrawer,
  AnimatedModal,
  AnimatedNumber,
  StaggerContainer,
  StaggerItem,
} from '../../../components/motion';
import { MOTION_DURATIONS, MOTION_EASINGS, MOTION_SPRINGS } from '../../../animations/motion-config';
import type { PlatformUser, UserRole } from '../../../types';

export const PlatformUsersPage: React.FC = () => {
  const {
    platformUsers,
    setPlatformUsers,
    platformAgencies,
    auditLogs,
    apiFetch,
    showToast,
    downloadCsv,
  } = useApp();

  const [tab, setTab] = useState<'directory' | 'audit'>('directory');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [createOpen, setCreateOpen] = useState(false);
  const [detailTarget, setDetailTarget] = useState<PlatformUser | null>(null);
  const [editTarget, setEditTarget] = useState<PlatformUser | null>(null);
  const [statusTarget, setStatusTarget] = useState<PlatformUser | null>(null);
  const [nextStatus, setNextStatus] = useState<PlatformUser['status']>('SUSPENDED');
  const [statusReason, setStatusReason] = useState('');

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    role: 'REAL_ESTATE_AGENT' as UserRole,
    agencyId: 'ag-01',
    mfaEnabled: true,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return platformUsers.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (statusFilter !== 'ALL' && u.status !== statusFilter) return false;
      if (
        q &&
        !u.name.toLowerCase().includes(q) &&
        !u.email.toLowerCase().includes(q) &&
        !u.agencyName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [platformUsers, search, roleFilter, statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ user: PlatformUser }>('/api/platform/users', {
        method: 'POST',
        body: JSON.stringify(newUser),
      });
      setPlatformUsers((prev) => [res.user, ...prev]);
      setCreateOpen(false);
      showToast(`Created user ${res.user.name}.`, 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    try {
      const res = await apiFetch<{ user: PlatformUser }>(`/api/platform/users/${editTarget.id}`, {
        method: 'PATCH',
        body: JSON.stringify(editTarget),
      });
      setPlatformUsers((prev) => prev.map((u) => (u.id === res.user.id ? res.user : u)));
      setEditTarget(null);
      showToast(`Updated ${res.user.name}.`, 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleStatusConfirm = async () => {
    if (!statusTarget) return;
    if ((nextStatus === 'SUSPENDED' || nextStatus === 'INACTIVE') && !statusReason.trim()) {
      showToast('Audit reason is required when suspending or deactivating a user.', 'error');
      return;
    }
    try {
      const res = await apiFetch<{ user: PlatformUser }>(
        `/api/platform/users/${statusTarget.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: nextStatus,
            statusReason: statusReason.trim() || 'Restored to ACTIVE',
          }),
        },
      );
      setPlatformUsers((prev) => prev.map((u) => (u.id === res.user.id ? res.user : u)));
      setStatusTarget(null);
      setStatusReason('');
      showToast(`Updated status for ${res.user.name}.`, 'info');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <PlatformAdminShell
      breadcrumb="User Management"
      searchValue={search}
      onSearchChange={setSearch}
    >
      <div className="max-w-[1440px] mx-auto flex flex-col gap-gutter-lg">
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-md text-midnight">User Management</h1>
            <p className="font-body text-body-md text-slate-gray">
              Manage cross-tenant user identities, RBAC roles, MFA posture, and security audit logs.
            </p>
          </div>
          <div className="flex gap-gutter-sm">
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  'omraya-platform-users.csv',
                  ['Name', 'Email', 'Role', 'Agency', 'Status', 'MFA'],
                  filtered.map((u) => [
                    u.name,
                    u.email,
                    u.role,
                    u.agencyName,
                    u.status,
                    u.mfaEnabled ? 'Yes' : 'No',
                  ]),
                )
              }
              className="h-10 px-gutter-md rounded border border-border bg-pure-white text-label-md"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue text-label-md"
            >
              + Create User
            </button>
          </div>
        </section>

        {/* 5 SUMMARY CARDS */}
        <StaggerContainer className="grid grid-cols-2 lg:grid-cols-5 gap-gutter-md">
          {[
            { lbl: 'Total Users', val: platformUsers.length },
            { lbl: 'Active', val: platformUsers.filter((u) => u.status === 'ACTIVE').length },
            { lbl: 'Suspended', val: platformUsers.filter((u) => u.status === 'SUSPENDED').length },
            { lbl: 'MFA Enabled', val: platformUsers.filter((u) => u.mfaEnabled).length },
            { lbl: 'Platform Admins', val: platformUsers.filter((u) => u.role === 'PLATFORM_ADMIN').length },
          ].map((item) => (
            <StaggerItem
              key={item.lbl}
              className="p-gutter-md bg-pure-white border border-border rounded-lg shadow-sm omraya-card-hover"
            >
              <span className="text-body-sm text-slate-gray">{item.lbl}</span>
              <div className="font-headline text-title-lg text-midnight mt-1">
                <AnimatedNumber value={item.val} />
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* TABS + FILTERS */}
        <div className="bg-pure-white border border-border rounded-lg p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex gap-2">
            {(
              [
                { id: 'directory', label: 'User Directory' },
                { id: 'audit', label: `Security & Audit History (${auditLogs.length})` },
              ] as const
            ).map((tItem) => {
              const active = tab === tItem.id;
              return (
                <button
                  key={tItem.id}
                  type="button"
                  onClick={() => setTab(tItem.id)}
                  className={`relative h-9 px-gutter-md rounded text-label-md transition-colors ${
                    active ? 'text-on-deep-navy' : 'bg-cloud-white text-slate-gray hover:text-midnight'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="platform-users-tab"
                      transition={MOTION_SPRINGS.snappy}
                      className="absolute inset-0 rounded bg-deep-navy"
                    />
                  )}
                  <span className="relative z-10">{tItem.label}</span>
                </button>
              );
            })}
          </div>

          {tab === 'directory' && (
            <div className="flex flex-wrap gap-2">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search user, email, brokerage..."
                className="h-9 px-3 rounded border border-border bg-cloud-white text-body-sm"
              />
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="h-9 px-2 rounded border border-border text-body-sm"
              >
                <option value="ALL">All Roles</option>
                <option value="PLATFORM_ADMIN">PLATFORM_ADMIN</option>
                <option value="AGENCY_ADMIN">AGENCY_ADMIN</option>
                <option value="SALES_MANAGER">SALES_MANAGER</option>
                <option value="REAL_ESTATE_AGENT">REAL_ESTATE_AGENT</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 px-2 rounded border border-border text-body-sm"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="SUSPENDED">SUSPENDED</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </div>
          )}
        </div>

        <AnimatePresence mode="wait">
          {tab === 'directory' ? (
            <motion.div
              key="directory"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: MOTION_DURATIONS.dropdown, ease: MOTION_EASINGS.easeOut }}
              className="bg-pure-white border border-border rounded-lg overflow-x-auto"
            >
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead className="bg-cloud-white border-b border-border">
                <tr>
                  <th className="py-2 px-4 text-label-md text-deep-navy">User</th>
                  <th className="py-2 px-4 text-label-md text-deep-navy">Role</th>
                  <th className="py-2 px-4 text-label-md text-deep-navy">Agency</th>
                  <th className="py-2 px-4 text-label-md text-deep-navy">MFA</th>
                  <th className="py-2 px-4 text-label-md text-deep-navy">Status</th>
                  <th className="py-2 px-4 text-right text-label-md text-deep-navy">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-cloud-white">
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => setDetailTarget(u)}
                        className="font-body text-label-md text-royal-blue hover:underline"
                      >
                        {u.name}
                      </button>
                      <div className="text-body-sm text-slate-gray">{u.email}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-label-sm">{u.role}</td>
                    <td className="py-3 px-4 text-body-sm">{u.agencyName}</td>
                    <td className="py-3 px-4 font-mono text-label-sm">
                      {u.mfaEnabled ? 'ENABLED' : 'OFF'}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full font-mono text-label-sm ${
                          u.status === 'ACTIVE'
                            ? 'bg-success-tint text-on-success-tint'
                            : 'bg-error/10 text-error'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => setDetailTarget(u)}
                        className="h-8 px-2 rounded border border-border text-label-sm"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditTarget(u)}
                        className="h-8 px-2 rounded border border-border text-label-sm"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStatusTarget(u);
                          setNextStatus(u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE');
                        }}
                        className="h-8 px-2 rounded border border-border text-label-sm text-error"
                      >
                        Status
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </motion.div>
        ) : (
          <motion.div
            key="audit"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: MOTION_DURATIONS.dropdown, ease: MOTION_EASINGS.easeOut }}
            className="bg-pure-white border border-border rounded-lg divide-y divide-border"
          >
            {auditLogs.map((log) => (
              <div key={log.id} className="p-gutter-md flex flex-col gap-1 text-body-sm">
                <div className="flex justify-between font-mono text-label-sm text-deep-navy">
                  <span>
                    [{log.severity}] {log.action}
                  </span>
                  <span className="text-slate-gray">{log.timestamp}</span>
                </div>
                <div className="text-midnight">
                  Actor: <strong>{log.actor}</strong> · Target: {log.target}
                </div>
                <div className="text-slate-gray">{log.details}</div>
              </div>
            ))}
          </motion.div>
        )}
        </AnimatePresence>
      </div>

      {/* CREATE USER DRAWER */}
      <AnimatedDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        widthClass="max-w-md"
        panelClassName="p-gutter-lg"
        ariaLabel="Create Platform User"
      >
        <form
          onSubmit={handleCreate}
          className="h-full flex flex-col justify-between gap-gutter-md"
        >
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h3 className="font-headline text-title-lg text-midnight">Create Platform User</h3>
              <button type="button" onClick={() => setCreateOpen(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <input
              required
              placeholder="Full Name *"
              value={newUser.name}
              onChange={(e) => setNewUser((n) => ({ ...n, name: e.target.value }))}
              className="h-10 px-3 rounded border border-border"
            />
            <input
              required
              type="email"
              placeholder="Work Email *"
              value={newUser.email}
              onChange={(e) => setNewUser((n) => ({ ...n, email: e.target.value }))}
              className="h-10 px-3 rounded border border-border"
            />
            <select
              value={newUser.role}
              onChange={(e) => setNewUser((n) => ({ ...n, role: e.target.value as UserRole }))}
              className="h-10 px-3 rounded border border-border"
            >
              <option value="REAL_ESTATE_AGENT">REAL_ESTATE_AGENT</option>
              <option value="SALES_MANAGER">SALES_MANAGER</option>
              <option value="AGENCY_ADMIN">AGENCY_ADMIN</option>
              <option value="PLATFORM_ADMIN">PLATFORM_ADMIN</option>
            </select>
            <select
              value={newUser.agencyId}
              onChange={(e) => setNewUser((n) => ({ ...n, agencyId: e.target.value }))}
              className="h-10 px-3 rounded border border-border"
            >
              {platformAgencies.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-body-sm">
              <input
                type="checkbox"
                checked={newUser.mfaEnabled}
                onChange={(e) => setNewUser((n) => ({ ...n, mfaEnabled: e.target.checked }))}
              />
              Require MFA on first sign-in
            </label>
          </div>
          <button
            type="submit"
            className="h-11 rounded bg-royal-blue text-on-royal-blue text-label-md"
          >
            Provision User
          </button>
        </form>
      </AnimatedDrawer>

      {/* DETAILS DRAWER */}
      <AnimatedDrawer
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        widthClass="max-w-md"
        panelClassName="p-gutter-lg flex flex-col gap-gutter-md"
        ariaLabel="Platform user details"
      >
        {detailTarget && (
          <>
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h3 className="font-headline text-title-lg text-midnight">{detailTarget.name}</h3>
              <button type="button" onClick={() => setDetailTarget(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="divide-y divide-border text-body-sm">
              <div className="py-2 flex justify-between">
                <span className="text-slate-gray">Email</span>
                <span>{detailTarget.email}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-gray">Role</span>
                <span className="font-mono">{detailTarget.role}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-gray">Agency</span>
                <span>{detailTarget.agencyName}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-gray">Last Login</span>
                <span className="font-mono">{detailTarget.lastLogin}</span>
              </div>
            </div>
          </>
        )}
      </AnimatedDrawer>

      {/* EDIT DRAWER */}
      <AnimatedDrawer
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        widthClass="max-w-md"
        panelClassName="p-gutter-lg"
        ariaLabel="Edit Platform User"
      >
        {editTarget && (
          <form
            onSubmit={handleSaveEdit}
            className="h-full flex flex-col justify-between gap-gutter-md"
          >
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <h3 className="font-headline text-title-lg text-midnight">Edit User</h3>
                <button type="button" onClick={() => setEditTarget(null)}>
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <input
                value={editTarget.name}
                onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })}
                className="h-10 px-3 rounded border border-border"
              />
              <select
                value={editTarget.role}
                onChange={(e) =>
                  setEditTarget({ ...editTarget, role: e.target.value as UserRole })
                }
                className="h-10 px-3 rounded border border-border"
              >
                <option value="REAL_ESTATE_AGENT">REAL_ESTATE_AGENT</option>
                <option value="SALES_MANAGER">SALES_MANAGER</option>
                <option value="AGENCY_ADMIN">AGENCY_ADMIN</option>
                <option value="PLATFORM_ADMIN">PLATFORM_ADMIN</option>
              </select>
              <label className="flex items-center gap-2 text-body-sm">
                <input
                  type="checkbox"
                  checked={editTarget.mfaEnabled}
                  onChange={(e) =>
                    setEditTarget({ ...editTarget, mfaEnabled: e.target.checked })
                  }
                />
                MFA Enabled
              </label>
            </div>
            <button
              type="submit"
              className="h-11 rounded bg-royal-blue text-on-royal-blue text-label-md"
            >
              Save Changes
            </button>
          </form>
        )}
      </AnimatedDrawer>

      {/* STATUS CHANGE MODAL */}
      <AnimatedModal
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        maxWidthClass="max-w-md"
        panelClassName="p-gutter-lg flex flex-col gap-gutter-md"
        ariaLabel="Update user status"
      >
        {statusTarget && (
          <>
            <h3 className="font-headline text-title-lg text-midnight">
              Update Status for {statusTarget.name}
            </h3>
            <select
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value as PlatformUser['status'])}
              className="h-10 px-3 rounded border border-border"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
            {(nextStatus === 'SUSPENDED' || nextStatus === 'INACTIVE') && (
              <textarea
                rows={3}
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                placeholder="Required security audit reason..."
                className="p-3 rounded border border-border"
              />
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setStatusTarget(null)}
                className="h-9 px-4 rounded border border-border"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStatusConfirm}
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
