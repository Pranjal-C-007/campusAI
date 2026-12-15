import React, { useState, useEffect } from 'react';
import {
  Wrench,
  QrCode,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  Filter,
  Activity,
  Layers,
  Sparkles,
  BarChart3,
  Calendar,
  Building2,
  DoorOpen,
  Cpu,
  Tv,
  Printer as PrinterIcon,
  Zap,
  Droplets,
  HardHat,
  ArrowRight,
  ShieldCheck,
  Camera,
  History,
  FileCheck,
  ChevronRight,
  HelpCircle,
  ExternalLink
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  CartesianGrid
} from 'recharts';
import { useAuth } from '../../contexts/AuthContext';
import { maintenanceService } from '../../services/campusService';
import DashboardCard from '../../components/DashboardCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingSkeleton from '../../components/LoadingSkeleton';

// Modals
import QRCodeModal from '../maintenance/QRCodeModal';
import AssetHistoryModal from '../maintenance/AssetHistoryModal';
import RegisterAssetModal from '../maintenance/RegisterAssetModal';
import ComplaintStatusModal from '../maintenance/ComplaintStatusModal';
import AuditHistoryModal from '../maintenance/AuditHistoryModal';

const SmartMaintenancePage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'assets', 'report', 'complaints', 'analytics'
  const [loading, setLoading] = useState(true);

  // Data states
  const [analytics, setAnalytics] = useState(null);
  const [assets, setAssets] = useState([]);
  const [complaints, setComplaints] = useState([]);

  // Modals state
  const [selectedAssetForQR, setSelectedAssetForQR] = useState(null);
  const [selectedAssetForHistory, setSelectedAssetForHistory] = useState(null);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [selectedComplaintForStatus, setSelectedComplaintForStatus] = useState(null);
  const [selectedTicketForAudit, setSelectedTicketForAudit] = useState(null);

  // Asset filtering & search
  const [assetSearch, setAssetSearch] = useState('');
  const [assetCategoryFilter, setAssetCategoryFilter] = useState('ALL');
  const [assetBuildingFilter, setAssetBuildingFilter] = useState('ALL');
  const [assetConditionFilter, setAssetConditionFilter] = useState('ALL');

  // Complaint filtering & search
  const [complaintSearch, setComplaintSearch] = useState('');
  const [complaintStatusFilter, setComplaintStatusFilter] = useState('ALL');
  const [complaintPriorityFilter, setComplaintPriorityFilter] = useState('ALL');
  const [myComplaintsOnly, setMyComplaintsOnly] = useState(false);

  // Report Issue Form State
  const [reportFormData, setReportFormData] = useState({
    asset_id: '',
    title: '',
    description: '',
    category: 'HVAC',
    priority: 'MEDIUM',
    image_url: ''
  });
  const [selectedAssetDetails, setSelectedAssetDetails] = useState(null);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiRecommendation, setAiRecommendation] = useState(null);
  const [submittingComplaint, setSubmittingComplaint] = useState(false);
  const [createdTicketInfo, setCreatedTicketInfo] = useState(null);

  // Quick lookup state
  const [quickLookupId, setQuickLookupId] = useState('');
  const [quickLookupError, setQuickLookupError] = useState('');

  // Initial Data Fetch
  const fetchAllData = async () => {
    try {
      const [analyticsData, assetsData, complaintsData] = await Promise.all([
        maintenanceService.getAnalytics().catch(() => null),
        maintenanceService.getAssets().catch(() => []),
        maintenanceService.getComplaints().catch(() => [])
      ]);

      if (analyticsData) setAnalytics(analyticsData);
      if (assetsData) setAssets(assetsData);
      if (complaintsData) setComplaints(complaintsData);
    } catch (err) {
      console.error("Error fetching maintenance data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // When asset_id changes in the report form, lookup asset details
  useEffect(() => {
    if (reportFormData.asset_id && reportFormData.asset_id.trim()) {
      const match = assets.find(
        a => a.asset_id.toUpperCase() === reportFormData.asset_id.trim().toUpperCase()
      );
      if (match) {
        setSelectedAssetDetails(match);
        if (match.category) {
          setReportFormData(prev => ({ ...prev, category: match.category }));
        }
      } else {
        setSelectedAssetDetails(null);
      }
    } else {
      setSelectedAssetDetails(null);
    }
  }, [reportFormData.asset_id, assets]);

  // Handle AI Suggestion
  const handleAiSuggest = async () => {
    if (!reportFormData.title && !reportFormData.description) {
      alert("Please provide at least a title or description before running AI analysis.");
      return;
    }
    setAiAnalyzing(true);
    setAiRecommendation(null);
    try {
      const res = await maintenanceService.aiSuggest({
        title: reportFormData.title,
        description: reportFormData.description,
        asset_id: reportFormData.asset_id || null
      });
      setAiRecommendation(res);
      setReportFormData(prev => ({
        ...prev,
        category: res.suggested_category !== 'OTHER' ? res.suggested_category : prev.category,
        priority: res.suggested_priority
      }));
    } catch (err) {
      console.error("AI Suggestion failed:", err);
    } finally {
      setAiAnalyzing(false);
    }
  };

  // Handle Submit Complaint
  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!reportFormData.title || !reportFormData.description) {
      alert("Please enter title and description.");
      return;
    }
    setSubmittingComplaint(true);
    try {
      const newTicket = await maintenanceService.reportComplaint(reportFormData);
      setCreatedTicketInfo(newTicket);
      // Reset form
      setReportFormData({
        asset_id: '',
        title: '',
        description: '',
        category: 'HVAC',
        priority: 'MEDIUM',
        image_url: ''
      });
      setSelectedAssetDetails(null);
      setAiRecommendation(null);
      fetchAllData();
    } catch (err) {
      console.error("Error reporting complaint:", err);
      alert(err.response?.data?.detail || "Failed to submit maintenance complaint.");
    } finally {
      setSubmittingComplaint(false);
    }
  };

  // Quick Asset ID Lookup (for QR scanning simulation or manual lookup)
  const handleQuickLookup = () => {
    setQuickLookupError('');
    if (!quickLookupId.trim()) return;
    const match = assets.find(
      a => a.asset_id.toUpperCase() === quickLookupId.trim().toUpperCase()
    );
    if (match) {
      setSelectedAssetForHistory(match.asset_id);
      setQuickLookupId('');
    } else {
      setQuickLookupError(`Asset "${quickLookupId.toUpperCase()}" not found in database.`);
    }
  };

  const startReportForAsset = (asset) => {
    setReportFormData(prev => ({
      ...prev,
      asset_id: asset.asset_id,
      category: asset.category
    }));
    setSelectedAssetDetails(asset);
    setActiveTab('report');
  };

  // Filtered Assets
  const filteredAssets = assets.filter(a => {
    const matchesSearch =
      a.asset_id.toLowerCase().includes(assetSearch.toLowerCase()) ||
      a.name.toLowerCase().includes(assetSearch.toLowerCase()) ||
      a.room_number.toLowerCase().includes(assetSearch.toLowerCase()) ||
      a.department.toLowerCase().includes(assetSearch.toLowerCase());
    const matchesCategory = assetCategoryFilter === 'ALL' || a.category === assetCategoryFilter;
    const matchesBuilding = assetBuildingFilter === 'ALL' || a.building === assetBuildingFilter;
    const matchesCondition = assetConditionFilter === 'ALL' || a.condition === assetConditionFilter;
    return matchesSearch && matchesCategory && matchesBuilding && matchesCondition;
  });

  // Filtered Complaints
  const filteredComplaints = complaints.filter(c => {
    const matchesSearch =
      c.ticket_id.toLowerCase().includes(complaintSearch.toLowerCase()) ||
      c.title.toLowerCase().includes(complaintSearch.toLowerCase()) ||
      (c.asset_id && c.asset_id.toLowerCase().includes(complaintSearch.toLowerCase())) ||
      c.reporter_name.toLowerCase().includes(complaintSearch.toLowerCase());
    const matchesStatus = complaintStatusFilter === 'ALL' || c.status === complaintStatusFilter;
    const matchesPriority = complaintPriorityFilter === 'ALL' || c.priority === complaintPriorityFilter;
    const matchesMy = !myComplaintsOnly || c.user_id === user?.id;
    return matchesSearch && matchesStatus && matchesPriority && matchesMy;
  });

  // Category Icon Resolver
  const getCategoryIcon = (cat) => {
    switch (cat?.toUpperCase()) {
      case 'HVAC': return Droplets;
      case 'PROJECTOR': return Tv;
      case 'COMPUTER': return Cpu;
      case 'LAB_EQUIPMENT': return Activity;
      case 'ELECTRICAL': return Zap;
      case 'PRINTER': return PrinterIcon;
      default: return Wrench;
    }
  };

  const CHART_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6', '#06b6d4', '#ec4899'];

  if (loading) return <LoadingSkeleton count={6} />;

  return (
    <div className="space-y-6 pb-14">
      {/* 1. Header Banner */}
      <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-indigo-200 dark:border-indigo-500/20 bg-gradient-to-r from-indigo-50/80 via-white to-indigo-50/40 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/10 via-transparent to-transparent pointer-events-none"></div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-xs font-semibold mb-3">
              <Wrench className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              Smart Campus Maintenance Management System
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Facility Operations & Asset Maintenance
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 max-w-2xl leading-relaxed">
              QR-powered equipment tracking, automated failure detection, proactive preventive maintenance schedules, and rapid incident dispatch.
            </p>
          </div>

          {/* Quick Actions in Header */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setActiveTab('report')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/20"
            >
              <AlertTriangle className="w-4 h-4" />
              Report Issue
            </button>
            <button
              onClick={() => setIsRegisterModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-white text-xs font-bold border border-slate-200 dark:border-slate-700 transition-all shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Register Asset
            </button>
          </div>
        </div>

        {/* Quick QR & Asset ID Lookup Bar */}
        <div className="mt-6 pt-5 border-t border-indigo-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Scan or type Asset ID to view QR, history & condition (e.g. AST-AC-101, AST-PRJ-204)..."
              value={quickLookupId}
              onChange={(e) => {
                setQuickLookupId(e.target.value);
                setQuickLookupError('');
              }}
              onKeyDown={(e) => e.key === 'Enter' && handleQuickLookup()}
              className="w-full pl-10 pr-24 py-2.5 rounded-xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
            />
            <button
              onClick={handleQuickLookup}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold rounded-lg transition-colors"
            >
              Lookup
            </button>
          </div>

          {/* Quick chip examples */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 shrink-0">
            <span className="text-[11px]">Quick Samples:</span>
            {['AST-AC-101', 'AST-PRJ-204', 'AST-EQ-401'].map(id => (
              <button
                key={id}
                onClick={() => setSelectedAssetForHistory(id)}
                className="px-2 py-1 rounded-lg bg-white dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700/80 text-[10px] font-mono text-indigo-600 dark:text-indigo-300 hover:text-indigo-800 dark:hover:text-white transition-colors"
              >
                {id}
              </button>
            ))}
          </div>
        </div>
        {quickLookupError && (
          <p className="text-xs text-rose-600 dark:text-rose-400 mt-2 font-medium">{quickLookupError}</p>
        )}
      </div>

      {/* 2. Top Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none border-b border-slate-200 dark:border-slate-800">
        {[
          { id: 'overview', label: 'Dashboard Overview', icon: Layers },
          { id: 'assets', label: `Assets & QR Codes (${assets.length})`, icon: QrCode },
          { id: 'report', label: 'Report Complaint (with AI)', icon: AlertTriangle },
          { id: 'complaints', label: `Complaint Tracker (${complaints.length})`, icon: FileCheck },
          { id: 'analytics', label: 'AI Analytics & Trends', icon: BarChart3 }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200 dark:shadow-none'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* =========================================================================
          TAB 1: DASHBOARD OVERVIEW
      ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6 animate-fadeIn">
          {/* 6 Metric Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
            <DashboardCard
              title="Total Assets"
              value={analytics?.total_assets || assets.length}
              subtitle="Audited campus devices"
              icon={Cpu}
              color="indigo"
            />
            <DashboardCard
              title="Open Complaints"
              value={analytics?.open_complaints || 0}
              subtitle="Pending assignment"
              icon={AlertTriangle}
              color="amber"
            />
            <DashboardCard
              title="In Progress"
              value={analytics?.in_progress_complaints || 0}
              subtitle="Technician dispatched"
              icon={Wrench}
              color="cyan"
            />
            <DashboardCard
              title="Resolved Tickets"
              value={analytics?.resolved_complaints || 0}
              subtitle="Operational & tested"
              icon={CheckCircle2}
              color="emerald"
            />
            <DashboardCard
              title="High Priority"
              value={analytics?.high_priority_issues || 0}
              subtitle="Urgent action needed"
              icon={Clock}
              color="rose"
            />
            <DashboardCard
              title="Preventive Due"
              value={analytics?.preventive_due || 0}
              subtitle="Within 14d or overdue"
              icon={Calendar}
              color="amber"
            />
          </div>

          {/* Alert: Recurring Failures Banner */}
          {analytics?.recurring_failures && analytics.recurring_failures.length > 0 && (
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-amber-500/10 border border-amber-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wider">
                    AI Anomaly Alert • Recurring Failure Pattern Detected
                  </h4>
                  <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">
                    <strong>{analytics.recurring_failures[0].name} ({analytics.recurring_failures[0].asset_id})</strong> in {analytics.recurring_failures[0].location} has failed <strong>{analytics.recurring_failures[0].failure_count} times</strong>. {analytics.recurring_failures[0].ai_insight}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedAssetForHistory(analytics.recurring_failures[0].asset_id)}
                className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0 transition-colors shadow-sm"
              >
                Inspect Asset Logs
              </button>
            </div>
          )}

          {/* Two-Column Layout: Recent Complaints + Asset Condition */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Recent Complaints (2 cols) */}
            <div className="lg:col-span-2 glass-panel p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Recent Maintenance Incidents
                  </h3>
                  <p className="text-xs text-slate-400">Live ticket queue across departments</p>
                </div>
                <button
                  onClick={() => setActiveTab('complaints')}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
                >
                  View All ({complaints.length}) <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-3">
                {complaints.slice(0, 5).map(c => (
                  <div
                    key={c.id}
                    className="p-4 rounded-2xl bg-white dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/60 hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                          {c.ticket_id}
                        </span>
                        <StatusBadge status={c.status} />
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          c.priority === 'CRITICAL' ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' :
                          c.priority === 'HIGH' ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' :
                          'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}>
                          {c.priority}
                        </span>
                      </div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                        {c.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {c.asset ? `${c.asset.name} (${c.asset.building} - ${c.asset.room_number})` : 'General Campus Issue'}
                        {' • '}Reported by {c.reporter_name}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => setSelectedTicketForAudit(c.ticket_id)}
                        className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] font-semibold transition-colors"
                      >
                        Audit Trail
                      </button>
                      <button
                        onClick={() => setSelectedComplaintForStatus(c)}
                        className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-[11px] font-bold transition-colors"
                      >
                        Update
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Asset Condition & Quick Action (1 col) */}
            <div className="space-y-6">
              {/* Condition breakdown card */}
              <div className="glass-panel p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-4">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Campus Asset Condition
                  </h3>
                  <p className="text-xs text-slate-400">Health evaluation of all registered units</p>
                </div>

                <div className="space-y-3">
                  {[
                    { label: 'EXCELLENT', color: 'bg-emerald-500', count: analytics?.assets_by_condition?.EXCELLENT || 0 },
                    { label: 'GOOD', color: 'bg-blue-500', count: analytics?.assets_by_condition?.GOOD || 0 },
                    { label: 'FAIR', color: 'bg-amber-500', count: analytics?.assets_by_condition?.FAIR || 0 },
                    { label: 'POOR', color: 'bg-rose-500', count: analytics?.assets_by_condition?.POOR || 0 },
                    { label: 'CRITICAL', color: 'bg-red-700', count: analytics?.assets_by_condition?.CRITICAL || 0 }
                  ].map(item => {
                    const total = assets.length || 1;
                    const pct = Math.round((item.count / total) * 100);
                    return (
                      <div key={item.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
                          <span className="text-slate-500">{item.count} assets ({pct}%)</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full ${item.color} rounded-full transition-all duration-500`}
                            style={{ width: `${pct}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  onClick={() => {
                    setActiveTab('assets');
                    setAssetConditionFilter('POOR');
                  }}
                  className="w-full py-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors text-center"
                >
                  View Assets Requiring Attention →
                </button>
              </div>

              {/* Upcoming Preventive Maintenance Card */}
              <div className="glass-panel p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-indigo-500" />
                    Upcoming Maintenance
                  </h3>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 font-bold">
                    {analytics?.upcoming_schedules?.length || 0} Scheduled
                  </span>
                </div>

                <div className="space-y-2.5">
                  {analytics?.upcoming_schedules && analytics.upcoming_schedules.length > 0 ? (
                    analytics.upcoming_schedules.slice(0, 4).map((item, idx) => (
                      <div
                        key={idx}
                        onClick={() => setSelectedAssetForHistory(item.asset_id)}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/20 border border-slate-200/60 dark:border-slate-700/60 cursor-pointer transition-all flex items-center justify-between"
                      >
                        <div className="truncate pr-2">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{item.name}</p>
                          <p className="text-[10px] text-slate-400">{item.asset_id} • {item.building} ({item.room_number})</p>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-1 rounded-lg shrink-0 ${
                          item.is_overdue
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                            : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                        }`}>
                          {item.status_text}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-slate-400 text-center py-4">
                      No upcoming inspections due this week.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: ASSETS & QR CODES
      ========================================================================= */}
      {activeTab === 'assets' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Controls bar */}
          <div className="glass-panel p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search assets by ID, name, room, department..."
                value={assetSearch}
                onChange={(e) => setAssetSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={assetCategoryFilter}
                onChange={(e) => setAssetCategoryFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
              >
                <option value="ALL">All Categories</option>
                <option value="HVAC">HVAC</option>
                <option value="PROJECTOR">Projector</option>
                <option value="COMPUTER">Computer</option>
                <option value="LAB_EQUIPMENT">Lab Equipment</option>
                <option value="PRINTER">Printer</option>
                <option value="ELECTRICAL">Electrical</option>
                <option value="PLUMBING">Plumbing</option>
                <option value="FURNITURE">Furniture</option>
              </select>

              <select
                value={assetBuildingFilter}
                onChange={(e) => setAssetBuildingFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
              >
                <option value="ALL">All Buildings</option>
                <option value="Main Academic Block">Main Academic Block</option>
                <option value="Science & Research Wing">Science & Research Wing</option>
                <option value="Engineering Annex">Engineering Annex</option>
                <option value="Central Library">Central Library</option>
              </select>

              <select
                value={assetConditionFilter}
                onChange={(e) => setAssetConditionFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
              >
                <option value="ALL">All Conditions</option>
                <option value="EXCELLENT">Excellent</option>
                <option value="GOOD">Good</option>
                <option value="FAIR">Fair</option>
                <option value="POOR">Poor</option>
              </select>

              <button
                onClick={() => setIsRegisterModalOpen(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition-colors shadow-sm flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Register Asset
              </button>
            </div>
          </div>

          {/* Asset Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAssets.map(asset => {
              const CategoryIcon = getCategoryIcon(asset.category);
              return (
                <div
                  key={asset.id}
                  className="glass-panel p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-all flex flex-col justify-between space-y-4 shadow-sm"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
                          <CategoryIcon className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 block">
                            {asset.asset_id}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                            {asset.category}
                          </span>
                        </div>
                      </div>

                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        asset.condition === 'EXCELLENT' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' :
                        asset.condition === 'GOOD' ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300' :
                        asset.condition === 'FAIR' ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' :
                        'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                      }`}>
                        {asset.condition}
                      </span>
                    </div>

                    <div>
                      <h4 className="font-extrabold text-sm text-slate-900 dark:text-white leading-snug">
                        {asset.name}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 flex items-center gap-1.5">
                        <DoorOpen className="w-3.5 h-3.5 text-slate-400" />
                        <span>{asset.room_number} • {asset.building}</span>
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Dept: {asset.department}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 space-y-1">
                      <div className="flex justify-between">
                        <span>Last Serviced:</span>
                        <span className="font-semibold text-slate-700 dark:text-slate-300">{asset.last_serviced_date || 'N/A'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Next Maintenance:</span>
                        <span className="font-semibold text-indigo-600 dark:text-indigo-400">{asset.next_maintenance_date || 'N/A'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      onClick={() => setSelectedAssetForQR(asset)}
                      className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
                      title="View & Download QR"
                    >
                      <QrCode className="w-3.5 h-3.5 text-indigo-500" />
                      QR Tag
                    </button>
                    <button
                      onClick={() => setSelectedAssetForHistory(asset.asset_id)}
                      className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
                      title="Maintenance History"
                    >
                      <History className="w-3.5 h-3.5 text-blue-500" />
                      History
                    </button>
                    <button
                      onClick={() => startReportForAsset(asset)}
                      className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900 text-indigo-600 dark:text-indigo-300 text-xs font-bold transition-colors"
                      title="Report Complaint"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Report
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredAssets.length === 0 && (
            <div className="p-12 text-center glass-panel rounded-3xl text-slate-400 text-sm">
              No campus assets match your filter criteria.
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 3: REPORT COMPLAINT (WITH AI & QR PRE-FILL)
      ========================================================================= */}
      {activeTab === 'report' && (
        <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
          {/* Success banner if ticket just generated */}
          {createdTicketInfo && (
            <div className="p-5 rounded-3xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-4">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
                    Complaint Successfully Registered!
                  </span>
                  <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-lg bg-emerald-600 text-white">
                    {createdTicketInfo.ticket_id}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                  {createdTicketInfo.title}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  Your complaint ticket has been dispatched to campus facility dispatch. You can track its live technician status in the Complaint Tracker.
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <button
                    onClick={() => {
                      setCreatedTicketInfo(null);
                      setActiveTab('complaints');
                    }}
                    className="px-4 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-sm"
                  >
                    View in Tracker →
                  </button>
                  <button
                    onClick={() => setCreatedTicketInfo(null)}
                    className="text-xs font-semibold text-slate-500 hover:underline"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Form Card */}
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-semibold mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                AI-Assisted Issue Reporting
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Report Maintenance or Equipment Issue
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                Scan or enter the Asset ID for instant location identification, or file a general campus facility complaint.
              </p>
            </div>

            <form onSubmit={handleReportSubmit} className="space-y-5">
              {/* Asset ID input & lookup */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Asset ID (Optional if General Room Facility)
                  </label>
                  <span className="text-[11px] text-slate-400">
                    e.g. AST-AC-101, AST-PRJ-204, AST-PC-310
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Enter or scan Asset ID (leaves blank for general facility issue)..."
                    value={reportFormData.asset_id}
                    onChange={(e) => setReportFormData({ ...reportFormData, asset_id: e.target.value.toUpperCase() })}
                    className="w-full px-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Detected Asset Information Box */}
                {selectedAssetDetails && (
                  <div className="mt-3 p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                          ✓ Identified Asset: {selectedAssetDetails.name}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-200/80 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 font-bold">
                          {selectedAssetDetails.asset_id}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        Location: {selectedAssetDetails.building} • {selectedAssetDetails.room_number} ({selectedAssetDetails.department})
                      </p>
                    </div>
                    <span className="text-xs font-bold text-slate-500">
                      Condition: {selectedAssetDetails.condition}
                    </span>
                  </div>
                )}
              </div>

              {/* Issue Title */}
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Issue Summary / Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. AC compressor tripping MCB switch, or projector bulb flickering"
                  value={reportFormData.title}
                  onChange={(e) => setReportFormData({ ...reportFormData, title: e.target.value })}
                  className="mt-1 w-full px-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Issue Description & AI Button */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Detailed Description <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleAiSuggest}
                    disabled={aiAnalyzing}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {aiAnalyzing ? 'AI Analyzing Text...' : '✨ AI Suggest Category & Priority'}
                  </button>
                </div>
                <textarea
                  rows={4}
                  required
                  placeholder="Describe what happened, any unusual noises, error codes, temperature drops, electrical sparks, or hazard concerns..."
                  value={reportFormData.description}
                  onChange={(e) => setReportFormData({ ...reportFormData, description: e.target.value })}
                  className="w-full px-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* AI Recommendation Box */}
              {aiRecommendation && (
                <div className="p-4 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 space-y-2 animate-fadeIn">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-indigo-500" />
                      AI Maintenance Analysis Result
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Confidence: {Math.round(aiRecommendation.confidence * 100)}%
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-xs px-2.5 py-1 rounded-lg bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200 font-semibold">
                      Category: {aiRecommendation.suggested_category}
                    </span>
                    <span className="text-xs px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200 font-semibold">
                      Recommended Priority: {aiRecommendation.suggested_priority}
                    </span>
                    {aiRecommendation.is_recurring_issue && (
                      <span className="text-xs px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200 font-semibold">
                        ⚠️ Recurring Failure Detected ({aiRecommendation.past_incident_count} past tickets)
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 italic">
                    Reasoning: "{aiRecommendation.reasoning}"
                  </p>
                  <p className="text-xs text-indigo-700 dark:text-indigo-300 font-semibold">
                    Action: {aiRecommendation.recommended_action}
                  </p>
                </div>
              )}

              {/* Category & Priority Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={reportFormData.category}
                    onChange={(e) => setReportFormData({ ...reportFormData, category: e.target.value })}
                    className="mt-1 w-full px-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="HVAC">HVAC / Cooling / Air Conditioner</option>
                    <option value="PROJECTOR">Projector & AV Display</option>
                    <option value="COMPUTER">Computer / Hardware / Lab Workstation</option>
                    <option value="LAB_EQUIPMENT">Laboratory Equipment</option>
                    <option value="ELECTRICAL">Electrical DB, Wiring, Power Sockets</option>
                    <option value="PLUMBING">Plumbing, Water Tap, Drainage</option>
                    <option value="PRINTER">Printer / Scanner / Xerox</option>
                    <option value="FURNITURE">Classroom / Bench / Door / Lock</option>
                    <option value="OTHER">Other Campus Facility</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Severity / Priority <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={reportFormData.priority}
                    onChange={(e) => setReportFormData({ ...reportFormData, priority: e.target.value })}
                    className="mt-1 w-full px-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="LOW">LOW (Cosmetic / Minor Inconvenience)</option>
                    <option value="MEDIUM">MEDIUM (Degraded Function)</option>
                    <option value="HIGH">HIGH (Classroom Halted / Key Equipment Down)</option>
                    <option value="CRITICAL">CRITICAL (Safety Hazard / Sparks / Flooding)</option>
                  </select>
                </div>
              </div>

              {/* Optional Photo Attachment */}
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-slate-400" />
                  Optional Photo Attachment URL
                </label>
                <input
                  type="url"
                  placeholder="e.g. https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=500"
                  value={reportFormData.image_url}
                  onChange={(e) => setReportFormData({ ...reportFormData, image_url: e.target.value })}
                  className="mt-1 w-full px-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setReportFormData({
                      asset_id: '',
                      title: '',
                      description: '',
                      category: 'HVAC',
                      priority: 'MEDIUM',
                      image_url: ''
                    });
                    setSelectedAssetDetails(null);
                    setAiRecommendation(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Clear Form
                </button>
                <button
                  type="submit"
                  disabled={submittingComplaint}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-200 dark:shadow-none transition-all disabled:opacity-50"
                >
                  {submittingComplaint ? 'Submitting Ticket...' : 'Submit Maintenance Complaint'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: COMPLAINT MANAGEMENT & TRACKER
      ========================================================================= */}
      {activeTab === 'complaints' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Filters & Search */}
          <div className="glass-panel p-4 sm:p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search ticket ID, title, asset ID, reporter..."
                value={complaintSearch}
                onChange={(e) => setComplaintSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={complaintStatusFilter}
                onChange={(e) => setComplaintStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
              >
                <option value="ALL">All Statuses</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="ON_HOLD">On Hold</option>
                <option value="RESOLVED">Resolved</option>
                <option value="CLOSED">Closed</option>
              </select>

              <select
                value={complaintPriorityFilter}
                onChange={(e) => setComplaintPriorityFilter(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white"
              >
                <option value="ALL">All Priorities</option>
                <option value="CRITICAL">Critical</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>

              <button
                onClick={() => setMyComplaintsOnly(!myComplaintsOnly)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  myComplaintsOnly
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800'
                }`}
              >
                {myComplaintsOnly ? '✓ My Tickets Only' : 'My Tickets'}
              </button>
            </div>
          </div>

          {/* Complaints Table/Cards */}
          <div className="space-y-3">
            {filteredComplaints.map(c => (
              <div
                key={c.id}
                className="glass-panel p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-500/40 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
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
                    <span className="text-[10px] font-semibold text-slate-400">
                      • {new Date(c.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {c.title}
                  </h3>

                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    {c.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                    {c.asset && (
                      <button
                        onClick={() => setSelectedAssetForHistory(c.asset.asset_id)}
                        className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                      >
                        Asset: {c.asset.name} ({c.asset.asset_id})
                      </button>
                    )}
                    <span>Reporter: <strong>{c.reporter_name}</strong> ({c.reporter_role})</span>
                    {c.assigned_to && (
                      <span>Assigned Tech: <strong>{c.assigned_to}</strong></span>
                    )}
                    {c.downtime_hours > 0 && (
                      <span className="text-amber-600 dark:text-amber-400 font-bold">
                        Downtime: {c.downtime_hours} hrs
                      </span>
                    )}
                  </div>

                  {c.repair_notes && (
                    <div className="text-xs bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-200/60 dark:border-slate-700/60 text-slate-700 dark:text-slate-300">
                      <strong>Notes:</strong> {c.repair_notes}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  <button
                    onClick={() => setSelectedTicketForAudit(c.ticket_id)}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors"
                  >
                    Audit Trail
                  </button>
                  <button
                    onClick={() => setSelectedComplaintForStatus(c)}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm shadow-indigo-200 dark:shadow-none"
                  >
                    Manage / Update
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filteredComplaints.length === 0 && (
            <div className="p-12 text-center glass-panel rounded-3xl text-slate-400 text-sm">
              No complaint tickets match your search or filter.
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 5: AI ANALYTICS & TRENDS
      ========================================================================= */}
      {activeTab === 'analytics' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Charts Row 1: Category BarChart + Priority PieChart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Category Breakdown */}
            <div className="glass-panel p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Complaints by Equipment Category
                </h3>
                <p className="text-xs text-slate-400">Distribution of incidents across campus hardware</p>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={
                      analytics?.complaints_by_category
                        ? Object.entries(analytics.complaints_by_category).map(([name, count]) => ({ name, count }))
                        : []
                    }
                    margin={{ top: 10, right: 10, left: -20, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-25} textAnchor="end" />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '12px',
                        color: '#fff',
                        fontSize: '12px'
                      }}
                    />
                    <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Priority PieChart */}
            <div className="glass-panel p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Complaints by Severity / Priority
                </h3>
                <p className="text-xs text-slate-400">Triage proportion of logged issues</p>
              </div>

              <div className="h-64 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={
                        analytics?.complaints_by_priority
                          ? Object.entries(analytics.complaints_by_priority).map(([name, value]) => ({ name, value }))
                          : []
                      }
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={85}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {Object.keys(analytics?.complaints_by_priority || {}).map((entry, index) => {
                        const colors = {
                          CRITICAL: '#e11d48',
                          HIGH: '#f59e0b',
                          MEDIUM: '#3b82f6',
                          LOW: '#10b981'
                        };
                        return <Cell key={`cell-${index}`} fill={colors[entry] || '#6366f1'} />;
                      })}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '12px',
                        color: '#fff',
                        fontSize: '12px'
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Charts Row 2: Building Distribution + Monthly Trends */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Complaints by Building */}
            <div className="glass-panel p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Incidents by Campus Building
                </h3>
                <p className="text-xs text-slate-400">Facility load distribution</p>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    layout="vertical"
                    data={
                      analytics?.complaints_by_building
                        ? Object.entries(analytics.complaints_by_building).map(([name, count]) => ({ name, count }))
                        : []
                    }
                    margin={{ top: 10, right: 20, left: 20, bottom: 10 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis type="number" tick={{ fontSize: 10 }} />
                    <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} width={120} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '12px',
                        color: '#fff',
                        fontSize: '12px'
                      }}
                    />
                    <Bar dataKey="count" fill="#10b981" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Monthly Trend Chart */}
            <div className="glass-panel p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 space-y-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Monthly Maintenance Activity & Resolution Trends
                </h3>
                <p className="text-xs text-slate-400">Reported issues vs resolved tickets vs preventive tasks</p>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics?.monthly_trends || []}
                    margin={{ top: 10, right: 10, left: -20, bottom: 10 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '12px',
                        color: '#fff',
                        fontSize: '12px'
                      }}
                    />
                    <Legend />
                    <Bar dataKey="submitted" name="Reported" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="resolved" name="Resolved" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="preventive" name="Preventive" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* AI Insights & Predictive Recommendations */}
          <div className="glass-panel p-6 rounded-3xl border border-indigo-200 dark:border-indigo-500/30 bg-gradient-to-br from-indigo-50/70 via-white to-slate-50 dark:from-indigo-950/20 dark:via-slate-900/40 dark:to-slate-900 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  AI Proactive Maintenance Intelligence Engine
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Data-driven failure clustering and preventive recommendation schedule
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-2">
                <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider block">
                  Recurring Failure Clusters
                </span>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Assets exceeding 2 failure occurrences in 90 days are flagged automatically for component replacements instead of iterative spot patching.
                </p>
                {analytics?.recurring_failures && analytics.recurring_failures.length > 0 ? (
                  <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1.5 pt-1">
                    {analytics.recurring_failures.map((rf, idx) => (
                      <li key={idx} className="flex items-start justify-between">
                        <span>• <strong>{rf.name} ({rf.asset_id})</strong>: {rf.failure_count} logged failures</span>
                        <button
                          onClick={() => setSelectedAssetForHistory(rf.asset_id)}
                          className="text-indigo-600 dark:text-indigo-400 hover:underline text-[11px]"
                        >
                          Details
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400">No severe failure recurrence detected.</p>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-2">
                <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider block">
                  Preventive Maintenance Rule Optimization
                </span>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Based on asset age and operating hours, AC units in seminar halls are recommended for bi-monthly filter jet washing. Laser projector lamp life is monitored at 3,800+ hours.
                </p>
                <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/60 text-xs text-indigo-800 dark:text-indigo-300 font-medium">
                  💡 <strong>Recommendation:</strong> Schedule comprehensive AC compressor capacitor check for Seminar Hall A prior to upcoming semester examination week.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODALS
      ========================================================================= */}
      <QRCodeModal
        isOpen={!!selectedAssetForQR}
        onClose={() => setSelectedAssetForQR(null)}
        asset={selectedAssetForQR}
        onReportForAsset={startReportForAsset}
      />

      <AssetHistoryModal
        isOpen={!!selectedAssetForHistory}
        onClose={() => setSelectedAssetForHistory(null)}
        assetId={selectedAssetForHistory}
        onLogAdded={() => fetchAllData()}
      />

      <RegisterAssetModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onAssetCreated={() => fetchAllData()}
      />

      <ComplaintStatusModal
        isOpen={!!selectedComplaintForStatus}
        onClose={() => setSelectedComplaintForStatus(null)}
        complaint={selectedComplaintForStatus}
        onUpdated={() => fetchAllData()}
      />

      <AuditHistoryModal
        isOpen={!!selectedTicketForAudit}
        onClose={() => setSelectedTicketForAudit(null)}
        ticketId={selectedTicketForAudit}
      />
    </div>
  );
};

export default SmartMaintenancePage;
