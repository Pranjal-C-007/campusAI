import React, { useState, useEffect } from 'react';
import {
  X,
  Wrench,
  Clock,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  PlusCircle,
  FileText,
  Activity,
  UserCheck
} from 'lucide-react';
import { maintenanceService } from '../../services/campusService';
import StatusBadge from '../../components/StatusBadge';

const AssetHistoryModal = ({ isOpen, onClose, assetId, onLogAdded }) => {
  const [assetDetail, setAssetDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showLogForm, setShowLogForm] = useState(false);
  const [submittingLog, setSubmittingLog] = useState(false);
  const [activeTab, setActiveTab] = useState('complaints'); // complaints or logs

  const [logFormData, setLogFormData] = useState({
    service_type: 'PREVENTIVE',
    technician: '',
    findings: '',
    actions_taken: '',
    condition_after: 'GOOD',
    next_scheduled_date: ''
  });

  const fetchDetail = async () => {
    if (!assetId) return;
    setLoading(true);
    try {
      const data = await maintenanceService.getAssetById(assetId);
      setAssetDetail(data);
      if (data.condition) {
        setLogFormData(prev => ({ ...prev, condition_after: data.condition }));
      }
    } catch (err) {
      console.error("Error fetching asset details:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && assetId) {
      fetchDetail();
      setShowLogForm(false);
    }
  }, [isOpen, assetId]);

  if (!isOpen) return null;

  const handleLogSubmit = async (e) => {
    e.preventDefault();
    if (!logFormData.findings || !logFormData.actions_taken) return;
    setSubmittingLog(true);
    try {
      await maintenanceService.addMaintenanceLog(assetId, logFormData);
      setShowLogForm(false);
      setLogFormData({
        service_type: 'PREVENTIVE',
        technician: '',
        findings: '',
        actions_taken: '',
        condition_after: 'GOOD',
        next_scheduled_date: ''
      });
      fetchDetail();
      if (onLogAdded) onLogAdded();
    } catch (err) {
      console.error("Error adding maintenance log:", err);
      alert("Failed to submit service log.");
    } finally {
      setSubmittingLog(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-slate-900 dark:text-white text-lg">
                  {loading ? 'Loading Asset...' : assetDetail?.name}
                </span>
                {assetDetail && (
                  <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {assetDetail.asset_id}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {assetDetail ? `${assetDetail.building} • ${assetDetail.room_number} • Dept: ${assetDetail.department}` : 'Fetching maintenance records...'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="py-12 text-center text-slate-400 text-sm">
              Loading asset history and records...
            </div>
          ) : assetDetail ? (
            <>
              {/* Asset Snapshot Card */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Category</span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1 block">
                    {assetDetail.category}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Current Condition</span>
                  <span className={`text-xs font-bold mt-1 inline-block ${
                    assetDetail.condition === 'EXCELLENT' ? 'text-emerald-600 dark:text-emerald-400' :
                    assetDetail.condition === 'GOOD' ? 'text-blue-600 dark:text-blue-400' :
                    assetDetail.condition === 'FAIR' ? 'text-amber-600 dark:text-amber-400' :
                    'text-rose-600 dark:text-rose-400'
                  }`}>
                    {assetDetail.condition}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Last Serviced</span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-1 block">
                    {assetDetail.last_serviced_date || 'N/A'}
                  </span>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Next Inspection</span>
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 mt-1 block">
                    {assetDetail.next_maintenance_date || 'Schedule Pending'}
                  </span>
                </div>
              </div>

              {/* Tabs & Log Service Button */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveTab('complaints')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      activeTab === 'complaints'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    Complaints & Repairs ({assetDetail.complaints?.length || 0})
                  </button>
                  <button
                    onClick={() => setActiveTab('logs')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      activeTab === 'logs'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    Preventive Logs ({assetDetail.logs?.length || 0})
                  </button>
                </div>
                <button
                  onClick={() => setShowLogForm(!showLogForm)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-all"
                >
                  <PlusCircle className="w-3.5 h-3.5 text-indigo-600" />
                  {showLogForm ? 'Cancel Log' : 'Log Routine Service'}
                </button>
              </div>

              {/* Log Routine Service Form */}
              {showLogForm && (
                <form onSubmit={handleLogSubmit} className="p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40 space-y-3">
                  <h4 className="text-xs font-bold text-indigo-900 dark:text-indigo-300 uppercase tracking-wider">
                    Log Maintenance / Inspection
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Service Type</label>
                      <select
                        value={logFormData.service_type}
                        onChange={(e) => setLogFormData({ ...logFormData, service_type: e.target.value })}
                        className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
                      >
                        <option value="PREVENTIVE">Preventive Maintenance</option>
                        <option value="INSPECTION">Routine Inspection</option>
                        <option value="CORRECTIVE">Corrective Repair</option>
                        <option value="CALIBRATION">Calibration</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Technician</label>
                      <input
                        type="text"
                        placeholder="e.g. Ramesh Patil (HVAC)"
                        value={logFormData.technician}
                        onChange={(e) => setLogFormData({ ...logFormData, technician: e.target.value })}
                        className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Condition After</label>
                      <select
                        value={logFormData.condition_after}
                        onChange={(e) => setLogFormData({ ...logFormData, condition_after: e.target.value })}
                        className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
                      >
                        <option value="EXCELLENT">EXCELLENT</option>
                        <option value="GOOD">GOOD</option>
                        <option value="FAIR">FAIR</option>
                        <option value="POOR">POOR</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Findings & Observations</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Coil cleaned, pressure normal, no vibration detected"
                      value={logFormData.findings}
                      onChange={(e) => setLogFormData({ ...logFormData, findings: e.target.value })}
                      className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Actions Taken & Parts Serviced</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Chemical wash performed, filter replaced, calibrated"
                      value={logFormData.actions_taken}
                      onChange={(e) => setLogFormData({ ...logFormData, actions_taken: e.target.value })}
                      className="mt-1 w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowLogForm(false)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingLog}
                      className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold shadow-sm hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {submittingLog ? 'Saving...' : 'Save Log'}
                    </button>
                  </div>
                </form>
              )}

              {/* Tab: Complaints List */}
              {activeTab === 'complaints' && (
                <div className="space-y-3">
                  {!assetDetail.complaints || assetDetail.complaints.length === 0 ? (
                    <div className="py-8 text-center text-slate-400 text-xs bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
                      No complaints reported for this asset. Clean operational track record!
                    </div>
                  ) : (
                    assetDetail.complaints.map((c) => (
                      <div
                        key={c.id}
                        className="p-4 rounded-2xl bg-white dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/60 shadow-sm space-y-2"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs text-indigo-600 dark:text-indigo-400">
                                {c.ticket_id}
                              </span>
                              <StatusBadge status={c.status} />
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                c.priority === 'CRITICAL' ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' :
                                c.priority === 'HIGH' ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' :
                                'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              }`}>
                                {c.priority} PRIORITY
                              </span>
                            </div>
                            <h5 className="font-semibold text-sm text-slate-900 dark:text-white mt-1">
                              {c.title}
                            </h5>
                          </div>
                          <span className="text-[11px] text-slate-400 shrink-0">
                            {new Date(c.created_at).toLocaleDateString()}
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {c.description}
                        </p>

                        {c.assigned_to && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 pt-1">
                            <UserCheck className="w-3.5 h-3.5 text-indigo-500" />
                            <span>Assigned: <strong>{c.assigned_to}</strong></span>
                          </div>
                        )}

                        {c.repair_notes && (
                          <div className="text-xs bg-slate-50 dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                            <strong>Technician Notes:</strong> {c.repair_notes}
                          </div>
                        )}

                        {c.resolution_details && (
                          <div className="text-xs bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300">
                            <strong>Resolution:</strong> {c.resolution_details}
                            {c.downtime_hours > 0 && ` (Downtime: ${c.downtime_hours} hrs)`}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab: Maintenance Logs */}
              {activeTab === 'logs' && (
                <div className="space-y-3">
                  {!assetDetail.logs || assetDetail.logs.length === 0 ? (
                    <div className="py-8 text-center text-slate-400 text-xs bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
                      No routine inspection logs recorded yet.
                    </div>
                  ) : (
                    assetDetail.logs.map((log) => (
                      <div
                        key={log.id}
                        className="p-4 rounded-2xl bg-white dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/60 shadow-sm space-y-2"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                              {log.service_type}
                            </span>
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              By {log.technician}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {new Date(log.serviced_at).toLocaleDateString()}
                          </span>
                        </div>

                        <p className="text-xs text-slate-700 dark:text-slate-300">
                          <strong>Findings:</strong> {log.findings}
                        </p>
                        <p className="text-xs text-slate-700 dark:text-slate-300">
                          <strong>Actions Taken:</strong> {log.actions_taken}
                        </p>

                        <div className="flex items-center gap-4 pt-1 text-[11px] text-slate-500">
                          <span>Condition After: <strong>{log.condition_after}</strong></span>
                          {log.next_scheduled_date && (
                            <span>Next Scheduled: <strong>{log.next_scheduled_date}</strong></span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="py-8 text-center text-rose-500 text-xs">
              Asset not found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AssetHistoryModal;
