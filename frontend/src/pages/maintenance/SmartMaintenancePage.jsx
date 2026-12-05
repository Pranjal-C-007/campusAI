import React, { useCallback, useEffect, useState } from 'react';
import {
  Wrench,
  LayoutGrid,
  QrCode,
  Sparkles,
  ClipboardList,
  BarChart3,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { maintenanceService } from '../../services/campusService';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import OverviewSection from './OverviewSection';
import AssetsSection from './AssetsSection';
import ReportComplaintSection from './ReportComplaintSection';
import ComplaintTrackerSection from './ComplaintTrackerSection';
import AnalyticsTrendsSection from './AnalyticsTrendsSection';

const SECTIONS = [
  { id: 'overview', label: 'Dashboard Overview', icon: LayoutGrid },
  { id: 'assets', label: 'Assets & QR Codes', icon: QrCode },
  { id: 'report', label: 'Report Complaint (with AI)', icon: Sparkles },
  { id: 'tracker', label: 'Complaint Tracker', icon: ClipboardList },
  { id: 'analytics', label: 'AI Analytics & Trends', icon: BarChart3 },
];

const SmartMaintenancePage = () => {
  const { user } = useAuth();
  const role = user?.role || 'STUDENT';
  const isAdmin = role === 'ADMIN';
  const canManage = role === 'ADMIN' || role === 'TECHNICIAN';

  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [dashboard, setDashboard] = useState(null);
  const [assets, setAssets] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [technicians, setTechnicians] = useState([]);

  const [preselectedAsset, setPreselectedAsset] = useState(null);
  const [selectedComplaintId, setSelectedComplaintId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  const fetchAllData = useCallback(async () => {
    try {
      const [dashData, assetData, complaintData, analyticsData, techData] = await Promise.all([
        maintenanceService.getDashboard(),
        maintenanceService.getAssets(),
        maintenanceService.getComplaints(),
        maintenanceService.getAnalytics(),
        maintenanceService.getTechnicians().catch(() => []),
      ]);
      setDashboard(dashData);
      setAssets(assetData);
      setComplaints(complaintData);
      setAnalytics(analyticsData);
      setTechnicians(techData);
    } catch (err) {
      console.error('Failed to load Smart Maintenance data:', err);
      showToast('Unable to load maintenance data from server.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const handleOpenComplaintFromOverview = (complaint) => {
    setSelectedComplaintId(complaint.id);
    setActiveTab('tracker');
  };

  const handleReportForAsset = (asset) => {
    setPreselectedAsset(asset);
    setActiveTab('report');
  };

  const handleCompletePreventive = async (scheduleId) => {
    try {
      await maintenanceService.completePreventive(scheduleId);
      showToast('Preventive maintenance marked as completed and logged in asset history.');
      fetchAllData();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Failed to complete preventive task.', 'error');
    }
  };

  const handleScheduleRecommended = async (rec) => {
    try {
      const due = new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0];
      await maintenanceService.schedulePreventive(rec.asset_id, {
        title: `AI Recommended: ${rec.recommended_action.slice(0, 120)}`,
        maintenance_type: 'PREVENTIVE',
        scheduled_date: `${due}T10:00:00`,
      });
      showToast(`Preventive check scheduled for ${rec.asset_code}.`);
      fetchAllData();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Could not schedule preventive check.', 'error');
    }
  };

  if (loading) {
    return <LoadingSkeleton count={4} />;
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 text-indigo-600 dark:text-indigo-300 text-xs font-semibold mb-2">
            <Wrench className="w-3.5 h-3.5" />
            Smart Campus Maintenance Management System
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Smart Maintenance
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Track campus assets with QR codes, submit AI-triaged repair tickets, monitor repairs, and predict equipment risks.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <span className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
            Role: <strong className="text-indigo-600 dark:text-indigo-400">{role}</strong>
          </span>
          <button
            type="button"
            onClick={() => setActiveTab('report')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            Report Issue
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {toast && (
        <div
          className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-xs font-medium ${
            toast.type === 'error'
              ? 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300'
              : 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          <span className="flex items-center gap-2">
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            {toast.message}
          </span>
          <button type="button" onClick={() => setToast(null)} className="p-1 rounded-lg hover:bg-black/5">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Five Navigation Sections */}
      <div className="glass-panel p-1.5 rounded-2xl overflow-x-auto">
        <div className="flex items-center gap-1.5 min-w-max">
          {SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const isActive = activeTab === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveTab(sec.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 whitespace-nowrap ${
                  isActive
                    ? 'bg-[#ede9fe] text-[#5b50e6] dark:bg-indigo-950/70 dark:text-indigo-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{sec.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Section View */}
      {activeTab === 'overview' && (
        <OverviewSection
          dashboard={dashboard}
          canManage={canManage}
          onOpenComplaint={handleOpenComplaintFromOverview}
          onCompletePreventive={handleCompletePreventive}
          onNavigateTab={setActiveTab}
        />
      )}

      {activeTab === 'assets' && (
        <AssetsSection
          assets={assets}
          isAdmin={isAdmin}
          canManage={canManage}
          technicians={technicians}
          onRefresh={fetchAllData}
          onReportForAsset={handleReportForAsset}
          onNotify={showToast}
        />
      )}

      {activeTab === 'report' && (
        <ReportComplaintSection
          assets={assets}
          preselectedAsset={preselectedAsset}
          onClearPreselected={() => setPreselectedAsset(null)}
          onComplaintSubmitted={() => {
            fetchAllData();
            setActiveTab('tracker');
          }}
          onNotify={showToast}
        />
      )}

      {activeTab === 'tracker' && (
        <ComplaintTrackerSection
          complaints={complaints}
          technicians={technicians}
          currentUser={user}
          canManage={canManage}
          selectedComplaintId={selectedComplaintId}
          onClearSelectedComplaint={() => setSelectedComplaintId(null)}
          onRefresh={fetchAllData}
          onNotify={showToast}
        />
      )}

      {activeTab === 'analytics' && (
        <AnalyticsTrendsSection
          analytics={analytics}
          canManage={canManage}
          onScheduleRecommended={handleScheduleRecommended}
        />
      )}
    </div>
  );
};

export default SmartMaintenancePage;
