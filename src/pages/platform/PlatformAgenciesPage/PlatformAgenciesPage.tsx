import React, { useMemo, useState } from 'react';
import { PlatformAdminShell } from '../../../components/Shell/PlatformAdminShell';
import { useApp } from '../../../context/AppContext';
import {
  AnimatedDrawer,
  AnimatedModal,
  AnimatedNumber,
  FadeIn,
  StaggerContainer,
  StaggerItem,
} from '../../../components/motion';
import type { PlatformAgency } from '../../../types';

export const PlatformAgenciesPage: React.FC = () => {
  const { platformAgencies, setPlatformAgencies, apiFetch, showToast, downloadCsv } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [planFilter, setPlanFilter] = useState('ALL');

  const [addOpen, setAddOpen] = useState(false);
  const [detailTarget, setDetailTarget] = useState<PlatformAgency | null>(null);
  const [editTarget, setEditTarget] = useState<PlatformAgency | null>(null);
  const [statusTarget, setStatusTarget] = useState<PlatformAgency | null>(null);
  const [reason, setReason] = useState('');

  const [newAgency, setNewAgency] = useState({
    name: '',
    city: 'Dubai',
    reraOrn: 'ORN-',
    plan: 'Growth' as PlatformAgency['plan'],
    adminEmail: '',
    agentsCount: 8,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return platformAgencies.filter((a) => {
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      if (planFilter !== 'ALL' && a.plan !== planFilter) return false;
      if (
        q &&
        !a.name.toLowerCase().includes(q) &&
        !a.city.toLowerCase().includes(q) &&
        !a.reraOrn.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [platformAgencies, search, statusFilter, planFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ agency: PlatformAgency }>('/api/platform/agencies', {
        method: 'POST',
        body: JSON.stringify(newAgency),
      });
      setPlatformAgencies((prev) => [res.agency, ...prev]);
      setAddOpen(false);
      showToast(`Provisioned agency ${res.agency.name}.`, 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    try {
      const res = await apiFetch<{ agency: PlatformAgency }>(
        `/api/platform/agencies/${editTarget.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify(editTarget),
        },
      );
      setPlatformAgencies((prev) =>
        prev.map((a) => (a.id === res.agency.id ? res.agency : a)),
      );
      setEditTarget(null);
      showToast(`Updated ${res.agency.name}.`, 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleStatusConfirm = async () => {
    if (!statusTarget) return;
    const nextStatus = statusTarget.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    if (nextStatus === 'SUSPENDED' && !reason.trim()) {
      showToast('Suspension reason is required.', 'error');
      return;
    }
    try {
      const res = await apiFetch<{ agency: PlatformAgency }>(
        `/api/platform/agencies/${statusTarget.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: nextStatus,
            suspensionReason: reason.trim() || 'Activated by Platform Admin',
          }),
        },
      );
      setPlatformAgencies((prev) =>
        prev.map((a) => (a.id === res.agency.id ? res.agency : a)),
      );
      setStatusTarget(null);
      setReason('');
      showToast(`Agency status updated to ${nextStatus}.`, 'info');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <PlatformAdminShell
      breadcrumb="Agency Management"
      searchValue={search}
      onSearchChange={setSearch}
    >
      <div className="max-w-[1440px] mx-auto flex flex-col gap-gutter-lg">
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-md text-midnight">Agency Management</h1>
            <p className="font-body text-body-md text-slate-gray">
              Provision, monitor, and govern licensed UAE real estate brokerage tenants.
            </p>
          </div>
          <div className="flex gap-gutter-sm">
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  'omraya-agencies.csv',
                  ['ID', 'Name', 'Plan', 'City', 'ORN', 'Status', 'MRR AED'],
                  filtered.map((a) => [
                    a.id,
                    a.name,
                    a.plan,
                    a.city,
                    a.reraOrn,
                    a.status,
                    a.mrrAed,
                  ]),
                )
              }
              className="h-10 px-gutter-md rounded border border-border bg-pure-white text-label-md"
            >
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue text-label-md"
            >
              + Add Agency
            </button>
          </div>
        </section>

        {/* 5 SUMMARY CARDS */}
        <StaggerContainer className="grid grid-cols-2 lg:grid-cols-5 gap-gutter-md">
          {[
            { lbl: 'Total Agencies', val: platformAgencies.length },
            { lbl: 'Active', val: platformAgencies.filter((a) => a.status === 'ACTIVE').length },
            { lbl: 'Trial', val: platformAgencies.filter((a) => a.status === 'TRIAL').length },
            { lbl: 'Suspended', val: platformAgencies.filter((a) => a.status === 'SUSPENDED').length },
            {
              lbl: 'Total Agents',
              val: platformAgencies.reduce((s, a) => s + a.agentsCount, 0),
            },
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

        {/* FILTER BAR */}
        <div className="bg-pure-white border border-border rounded-lg p-gutter-md flex flex-wrap gap-gutter-sm">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search brokerage name, ORN, or city..."
            className="h-10 flex-1 min-w-[220px] px-3 rounded border border-border bg-cloud-white text-body-sm"
          />
          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className="h-10 px-3 rounded border border-border text-body-sm"
          >
            <option value="ALL">All Plans</option>
            <option value="Enterprise">Enterprise</option>
            <option value="Growth">Growth</option>
            <option value="Starter">Starter</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 px-3 rounded border border-border text-body-sm"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="TRIAL">Trial</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>

        {/* AGENCIES TABLE */}
        <FadeIn delay={0.05} className="bg-pure-white border border-border rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead className="bg-cloud-white border-b border-border">
              <tr>
                <th className="py-2 px-4 text-label-md text-deep-navy">Brokerage</th>
                <th className="py-2 px-4 text-label-md text-deep-navy">Plan</th>
                <th className="py-2 px-4 text-label-md text-deep-navy">Agents / Leads</th>
                <th className="py-2 px-4 text-label-md text-deep-navy">MRR</th>
                <th className="py-2 px-4 text-label-md text-deep-navy">Status</th>
                <th className="py-2 px-4 text-right text-label-md text-deep-navy">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((a) => (
                <tr key={a.id} className="hover:bg-cloud-white">
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => setDetailTarget(a)}
                      className="font-body text-label-md text-royal-blue hover:underline"
                    >
                      {a.name}
                    </button>
                    <div className="font-mono text-label-sm text-slate-gray">
                      {a.reraOrn} · {a.city}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-body-sm">{a.plan}</td>
                  <td className="py-3 px-4 font-mono text-body-sm">
                    {a.agentsCount} / {a.leadsCount}
                  </td>
                  <td className="py-3 px-4 font-mono text-body-sm">
                    AED {a.mrrAed.toLocaleString()}
                  </td>
                  <td className="py-3 px-4">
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
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => setDetailTarget(a)}
                      className="h-8 px-2 rounded border border-border text-label-sm"
                    >
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditTarget(a)}
                      className="h-8 px-2 rounded border border-border text-label-sm"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatusTarget(a)}
                      className="h-8 px-2 rounded border border-border text-label-sm text-error"
                    >
                      {a.status === 'SUSPENDED' ? 'Activate' : 'Suspend'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </FadeIn>
      </div>

      {/* ADD AGENCY DRAWER */}
      <AnimatedDrawer
        open={addOpen}
        onClose={() => setAddOpen(false)}
        widthClass="max-w-md"
        panelClassName="p-gutter-lg"
        ariaLabel="Provision Agency"
      >
        <form
          onSubmit={handleCreate}
          className="h-full flex flex-col justify-between gap-gutter-md"
        >
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h3 className="font-headline text-title-lg text-midnight">Provision Agency</h3>
              <button type="button" onClick={() => setAddOpen(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <input
              required
              placeholder="Agency Name *"
              value={newAgency.name}
              onChange={(e) => setNewAgency((n) => ({ ...n, name: e.target.value }))}
              className="h-10 px-3 rounded border border-border"
            />
            <input
              required
              type="email"
              placeholder="Primary Admin Email *"
              value={newAgency.adminEmail}
              onChange={(e) => setNewAgency((n) => ({ ...n, adminEmail: e.target.value }))}
              className="h-10 px-3 rounded border border-border"
            />
            <input
              placeholder="RERA ORN"
              value={newAgency.reraOrn}
              onChange={(e) => setNewAgency((n) => ({ ...n, reraOrn: e.target.value }))}
              className="h-10 px-3 rounded border border-border font-mono"
            />
            <input
              placeholder="City / Community"
              value={newAgency.city}
              onChange={(e) => setNewAgency((n) => ({ ...n, city: e.target.value }))}
              className="h-10 px-3 rounded border border-border"
            />
            <select
              value={newAgency.plan}
              onChange={(e) =>
                setNewAgency((n) => ({ ...n, plan: e.target.value as PlatformAgency['plan'] }))
              }
              className="h-10 px-3 rounded border border-border"
            >
              <option value="Starter">Starter</option>
              <option value="Growth">Growth</option>
              <option value="Enterprise">Enterprise</option>
            </select>
          </div>
          <button
            type="submit"
            className="h-11 rounded bg-royal-blue text-on-royal-blue text-label-md"
          >
            Create Tenant
          </button>
        </form>
      </AnimatedDrawer>

      {/* DETAILS DRAWER */}
      <AnimatedDrawer
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        widthClass="max-w-md"
        panelClassName="p-gutter-lg flex flex-col gap-gutter-md"
        ariaLabel="Agency details"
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
                <span className="text-slate-gray">RERA ORN</span>
                <span className="font-mono">{detailTarget.reraOrn}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-gray">Admin Email</span>
                <span>{detailTarget.adminEmail}</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-gray">Plan &amp; MRR</span>
                <span className="font-mono">
                  {detailTarget.plan} (AED {detailTarget.mrrAed.toLocaleString()})
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-slate-gray">AI Chats (Month)</span>
                <span className="font-mono">{detailTarget.aiChatsMonth}</span>
              </div>
            </div>
            {detailTarget.suspensionReason && (
              <div className="p-3 rounded bg-warning-tint text-on-warning-tint text-body-sm">
                Reason: {detailTarget.suspensionReason}
              </div>
            )}
          </>
        )}
      </AnimatedDrawer>

      {/* EDIT AGENCY DRAWER */}
      <AnimatedDrawer
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        widthClass="max-w-md"
        panelClassName="p-gutter-lg"
        ariaLabel="Edit agency"
      >
        {editTarget && (
          <form
            onSubmit={handleSaveEdit}
            className="h-full flex flex-col justify-between gap-gutter-md"
          >
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <h3 className="font-headline text-title-lg text-midnight">Edit Agency</h3>
                <button type="button" onClick={() => setEditTarget(null)}>
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <input
                value={editTarget.name}
                onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })}
                className="h-10 px-3 rounded border border-border"
              />
              <input
                value={editTarget.city}
                onChange={(e) => setEditTarget({ ...editTarget, city: e.target.value })}
                className="h-10 px-3 rounded border border-border"
              />
              <select
                value={editTarget.plan}
                onChange={(e) =>
                  setEditTarget({
                    ...editTarget,
                    plan: e.target.value as PlatformAgency['plan'],
                  })
                }
                className="h-10 px-3 rounded border border-border"
              >
                <option value="Starter">Starter</option>
                <option value="Growth">Growth</option>
                <option value="Enterprise">Enterprise</option>
              </select>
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

      {/* SUSPEND / ACTIVATE MODAL */}
      <AnimatedModal
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        maxWidthClass="max-w-md"
        panelClassName="p-gutter-lg flex flex-col gap-gutter-md"
        ariaLabel="Agency status confirmation"
      >
        {statusTarget && (
          <>
            <h3 className="font-headline text-title-lg text-midnight">
              {statusTarget.status === 'SUSPENDED' ? 'Activate' : 'Suspend'} {statusTarget.name}
            </h3>
            {statusTarget.status !== 'SUSPENDED' && (
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Audit reason required for tenant suspension..."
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
