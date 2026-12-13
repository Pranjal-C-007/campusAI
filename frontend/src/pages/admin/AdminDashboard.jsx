import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  DoorOpen,
  HelpCircle,
  ShieldAlert,
  Activity,
  Bell,
  Send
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
  Legend
} from 'recharts';
import { adminService, dashboardService } from '../../services/campusService';
import { useNotifications } from '../../contexts/NotificationContext';
import DashboardCard from '../../components/DashboardCard';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import ErrorState from '../../components/ErrorState';
import SendNotificationModal from '../../components/SendNotificationModal';

const AdminDashboard = () => {
  const { notifications, markRead } = useNotifications();
  const [stats, setStats] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sendModalOpen, setSendModalOpen] = useState(false);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [adminData, summaryData] = await Promise.all([
        adminService.getStats(),
        dashboardService.getSummary()
      ]);
      setStats(adminData);
      setSummary(summaryData);
    } catch (err) {
      console.error('Error fetching admin statistics:', err);
      setError(err.response?.data?.detail || 'Failed to load administrative analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  if (loading) return <LoadingSkeleton count={4} />;
  if (error) return <ErrorState title="Unable to load Admin Dashboard" message={error} onRetry={fetchStats} />;

  const roomChartData = stats?.rooms_by_status
    ? Object.entries(stats.rooms_by_status).map(([name, value]) => ({ name, value }))
    : [];

  const categoryChartData = stats?.items_by_category
    ? Object.entries(stats.items_by_category).map(([name, value]) => ({ name, value }))
    : [];

  const COLORS = ['#10b981', '#f43f5e', '#f59e0b', '#6366f1', '#8b5cf6', '#06b6d4', '#e11d48'];
  const recentNotifications = notifications.length > 0 ? notifications.slice(0, 4) : (summary?.recent_notifications || []).slice(0, 4);

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-rose-200 dark:border-rose-500/20 bg-gradient-to-r from-rose-50/80 via-white to-rose-50/40 dark:from-slate-900 dark:via-rose-950/20 dark:to-slate-900">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-semibold mb-3">
              Campus Central Control & Governance
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Administrative Command Center
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Real-time monitoring across student activity, classroom allocation, notifications, and incident response.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setSendModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" />
              Broadcast Alert
            </button>
            <Link
              to="/admin/users"
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 font-semibold text-xs transition-all shadow-sm"
            >
              Manage Users
            </Link>
            <Link
              to="/admin/emergency"
              className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition-all shadow-glow-sm flex items-center gap-1.5"
            >
              <ShieldAlert className="w-4 h-4" />
              Emergency Dispatch
            </Link>
          </div>
        </div>
      </div>

      {/* Top Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
        <DashboardCard
          title="Total Students"
          value={stats?.total_students || 0}
          subtitle="Enrolled active students"
          icon={Users}
          color="indigo"
          link="/admin/users"
        />
        <DashboardCard
          title="Campus Faculty"
          value={stats?.total_faculty || 0}
          subtitle="Teaching & research staff"
          icon={Users}
          color="amber"
          link="/admin/users"
        />
        <DashboardCard
          title="Available Rooms"
          value={stats?.available_rooms || 0}
          subtitle="Immediate open classrooms"
          icon={DoorOpen}
          color="emerald"
          link="/admin/rooms"
        />
        <DashboardCard
          title="Resolved Matches"
          value={stats?.resolved_matches || 0}
          subtitle="Lost & Found successful claims"
          icon={HelpCircle}
          color="cyan"
          link="/admin/lost-found"
        />
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
          <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <DoorOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Classroom Occupancy Status
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={roomChartData}>
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                />
                <Bar dataKey="value" fill="#6366f1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
          <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            Lost & Found Categories Distribution
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {categoryChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Activity & Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
          <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Activity className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            Recent Real-Time Activity Feed
          </h3>

          <div className="space-y-3">
            {stats?.recent_activity?.map((act, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                  <span className="text-slate-800 dark:text-slate-200 font-medium">{act.title}</span>
                </div>
                <span className="text-slate-500">{act.time}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
          <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Bell className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            Recent Notifications
          </h3>

          <div className="space-y-3">
            {recentNotifications.length === 0 ? (
              <p className="text-xs text-slate-500">No notifications yet.</p>
            ) : (
              recentNotifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => !n.is_read && markRead(n.id)}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{n.title}</span>
                    {!n.is_read && <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0"></span>}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <SendNotificationModal isOpen={sendModalOpen} onClose={() => setSendModalOpen(false)} />
    </div>
  );
};

export default AdminDashboard;
