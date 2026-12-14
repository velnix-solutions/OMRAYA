import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { collapseVariants } from '../../../animations/variants';
import { AgencyShell } from '../../../components/Shell/AgencyShell';
import { AnimatedDrawer } from '../../../components/motion/AnimatedDrawer';
import { AnimatedModal } from '../../../components/motion/AnimatedModal';
import { AnimatedNumber } from '../../../components/motion/AnimatedNumber';
import { StaggerContainer, StaggerItem } from '../../../components/motion/StaggerContainer';
import { useApp } from '../../../context/AppContext';
import type { Lead, LeadPriority, LeadStatus } from '../../../types';

export const LeadManagementPage: React.FC = () => {
  const { leads, setLeads, agents, globalSearch, navigate, apiFetch, showToast, downloadCsv } =
    useApp();
  const prefersReduced = useReducedMotion();

  const [search, setSearch] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [areaFilter, setAreaFilter] = useState('ALL');
  const [propertyFilter, setPropertyFilter] = useState('ALL');
  const [agentFilter, setAgentFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkAgentId, setBulkAgentId] = useState('');
  const [bulkStatus, setBulkStatus] = useState<LeadStatus>('QUALIFIED');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const [drawerLead, setDrawerLead] = useState<Lead | null>(null);
  const [modalMode, setModalMode] = useState<'ADD' | 'EDIT' | null>(null);
  const [formLead, setFormLead] = useState({
    id: '',
    name: '',
    email: '',
    phone: '',
    propertyType: 'Apartment',
    area: 'Dubai Marina',
    budget: 'AED 3.5M',
    bedrooms: '2 BR',
    source: 'Property Finder',
    priority: 'HIGH' as LeadPriority,
    status: 'NEW' as LeadStatus,
    agentId: '',
  });

  const areas = useMemo(() => Array.from(new Set(leads.map((l) => l.area))), [leads]);
  const sources = useMemo(() => Array.from(new Set(leads.map((l) => l.source))), [leads]);

  const filtered = useMemo(() => {
    const q = (search || globalSearch).trim().toLowerCase();
    return leads.filter((l) => {
      if (statusFilter !== 'ALL' && l.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && l.priority !== priorityFilter) return false;
      if (areaFilter !== 'ALL' && l.area !== areaFilter) return false;
      if (propertyFilter !== 'ALL' && l.propertyType !== propertyFilter) return false;
      if (agentFilter === 'UNASSIGNED' && l.agentId) return false;
      if (agentFilter !== 'ALL' && agentFilter !== 'UNASSIGNED' && l.agentId !== agentFilter)
        return false;
      if (sourceFilter !== 'ALL' && l.source !== sourceFilter) return false;
      if (
        q &&
        !l.name.toLowerCase().includes(q) &&
        !l.email.toLowerCase().includes(q) &&
        !l.phone.toLowerCase().includes(q) &&
        !l.area.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    leads,
    search,
    globalSearch,
    statusFilter,
    priorityFilter,
    areaFilter,
    propertyFilter,
    agentFilter,
    sourceFilter,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const duplicateWarning = useMemo(() => {
    if (modalMode !== 'ADD') return '';
    const phone = formLead.phone.trim();
    const email = formLead.email.trim().toLowerCase();
    const hit = leads.find(
      (l) =>
        (phone && l.phone.replace(/\s+/g, '') === phone.replace(/\s+/g, '')) ||
        (email && l.email.toLowerCase() === email),
    );
    return hit ? `Potential duplicate detected: ${hit.name} (${hit.id})` : '';
  }, [modalMode, formLead.phone, formLead.email, leads]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const toggleAllVisible = () => {
    const visibleIds = paged.map((l) => l.id);
    const allSelected = visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleBulkAssign = async () => {
    if (!bulkAgentId || selectedIds.length === 0) return;
    try {
      const res = await apiFetch<{ leads: Lead[] }>('/api/assignments/batch', {
        method: 'POST',
        body: JSON.stringify({
          assignments: selectedIds.map((leadId) => ({ leadId, agentId: bulkAgentId })),
          method: 'MANUAL',
          reason: 'Bulk assignment from Lead Management',
        }),
      });
      setLeads(res.leads);
      setSelectedIds([]);
      showToast('Selected leads assigned.', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleBulkStatus = async (status: LeadStatus) => {
    try {
      const updated = await Promise.all(
        selectedIds.map((id) =>
          apiFetch<{ lead: Lead }>(`/api/leads/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
          }),
        ),
      );
      const map = new Map(updated.map((u) => [u.lead.id, u.lead]));
      setLeads((prev) => prev.map((l) => map.get(l.id) || l));
      setSelectedIds([]);
      showToast(`Updated ${updated.length} leads to ${status}.`, 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const openEditModal = (l: Lead) => {
    setFormLead({
      id: l.id,
      name: l.name,
      email: l.email,
      phone: l.phone,
      propertyType: l.propertyType,
      area: l.area,
      budget: l.budget,
      bedrooms: l.bedrooms,
      source: l.source,
      priority: l.priority,
      status: l.status,
      agentId: l.agentId,
    });
    setModalMode('EDIT');
  };

  const openAddModal = () => {
    setFormLead({
      id: '',
      name: '',
      email: '',
      phone: '',
      propertyType: 'Apartment',
      area: 'Dubai Marina',
      budget: 'AED 3.5M',
      bedrooms: '2 BR',
      source: 'Property Finder',
      priority: 'HIGH',
      status: 'NEW',
      agentId: '',
    });
    setModalMode('ADD');
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (modalMode === 'ADD') {
        const res = await apiFetch<{ lead: Lead }>('/api/leads', {
          method: 'POST',
          body: JSON.stringify(formLead),
        });
        setLeads((prev) => [res.lead, ...prev]);
        showToast(`Created lead ${res.lead.name}.`, 'success');
      } else if (modalMode === 'EDIT') {
        const res = await apiFetch<{ lead: Lead }>(`/api/leads/${formLead.id}`, {
          method: 'PATCH',
          body: JSON.stringify(formLead),
        });
        setLeads((prev) => prev.map((l) => (l.id === res.lead.id ? res.lead : l)));
        showToast(`Updated ${res.lead.name}.`, 'success');
      }
      setModalMode(null);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <AgencyShell breadcrumb="Lead Management">
      <div className="max-w-[1440px] mx-auto flex flex-col gap-gutter-lg">
        {/* PAGE HEADER */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-md text-midnight">Lead Management</h1>
            <p className="font-body text-body-md text-slate-gray">
              Search, filter, score, and route every inbound Dubai real estate inquiry.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  'omraya-leads.csv',
                  ['ID', 'Name', 'Phone', 'Email', 'Area', 'Budget', 'Score', 'Status', 'Agent'],
                  filtered.map((l) => [
                    l.id,
                    l.name,
                    l.phone,
                    l.email,
                    l.area,
                    l.budget,
                    l.score,
                    l.status,
                    l.agentName,
                  ]),
                )
              }
              className="h-11 px-gutter-md rounded border border-border bg-pure-white font-body text-label-md text-deep-navy inline-flex items-center gap-1 hover:bg-cloud-white"
            >
              <span className="material-symbols-outlined text-title-md">download</span>
              Export CSV
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="h-11 px-gutter-lg rounded bg-royal-blue text-on-royal-blue font-body text-label-md inline-flex items-center gap-1 hover:bg-royal-blue-hover"
            >
              <span className="material-symbols-outlined text-title-md">add</span>
              Add Lead
            </button>
          </div>
        </section>

        {/* 4 SUMMARY CARDS */}
        <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
          {[
            { label: 'Total Pipeline', val: leads.length, sub: 'Active CRM records' },
            {
              label: 'AI Qualified (75+)',
              val: leads.filter((l) => l.score >= 75).length,
              sub: 'Ready for viewing / offer',
            },
            {
              label: 'High Priority',
              val: leads.filter((l) => l.priority === 'HIGH').length,
              sub: 'Cash & pre-approved buyers',
            },
            {
              label: 'Unassigned',
              val: leads.filter((l) => !l.agentId).length,
              sub: 'Awaiting advisor routing',
            },
          ].map((c) => (
            <StaggerItem
              key={c.label}
              className="p-gutter-lg bg-pure-white border border-border rounded-lg shadow-sm hover:border-royal-blue/50 transition-colors flex flex-col gap-1"
            >
              <span className="font-body text-label-md text-slate-gray">{c.label}</span>
              <span className="font-headline text-headline-md text-midnight tabular-nums">
                <AnimatedNumber value={c.val} />
              </span>
              <span className="font-body text-body-sm text-slate-gray">{c.sub}</span>
            </StaggerItem>
          ))}
        </StaggerContainer>

        {/* FILTER & SEARCH BAR */}
        <section className="bg-pure-white border border-border rounded-lg p-gutter-md flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-sm flex-1">
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search name, phone, email, or community..."
                className="h-10 flex-1 min-w-[220px] px-gutter-md rounded border border-border bg-cloud-white text-body-sm focus:bg-pure-white focus:border-royal-blue focus:outline-none"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-10 px-gutter-sm rounded border border-border bg-pure-white text-body-sm"
              >
                <option value="ALL">All Statuses</option>
                <option value="NEW">New</option>
                <option value="QUALIFIED">Qualified</option>
                <option value="CONTACTED">Contacted</option>
                <option value="VIEWING_SCHEDULED">Viewing Scheduled</option>
                <option value="NEGOTIATION">Negotiation</option>
                <option value="WON">Won</option>
                <option value="LOST">Lost</option>
                <option value="ARCHIVED">Archived</option>
              </select>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="h-10 px-gutter-sm rounded border border-border bg-pure-white text-body-sm"
              >
                <option value="ALL">All Priorities</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="h-10 px-gutter-md rounded border border-border bg-cloud-white text-label-md text-deep-navy inline-flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-title-md">tune</span>
              Advanced Filters
            </button>
          </div>

          <AnimatePresence initial={false}>
            {showAdvanced && (
              <motion.div
                variants={prefersReduced ? undefined : collapseVariants}
                initial={prefersReduced ? { opacity: 1 } : 'hidden'}
                animate={prefersReduced ? { opacity: 1 } : 'visible'}
                exit={prefersReduced ? { opacity: 0 } : 'exit'}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm pt-gutter-sm border-t border-border">
                  <select
                    value={propertyFilter}
                    onChange={(e) => setPropertyFilter(e.target.value)}
                    className="h-10 px-gutter-sm rounded border border-border text-body-sm"
                  >
                    <option value="ALL">All Property Types</option>
                    <option value="Apartment">Apartment</option>
                    <option value="Villa">Villa</option>
                    <option value="Penthouse">Penthouse</option>
                    <option value="Townhouse">Townhouse</option>
                  </select>
                  <select
                    value={areaFilter}
                    onChange={(e) => setAreaFilter(e.target.value)}
                    className="h-10 px-gutter-sm rounded border border-border text-body-sm"
                  >
                    <option value="ALL">All Dubai Areas</option>
                    {areas.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                  <select
                    value={agentFilter}
                    onChange={(e) => setAgentFilter(e.target.value)}
                    className="h-10 px-gutter-sm rounded border border-border text-body-sm"
                  >
                    <option value="ALL">All Agents</option>
                    <option value="UNASSIGNED">Unassigned Only</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={sourceFilter}
                    onChange={(e) => setSourceFilter(e.target.value)}
                    className="h-10 px-gutter-sm rounded border border-border text-body-sm"
                  >
                    <option value="ALL">All Sources</option>
                    {sources.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* BULK ACTIONS BAR */}
          <AnimatePresence initial={false}>
            {selectedIds.length > 0 && (
              <motion.div
                variants={prefersReduced ? undefined : collapseVariants}
                initial={prefersReduced ? { opacity: 1 } : 'hidden'}
                animate={prefersReduced ? { opacity: 1 } : 'visible'}
                exit={prefersReduced ? { opacity: 0 } : 'exit'}
                className="overflow-hidden"
              >
                <div className="p-gutter-sm rounded bg-blue-tint border border-royal-blue/30 flex flex-wrap items-center justify-between gap-gutter-sm">
                  <span className="font-body text-label-md text-on-blue-tint">
                    {selectedIds.length} lead(s) selected
                  </span>
                  <div className="flex flex-wrap items-center gap-gutter-xs">
                    <select
                      value={bulkAgentId}
                      onChange={(e) => setBulkAgentId(e.target.value)}
                      className="h-9 px-gutter-sm rounded border border-border bg-pure-white text-body-sm"
                    >
                      <option value="">Assign to agent...</option>
                      {agents.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleBulkAssign}
                      className="h-9 px-gutter-sm rounded bg-royal-blue text-on-royal-blue text-label-sm"
                    >
                      Apply Assign
                    </button>
                    <select
                      value={bulkStatus}
                      onChange={(e) => setBulkStatus(e.target.value as LeadStatus)}
                      className="h-9 px-gutter-sm rounded border border-border bg-pure-white text-body-sm"
                    >
                      <option value="QUALIFIED">Qualified</option>
                      <option value="CONTACTED">Contacted</option>
                      <option value="VIEWING_SCHEDULED">Viewing Scheduled</option>
                      <option value="ARCHIVED">Archived</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => void handleBulkStatus(bulkStatus)}
                      className="h-9 px-gutter-sm rounded bg-deep-navy text-on-deep-navy text-label-sm"
                    >
                      Set Status
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleBulkStatus('ARCHIVED')}
                      className="h-9 px-gutter-sm rounded border border-error text-error bg-pure-white text-label-sm"
                    >
                      Archive
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* DESKTOP TABLE */}
        <section className="hidden md:block bg-pure-white border border-border rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[960px]">
              <thead className="bg-cloud-white border-b border-border">
                <tr>
                  <th className="py-gutter-sm px-gutter-md w-10">
                    <input
                      type="checkbox"
                      checked={paged.length > 0 && paged.every((l) => selectedIds.includes(l.id))}
                      onChange={toggleAllVisible}
                    />
                  </th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">Lead</th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">
                    Requirements
                  </th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">Budget</th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">
                    AI Score
                  </th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">Status</th>
                  <th className="py-gutter-sm px-gutter-md text-label-md text-deep-navy">Agent</th>
                  <th className="py-gutter-sm px-gutter-md text-right text-label-md text-deep-navy">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paged.map((l) => (
                  <tr key={l.id} className="hover:bg-cloud-white">
                    <td className="py-gutter-sm px-gutter-md">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(l.id)}
                        onChange={() => toggleSelect(l.id)}
                      />
                    </td>
                    <td className="py-gutter-sm px-gutter-md">
                      <button
                        type="button"
                        onClick={() => navigate('lead-details', l.id)}
                        className="font-body text-label-md text-royal-blue hover:underline text-left"
                      >
                        {l.name}
                      </button>
                      <div className="text-body-sm text-slate-gray">
                        {l.phone} · {l.source}
                      </div>
                    </td>
                    <td className="py-gutter-sm px-gutter-md text-body-sm text-midnight">
                      <div>
                        {l.bedrooms} {l.propertyType}
                      </div>
                      <div className="text-slate-gray">{l.area}</div>
                    </td>
                    <td className="py-gutter-sm px-gutter-md font-mono text-mono-md text-midnight">
                      {l.budget}
                    </td>
                    <td className="py-gutter-sm px-gutter-md">
                      <span
                        className={`px-gutter-sm py-gutter-xs rounded-full font-mono text-label-sm ${
                          l.score >= 85
                            ? 'bg-cyan-tint text-on-cyan-tint'
                            : l.score >= 65
                              ? 'bg-success-tint text-on-success-tint'
                              : 'bg-warning-tint text-on-warning-tint'
                        }`}
                      >
                        {l.score}/100
                      </span>
                    </td>
                    <td className="py-gutter-sm px-gutter-md font-mono text-label-sm text-deep-navy">
                      {l.status}
                    </td>
                    <td className="py-gutter-sm px-gutter-md text-body-sm text-midnight">
                      {l.agentName}
                    </td>
                    <td className="py-gutter-sm px-gutter-md text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => setDrawerLead(l)}
                        className="h-8 px-gutter-sm rounded border border-border text-label-sm hover:border-royal-blue"
                      >
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(l)}
                        className="h-8 px-gutter-sm rounded border border-border text-label-sm hover:border-royal-blue"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* MOBILE CARDS */}
        <section className="md:hidden flex flex-col gap-gutter-sm">
          {paged.map((l) => (
            <div
              key={l.id}
              className="p-gutter-md bg-pure-white border border-border rounded-lg flex flex-col gap-gutter-xs"
            >
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => navigate('lead-details', l.id)}
                  className="font-headline text-title-md text-royal-blue"
                >
                  {l.name}
                </button>
                <span className="px-2 py-0.5 rounded-full bg-cyan-tint text-on-cyan-tint font-mono text-label-sm">
                  {l.score}/100
                </span>
              </div>
              <div className="text-body-sm text-slate-gray">
                {l.area} · {l.bedrooms} {l.propertyType} · {l.budget}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-border">
                <span className="font-mono text-label-sm text-deep-navy">{l.status}</span>
                <button
                  type="button"
                  onClick={() => navigate('lead-details', l.id)}
                  className="text-label-sm text-royal-blue"
                >
                  Open Details →
                </button>
              </div>
            </div>
          ))}
        </section>

        {/* PAGINATION */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm text-body-sm text-slate-gray">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-9 px-2 rounded border border-border bg-pure-white"
            >
              <option value={6}>6</option>
              <option value={8}>8</option>
              <option value={20}>20</option>
            </select>
            <span>
              Page {safePage} of {totalPages}
            </span>
          </div>
          <div className="flex gap-gutter-sm">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-9 px-gutter-md rounded border border-border bg-pure-white text-label-md disabled:opacity-50"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-9 px-gutter-md rounded border border-border bg-pure-white text-label-md disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* QUICK PREVIEW DRAWER */}
      <AnimatedDrawer
        open={Boolean(drawerLead)}
        onClose={() => setDrawerLead(null)}
        widthClass="max-w-md"
        panelClassName="bg-pure-white h-full border-border p-gutter-lg flex flex-col justify-between shadow-2xl overflow-y-auto"
        ariaLabel={drawerLead ? `Preview ${drawerLead.name}` : 'Lead Preview'}
      >
        {drawerLead && (
          <>
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between border-b border-border pb-gutter-sm">
                <h3 className="font-headline text-title-lg text-midnight">{drawerLead.name}</h3>
                <button type="button" onClick={() => setDrawerLead(null)}>
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              <p className="p-gutter-md rounded bg-cloud-white border border-border text-body-sm text-midnight">
                {drawerLead.aiSummary}
              </p>
              <div className="divide-y divide-border text-body-sm">
                <div className="py-2 flex justify-between">
                  <span className="text-slate-gray">Phone</span>
                  <span className="font-mono">{drawerLead.phone}</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-slate-gray">Timeline</span>
                  <span>{drawerLead.timeline}</span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-slate-gray">Financing</span>
                  <span>{drawerLead.paymentType}</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const id = drawerLead.id;
                setDrawerLead(null);
                navigate('lead-details', id);
              }}
              className="h-11 rounded bg-royal-blue text-on-royal-blue font-body text-label-md"
            >
              View Full Lead Dossier
            </button>
          </>
        )}
      </AnimatedDrawer>

      {/* ADD / EDIT LEAD MODAL */}
      <AnimatedModal
        open={Boolean(modalMode)}
        onClose={() => setModalMode(null)}
        maxWidthClass="max-w-lg"
        panelClassName="bg-pure-white rounded-lg border border-border p-gutter-lg shadow-2xl flex flex-col gap-gutter-md"
        ariaLabel={modalMode === 'ADD' ? 'Add Lead' : `Edit ${formLead.name}`}
      >
        <div className="flex items-center justify-between border-b border-border pb-gutter-xs">
          <h3 className="font-headline text-title-lg text-midnight">
            {modalMode === 'ADD' ? 'Add Lead' : `Edit ${formLead.name}`}
          </h3>
          <button type="button" onClick={() => setModalMode(null)}>
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        {duplicateWarning && (
          <div className="p-gutter-sm rounded bg-warning-tint text-on-warning-tint text-body-sm">
            {duplicateWarning}
          </div>
        )}
        <form onSubmit={handleSaveModal} className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
          <input
            required
            placeholder="Full Name *"
            value={formLead.name}
            onChange={(e) => setFormLead((f) => ({ ...f, name: e.target.value }))}
            className="sm:col-span-2 h-10 px-gutter-sm rounded border border-border"
          />
          <input
            required
            placeholder="Phone *"
            value={formLead.phone}
            onChange={(e) => setFormLead((f) => ({ ...f, phone: e.target.value }))}
            className="h-10 px-gutter-sm rounded border border-border"
          />
          <input
            placeholder="Email"
            value={formLead.email}
            onChange={(e) => setFormLead((f) => ({ ...f, email: e.target.value }))}
            className="h-10 px-gutter-sm rounded border border-border"
          />
          <input
            placeholder="Dubai Area"
            value={formLead.area}
            onChange={(e) => setFormLead((f) => ({ ...f, area: e.target.value }))}
            className="h-10 px-gutter-sm rounded border border-border"
          />
          <input
            placeholder="Budget"
            value={formLead.budget}
            onChange={(e) => setFormLead((f) => ({ ...f, budget: e.target.value }))}
            className="h-10 px-gutter-sm rounded border border-border"
          />
          <select
            value={formLead.propertyType}
            onChange={(e) => setFormLead((f) => ({ ...f, propertyType: e.target.value }))}
            className="h-10 px-gutter-sm rounded border border-border"
          >
            <option>Apartment</option>
            <option>Villa</option>
            <option>Penthouse</option>
            <option>Townhouse</option>
          </select>
          <select
            value={formLead.agentId}
            onChange={(e) => setFormLead((f) => ({ ...f, agentId: e.target.value }))}
            className="h-10 px-gutter-sm rounded border border-border"
          >
            <option value="">Unassigned</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <div className="sm:col-span-2 flex justify-end gap-gutter-sm pt-2">
            <button
              type="button"
              onClick={() => setModalMode(null)}
              className="h-10 px-gutter-md rounded border border-border text-label-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-gutter-lg rounded bg-royal-blue text-on-royal-blue text-label-md"
            >
              Save Lead
            </button>
          </div>
        </form>
      </AnimatedModal>
    </AgencyShell>
  );
};
