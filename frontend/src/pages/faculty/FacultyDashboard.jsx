import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  DoorOpen,
  PlusCircle,
  CalendarCheck,
  Bell,
  Calendar,
  Send
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { dashboardService, roomService } from '../../services/campusService';
import DashboardCard from '../../components/DashboardCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import ErrorState from '../../components/ErrorState';
import SendNotificationModal from '../../components/SendNotificationModal';

const FacultyDashboard = () => {
  const { user } = useAuth();
  const { notifications, unreadCount, markRead } = useNotifications();
  const [summary, setSummary] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sendModalOpen, setSendModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [summaryData, rData] = await Promise.all([
        dashboardService.getSummary(),
        roomService.getRooms()
      ]);
      setSummary(summaryData);
      setRooms(rData);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || 'Failed to load faculty dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <LoadingSkeleton count={4} />;
  if (error) return <ErrorState title="Unable to load faculty dashboard" message={error} onRetry={loadData} />;

  const notices = summary?.recent_announcements || [];
  const upcomingEvents = summary?.upcoming_events || [];
  const recentNotifications = notifications.length > 0 ? notifications.slice(0, 4) : (summary?.recent_notifications || []).slice(0, 4);

  return (
    <div className="space-y-8 pb-12">
      {/* Welcome Banner */}
      <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-amber-200 dark:border-amber-500/20 bg-gradient-to-r from-amber-50/80 via-white to-amber-50/40 dark:from-slate-900 dark:via-amber-950/20 dark:to-slate-900">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-semibold mb-3">
              Faculty Command Portal
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Welcome, {user?.full_name}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              {user?.faculty_profile?.designation || 'Faculty'} • {user?.department?.name || 'Campus Faculty'} • Cabin: {user?.faculty_profile?.cabin_location || 'Faculty Wing'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setSendModalOpen(true)}
              className="px-4 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-wider transition-all duration-200 flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              Send Notification
            </button>
            <Link
              to="/faculty/notices/create"
              className="px-5 py-3 rounded-2xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs uppercase tracking-wider transition-all duration-200 shadow-glow-sm flex items-center gap-2"
            >
              <PlusCircle className="w-4 h-4" />
              Publish AI Notice
            </Link>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <DashboardCard
          title="Published Circulars"
          value={summary?.stats?.active_announcements ?? notices.length}
          subtitle="Active campus announcements"
          icon={FileText}
          color="amber"
          link="/faculty/notices"
          linkText="Manage notices"
        />
        <DashboardCard
          title="Campus Rooms & Labs"
          value={rooms.length}
          subtitle="Monitored lecture facilities"
          icon={DoorOpen}
          color="emerald"
          link="/faculty/rooms"
          linkText="Check status"
        />
        <DashboardCard
          title="Available Classrooms"
          value={rooms.filter((r) => r.status === 'AVAILABLE').length}
          subtitle="Free right now for scheduling"
          icon={CalendarCheck}
          color="indigo"
          link="/faculty/rooms"
          linkText="Reserve a room"
        />
        <DashboardCard
          title="Unread Alerts"
          value={unreadCount}
          subtitle="Realtime campus notifications"
          icon={Bell}
          color="rose"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Announcements */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-lg text-slate-900 dark:text-white">Recent Announcements</h3>
            <Link to="/faculty/notices/create" className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline">
              + Publish New
            </Link>
          </div>

          <div className="space-y-3">
            {notices.slice(0, 4).map((n) => (
              <div key={n.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate">{n.title}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">{n.content}</p>
                </div>
                <StatusBadge status={n.priority} />
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Events & Recent Notifications */}
        <div className="space-y-6">
          <div className="glass-panel p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-500" />
              Upcoming Events & Deadlines
            </h3>
            <div className="space-y-2.5">
              {upcomingEvents.slice(0, 3).map((evt) => (
                <div key={evt.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate">{evt.title}</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {new Date(evt.event_date).toLocaleDateString()} • {evt.venue || 'Campus'}
                    </p>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300">
                    {evt.event_type}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-indigo-500" />
              Recent Notifications
            </h3>
            <div className="space-y-2.5">
              {recentNotifications.length === 0 ? (
                <p className="text-xs text-slate-500">No notifications yet.</p>
              ) : (
                recentNotifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => !n.is_read && markRead(n.id)}
                    className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-xs text-slate-900 dark:text-white truncate">{n.title}</p>
                      {!n.is_read && <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0"></span>}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <SendNotificationModal isOpen={sendModalOpen} onClose={() => setSendModalOpen(false)} />
    </div>
  );
};

export default FacultyDashboard;
