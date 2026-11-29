import React, { useState, useEffect } from 'react';
import { X, History, Clock, User, CheckCircle2 } from 'lucide-react';
import { maintenanceService } from '../../services/campusService';
import StatusBadge from '../../components/StatusBadge';

const AuditHistoryModal = ({ isOpen, onClose, ticketId }) => {
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen && ticketId) {
      setLoading(true);
      maintenanceService.getComplaintByTicket(ticketId)
        .then(data => setComplaint(data))
        .catch(err => console.error("Error loading complaint history:", err))
        .finally(() => setLoading(false));
    }
  }, [isOpen, ticketId]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-lg max-h-[85vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Ticket Audit Trail</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{ticketId}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {loading ? (
            <div className="py-8 text-center text-xs text-slate-400">Loading audit history...</div>
          ) : complaint ? (
            <>
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 mb-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-xs text-slate-900 dark:text-white">{complaint.title}</span>
                  <StatusBadge status={complaint.status} />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Category: {complaint.category} • Priority: {complaint.priority}
                  {complaint.asset && ` • Asset: ${complaint.asset.name} (${complaint.asset.asset_id})`}
                </p>
              </div>

              <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
                {complaint.status_history && complaint.status_history.length > 0 ? (
                  complaint.status_history.map((hist, idx) => (
                    <div key={hist.id} className="relative group">
                      <div className="absolute -left-6 top-1 w-5 h-5 rounded-full bg-white dark:bg-slate-900 border-2 border-indigo-600 flex items-center justify-center">
                        <div className="w-1.5 h-1.5 rounded-full bg-indigo-600"></div>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={hist.new_status} />
                          <span className="text-[11px] text-slate-400">
                            {new Date(hist.created_at).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-1">
                          Updated by {hist.changed_by}
                        </p>
                        {hist.note && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 bg-slate-50 dark:bg-slate-800/50 p-2 rounded-xl border border-slate-100 dark:border-slate-800">
                            {hist.note}
                          </p>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-xs text-slate-400">No status changes recorded.</div>
                )}
              </div>
            </>
          ) : (
            <div className="text-xs text-rose-500 text-center">Ticket record not found.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuditHistoryModal;
