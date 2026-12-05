import React, { useEffect, useState } from 'react';
import {
  Search,
  UserCheck,
  CheckCircle2,
  Sparkles,
  Repeat,
  Clock,
  Image as ImageIcon,
  Wrench,
} from 'lucide-react';
import Modal from '../../components/Modal';
import { maintenanceService } from '../../services/campusService';
import { MaintenanceBadge } from './MaintenanceBadges';

const STATUS_OPTIONS = ['ALL', 'OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
const PRIORITY_OPTIONS = ['ALL', 'HIGH', 'MEDIUM', 'LOW'];

const ComplaintTrackerSection = ({
  complaints,
  technicians,
  currentUser,
  canManage,
  selectedComplaintId,
  onClearSelectedComplaint,
  onRefresh,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [scopeFilter, setScopeFilter] = useState('ALL'); // ALL, MINE, ASSIGNED_TO_ME

  const [detailComplaint, setDetailComplaint] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [assigneeId, setAssigneeId] = useState('');
  const [newStatus, setNewStatus] = useState('IN_PROGRESS');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [assetCondition, setAssetCondition] = useState('GOOD');
  const [saving, setSaving] = useState(false);

  const openDetailModal = async (complaintId) => {
    setLoadingDetail(true);
    try {
      const detail = await maintenanceService.getComplaintDetail(complaintId);
      setDetailComplaint(detail);
      setAssigneeId(detail.assigned_to_id ? String(detail.assigned_to_id) : '');
      setNewStatus(detail.status);
      setResolutionNotes(detail.resolution_notes || '');
      setAssetCondition(detail.asset?.condition || 'GOOD');
    } catch (err) {
      onNotify?.('Failed to load complaint details.', 'error');
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    if (selectedComplaintId) {
      openDetailModal(selectedComplaintId);
      onClearSelectedComplaint?.();
    }
  }, [selectedComplaintId]);

  const filtered = complaints.filter((c) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      c.ticket_code.toLowerCase().includes(q) ||
      c.title.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      (c.asset?.name || '').toLowerCase().includes(q) ||
      (c.asset?.asset_code || '').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
    const matchesPriority = priorityFilter === 'ALL' || c.priority === priorityFilter;
    const matchesScope =
      scopeFilter === 'ALL' ||
      (scopeFilter === 'MINE' && c.reported_by_id === currentUser?.id) ||
      (scopeFilter === 'ASSIGNED_TO_ME' && c.assigned_to_id === currentUser?.id);
    return matchesSearch && matchesStatus && matchesPriority && matchesScope;
  });

  const handleAssign = async () => {
    if (!detailComplaint || !assigneeId) return;
    setSaving(true);
    try {
      await maintenanceService.assignComplaint(detailComplaint.id, {
        assigned_to_id: Number(assigneeId),
      });
      onNotify?.(`Ticket ${detailComplaint.ticket_code} assigned.`);
      await openDetailModal(detailComplaint.id);
      onRefresh();
    } catch (err) {
      onNotify?.(err.response?.data?.detail || 'Could not assign technician.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusSave = async (overrideStatus = null) => {
    if (!detailComplaint) return;
    const targetStatus = overrideStatus || newStatus;
    setSaving(true);
    try {
      await maintenanceService.updateComplaintStatus(detailComplaint.id, {
        status: targetStatus,
        resolution_notes: resolutionNotes,
        asset_condition: targetStatus === 'RESOLVED' || targetStatus === 'CLOSED' ? assetCondition : undefined,
      });
      onNotify?.(`Ticket ${detailComplaint.ticket_code} updated to ${targetStatus.replace('_', ' ')}.`);
      await openDetailModal(detailComplaint.id);
      onRefresh();
    } catch (err) {
      onNotify?.(err.response?.data?.detail || 'Could not update complaint status.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Filters & Search Toolbar */}
      <div className="glass-panel p-4 rounded-2xl space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search complaint ID, asset name, or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by complaint status"
              className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st === 'ALL' ? 'All Statuses' : st.replace(/_/g, ' ')}
                </option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Filter by priority"
              className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              {PRIORITY_OPTIONS.map((pr) => (
                <option key={pr} value={pr}>
                  {pr === 'ALL' ? 'All Priorities' : `${pr} Priority`}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl">
              {[
                { key: 'ALL', label: 'All Tickets' },
                { key: 'MINE', label: 'My Reports' },
                ...(canManage ? [{ key: 'ASSIGNED_TO_ME', label: 'Assigned to Me' }] : []),
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setScopeFilter(tab.key)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    scopeFilter === tab.key
                      ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-300 shadow-sm'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Complaint Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/90 dark:bg-slate-900/90 text-slate-500 dark:text-slate-400 uppercase font-bold text-[11px] border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Complaint ID</th>
                <th className="py-3.5 px-4">Asset Name</th>
                <th className="py-3.5 px-4">Issue Description</th>
                <th className="py-3.5 px-4">Priority</th>
                <th className="py-3.5 px-4">Reported Date</th>
                <th className="py-3.5 px-4">Assigned Technician</th>
                <th className="py-3.5 px-4">Current Status</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No maintenance complaints match the selected filters.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => openDetailModal(c.id)}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {c.ticket_code}
                      </div>
                      {c.ai_repeated_issue && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-600 dark:text-rose-400 mt-0.5">
                          <Repeat className="w-3 h-3" /> Repeated
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800 dark:text-slate-100">
                        {c.asset?.name || c.category}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {c.asset?.asset_code ? `${c.asset.asset_code} • ` : ''}
                        {c.location_snapshot || c.asset?.location}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="font-semibold text-slate-800 dark:text-slate-100 line-clamp-1">
                        {c.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                        {c.description}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <MaintenanceBadge value={c.priority} kind="priority" />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-500 dark:text-slate-400">
                      {new Date(c.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4">
                      {c.assignee ? (
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          {c.assignee.full_name}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <MaintenanceBadge value={c.status} kind="status" />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDetailModal(c.id);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-300 font-semibold text-[11px]"
                      >
                        {canManage ? 'Manage' : 'Track'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Complaint Detail & Resolution Modal */}
      <Modal
        isOpen={Boolean(detailComplaint) || loadingDetail}
        onClose={() => setDetailComplaint(null)}
        title={detailComplaint ? `Ticket ${detailComplaint.ticket_code}` : 'Loading Ticket...'}
        maxWidth="max-w-3xl"
      >
        {loadingDetail && !detailComplaint ? (
          <div className="py-10 text-center text-xs text-slate-400">Loading complaint details...</div>
        ) : detailComplaint ? (
          <div className="space-y-5">
            {/* Top Metadata */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <MaintenanceBadge value={detailComplaint.priority} kind="priority" />
                <MaintenanceBadge value={detailComplaint.status} kind="status" />
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold">
                  {detailComplaint.category}
                </span>
                {detailComplaint.ai_repeated_issue && (
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-300 text-[11px] font-semibold">
                    AI Repeated Issue ({detailComplaint.ai_repeat_count}x)
                  </span>
                )}
              </div>
              <span className="text-[11px] text-slate-400 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                Reported {new Date(detailComplaint.created_at).toLocaleString()}
              </span>
            </div>

            {/* Problem Description & Photo */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2">
              <h4 className="text-base font-bold text-slate-900 dark:text-white">
                {detailComplaint.title}
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {detailComplaint.description}
              </p>
              <div className="pt-2 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap gap-4">
                <span>
                  <strong>Asset:</strong> {detailComplaint.asset ? `${detailComplaint.asset.name} (${detailComplaint.asset.asset_code})` : 'General Facility'}
                </span>
                <span>
                  <strong>Location:</strong> {detailComplaint.location_snapshot || detailComplaint.asset?.location}
                </span>
                <span>
                  <strong>Reporter:</strong> {detailComplaint.reporter?.full_name || 'Campus User'}
                </span>
              </div>

              {detailComplaint.image_url && (
                <div className="pt-2">
                  <div className="text-[11px] font-semibold text-slate-500 mb-1 flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5" /> Attached Photo
                  </div>
                  <img
                    src={detailComplaint.image_url}
                    alt="Reported fault"
                    className="max-h-56 rounded-xl border border-slate-200 dark:border-slate-700 object-contain"
                  />
                </div>
              )}
            </div>

            {/* AI Summary */}
            {detailComplaint.ai_analysis_summary && (
              <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-500/20 space-y-2 text-xs">
                <p className="font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> AI Diagnostic Summary
                </p>
                <p className="text-slate-700 dark:text-slate-200">{detailComplaint.ai_analysis_summary}</p>
                {detailComplaint.ai_suggested_actions?.length > 0 && (
                  <ul className="list-disc list-inside text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5 pt-1">
                    {detailComplaint.ai_suggested_actions.map((act, idx) => (
                      <li key={idx}>{act}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Resolution Notes Display */}
            {detailComplaint.resolution_notes && !canManage && (
              <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-xs">
                <p className="font-bold text-emerald-700 dark:text-emerald-300 mb-1 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Resolution Notes
                </p>
                <p className="text-slate-700 dark:text-slate-200">{detailComplaint.resolution_notes}</p>
              </div>
            )}

            {/* Technician & Admin Controls */}
            {canManage && (
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5 text-indigo-500" />
                  Technician & Admin Workflow
                </h4>

                {/* Assign Technician */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={assigneeId}
                    onChange={(e) => setAssigneeId(e.target.value)}
                    className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  >
                    <option value="">Select Technician to Assign...</option>
                    {technicians.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.full_name} ({t.role})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!assigneeId || saving}
                    onClick={handleAssign}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 dark:bg-slate-700 hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-semibold disabled:opacity-50"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    Assign Complaint
                  </button>
                </div>

                {/* Status & Resolution Notes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold mb-1">Update Status</label>
                    <select
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    >
                      {STATUS_OPTIONS.filter((s) => s !== 'ALL').map((st) => (
                        <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                      ))}
                    </select>
                  </div>
                  {detailComplaint.asset && (
                    <div>
                      <label className="block text-[11px] font-semibold mb-1">Post-Service Asset Condition</label>
                      <select
                        value={assetCondition}
                        onChange={(e) => setAssetCondition(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                      >
                        {['EXCELLENT', 'GOOD', 'FAIR', 'NEEDS_REPAIR', 'CRITICAL'].map((cond) => (
                          <option key={cond} value={cond}>{cond.replace(/_/g, ' ')}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold mb-1">Resolution / Technician Notes</label>
                  <textarea
                    rows={2}
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                    placeholder="Document root cause, parts replaced, or repair verification..."
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                  />
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleStatusSave()}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    Save Status & Notes
                  </button>
                  {detailComplaint.status !== 'RESOLVED' && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleStatusSave('RESOLVED')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Mark as Resolved
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Audit History */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Complaint Activity Timeline
              </h4>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {detailComplaint.history_logs?.map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs flex items-start justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-100">{log.summary}</p>
                      {log.details && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{log.details}</p>}
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
};

export default ComplaintTrackerSection;
