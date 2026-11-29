import React, { useState, useEffect } from 'react';
import { X, CheckCircle, Clock, AlertTriangle, ShieldCheck } from 'lucide-react';
import { maintenanceService } from '../../services/campusService';

const ComplaintStatusModal = ({ isOpen, onClose, complaint, onUpdated }) => {
  const [formData, setFormData] = useState({
    status: 'IN_PROGRESS',
    assigned_to: '',
    priority: 'MEDIUM',
    repair_notes: '',
    resolution_details: '',
    downtime_hours: 0
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (complaint) {
      setFormData({
        status: complaint.status || 'IN_PROGRESS',
        assigned_to: complaint.assigned_to || '',
        priority: complaint.priority || 'MEDIUM',
        repair_notes: complaint.repair_notes || '',
        resolution_details: complaint.resolution_details || '',
        downtime_hours: complaint.downtime_hours || 0
      });
    }
  }, [complaint]);

  if (!isOpen || !complaint) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await maintenanceService.updateComplaintStatus(complaint.ticket_id, formData);
      onUpdated();
      onClose();
    } catch (err) {
      console.error("Error updating complaint:", err);
      setError(err.response?.data?.detail || "Failed to update complaint status.");
    } finally {
      setLoading(false);
    }
  };

  const isResolvedOrClosed = formData.status === 'RESOLVED' || formData.status === 'CLOSED';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Update Complaint Status</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Ticket: {complaint.ticket_id}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium">
              {error}
            </div>
          )}

          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Complaint Title</span>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{complaint.title}</p>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Reported by {complaint.reporter_name} ({complaint.reporter_role})
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Ticket Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="mt-1 w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="SUBMITTED">SUBMITTED (Pending Triage)</option>
                <option value="ASSIGNED">ASSIGNED (Technician Designated)</option>
                <option value="IN_PROGRESS">IN_PROGRESS (Under Repair)</option>
                <option value="ON_HOLD">ON_HOLD (Awaiting Parts/Access)</option>
                <option value="RESOLVED">RESOLVED (Fixed & Tested)</option>
                <option value="CLOSED">CLOSED (Verified by Facility)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Priority
              </label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                className="mt-1 w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Assigned Technician / Vendor
            </label>
            <input
              type="text"
              placeholder="e.g. Suresh Patil (HVAC Tech Lead)"
              value={formData.assigned_to}
              onChange={(e) => setFormData({ ...formData, assigned_to: e.target.value })}
              className="mt-1 w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Repair & Inspection Notes
            </label>
            <textarea
              rows={2}
              placeholder="Add technician diagnostic remarks, parts required, or schedule updates..."
              value={formData.repair_notes}
              onChange={(e) => setFormData({ ...formData, repair_notes: e.target.value })}
              className="mt-1 w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {isResolvedOrClosed && (
            <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 space-y-3">
              <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider block">
                Resolution Details
              </span>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  What was done to resolve the issue?
                </label>
                <textarea
                  rows={2}
                  required={isResolvedOrClosed}
                  placeholder="e.g. Cleared clogged drain line, replaced thermal fuse, verified cooling."
                  value={formData.resolution_details}
                  onChange={(e) => setFormData({ ...formData, resolution_details: e.target.value })}
                  className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Equipment Downtime (Hours)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={formData.downtime_hours}
                  onChange={(e) => setFormData({ ...formData, downtime_hours: parseFloat(e.target.value) || 0 })}
                  className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
                />
              </div>
            </div>
          )}

          <div className="pt-3 flex justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm shadow-indigo-200 dark:shadow-none disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Update Ticket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ComplaintStatusModal;
