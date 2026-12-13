import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  DoorOpen,
  PlusCircle,
  Users,
  Sparkles,
  ArrowRight,
  CalendarCheck
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { noticeService, roomService } from '../../services/campusService';
import DashboardCard from '../../components/DashboardCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingSkeleton from '../../components/LoadingSkeleton';

const FacultyDashboard = () => {
  const { user } = useAuth();
  const [notices, setNotices] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [nData, rData] = await Promise.all([
          noticeService.getNotices(),
          roomService.getRooms()
        ]);
        setNotices(nData);
        setRooms(rData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (loading) return <LoadingSkeleton count={3} />;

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
              {user?.faculty_profile?.designation || 'Faculty'} • {user?.department?.name} • Cabin: {user?.faculty_profile?.cabin_location || 'Faculty Wing'}
            </p>
          </div>

          <Link
            to="/faculty/notices/create"
            className="px-5 py-3 rounded-2xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs sm:text-sm uppercase tracking-wider transition-all duration-200 shadow-glow-sm flex items-center gap-2 self-start"
          >
            <PlusCircle className="w-4 h-4" />
            Publish AI Notice
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <DashboardCard
          title="Published Circulars"
          value={notices.length}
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
          value={rooms.filter(r => r.status === 'AVAILABLE').length}
          subtitle="Free right now for scheduling"
          icon={CalendarCheck}
          color="indigo"
          link="/faculty/rooms"
          linkText="Reserve a room"
        />
      </div>

      {/* Quick Notices Feed */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-lg text-slate-900 dark:text-white">Recent Notices</h3>
          <Link to="/faculty/notices/create" className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline">
            + Publish New
          </Link>
        </div>

        <div className="space-y-3">
          {notices.slice(0, 4).map((n) => (
            <div key={n.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">{n.title}</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">{n.content}</p>
              </div>
              <StatusBadge status={n.priority} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FacultyDashboard;
