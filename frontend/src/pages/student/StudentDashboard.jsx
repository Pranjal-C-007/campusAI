import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  DoorOpen,
  HelpCircle,
  FileText,
  Users,
  BookOpen,
  MapPin,
  Bus,
  ShieldAlert,
  ArrowRight,
  Sparkles,
  Calendar,
  Clock,
  CheckCircle2,
  Check
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import {
  roomService,
  noticeService,
  lostFoundService,
  busService,
  studySpotService
} from '../../services/campusService';
import DashboardCard from '../../components/DashboardCard';
import StatusBadge from '../../components/StatusBadge';
import LoadingSkeleton from '../../components/LoadingSkeleton';

const StudentDashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [rooms, setRooms] = useState([]);
  const [notices, setNotices] = useState([]);
  const [matches, setMatches] = useState([]);
  const [buses, setBuses] = useState([]);
  const [studySpots, setStudySpots] = useState([]);

  useEffect(() => {
    const loadDashboardData = async () => {
      setLoading(true);
      try {
        const [roomsData, noticesData, matchesData, busesData, spotsData] = await Promise.all([
          roomService.getRooms({ status_filter: 'AVAILABLE' }).catch(() => []),
          noticeService.getNotices().catch(() => []),
          lostFoundService.getMatches().catch(() => []),
          busService.getBusRoutes().catch(() => []),
          studySpotService.getStudySpots().catch(() => [])
        ]);

        setRooms(roomsData || []);
        setNotices(noticesData || []);
        setMatches(matchesData || []);
        setBuses(busesData || []);
        setStudySpots(spotsData || []);
      } catch (err) {
        console.error("Dashboard data load error:", err);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  const quickActions = [
    { title: 'Report Lost Item', icon: HelpCircle, link: '/student/lost-found', color: 'rose' },
    { title: 'Find Free Classroom', icon: DoorOpen, link: '/student/rooms', color: 'emerald' },
    { title: 'View Circulars', icon: FileText, link: '/student/notices', color: 'amber' },
    { title: 'Find Teammates', icon: Users, link: '/student/team-builder', color: 'indigo' },
    { title: 'Study Spot Finder', icon: BookOpen, link: '/student/study-spots', color: 'purple' },
    { title: 'Navigate Campus', icon: MapPin, link: '/student/navigation', color: 'cyan' },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 bg-slate-900 rounded-3xl animate-pulse"></div>
        <LoadingSkeleton count={4} />
        <LoadingSkeleton count={2} />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Welcome Banner */}
      <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-indigo-500/20 relative overflow-hidden bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 shadow-glow-sm">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              Smart Campus Assistant Active
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Welcome back, <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">{user?.full_name}</span> 👋
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-xl">
              {user?.department?.name || 'School of Engineering'} • Semester {user?.student_profile?.semester || 6} • Roll: {user?.student_profile?.roll_number || 'CS2023041'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/student/sos"
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider transition-all duration-200 shadow-lg shadow-rose-900/40 animate-pulse"
            >
              <ShieldAlert className="w-4 h-4" />
              Emergency SOS
            </Link>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <DashboardCard
          title="Available Rooms"
          value={rooms.length}
          subtitle="Free right now on campus"
          icon={DoorOpen}
          color="emerald"
          link="/student/rooms"
          linkText="Check availability"
        />
        <DashboardCard
          title="Active Notices"
          value={notices.length}
          subtitle="Official circulars & deadlines"
          icon={FileText}
          color="amber"
          link="/student/notices"
          linkText="Read summaries"
        />
        <DashboardCard
          title="AI Matches Found"
          value={matches.length}
          subtitle="Lost & Found automated matches"
          icon={HelpCircle}
          color="indigo"
          link="/student/lost-found"
          linkText="View matches"
        />
        <DashboardCard
          title="Campus Bus Lines"
          value={buses.length}
          subtitle="Active routes & timetables"
          icon={Bus}
          color="cyan"
          link="/student/buses"
          linkText="View schedules"
        />
      </div>

      {/* Quick Actions Grid */}
      <div>
        <h2 className="text-base font-bold text-slate-200 uppercase tracking-wider mb-4 flex items-center gap-2">
          <span>Quick Campus Actions</span>
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {quickActions.map((action, idx) => {
            const Icon = action.icon;
            return (
              <Link
                key={idx}
                to={action.link}
                className="glass-panel glass-panel-hover p-4 rounded-2xl border border-slate-800 text-center flex flex-col items-center justify-center gap-2 group"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-800/80 group-hover:bg-indigo-600/20 group-hover:text-indigo-400 text-slate-300 flex items-center justify-center transition-colors">
                  <Icon className="w-5 h-5 group-hover:scale-110 transition-transform" />
                </div>
                <span className="text-xs font-semibold text-slate-200 group-hover:text-white leading-tight">
                  {action.title}
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Notices & Classroom Availability */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Notices & Deadlines */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel p-6 rounded-3xl border border-slate-800">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-bold text-lg text-white">Campus Circulars & AI Summaries</h3>
                <p className="text-xs text-slate-400">Key event dates, venues, and deadlines extracted automatically</p>
              </div>
              <Link to="/student/notices" className="text-xs font-semibold text-indigo-400 hover:underline flex items-center gap-1">
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-4">
              {notices.slice(0, 3).map((notice) => (
                <div key={notice.id} className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-indigo-500/30 transition-all">
                  <div className="flex items-start justify-between gap-3">
                    <span className="font-semibold text-sm text-slate-100 hover:text-indigo-300">
                      {notice.title}
                    </span>
                    <StatusBadge status={notice.priority} />
                  </div>

                  {notice.summary && (
                    <div className="mt-2 text-xs text-slate-300 bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
                      <p className="text-indigo-300 font-medium mb-1.5 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                        AI Summary: {notice.summary.summary}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-slate-400 mt-2 pt-2 border-t border-slate-800/80">
                        <div><strong className="text-slate-300">Date:</strong> {notice.summary.event_date || 'N/A'}</div>
                        <div><strong className="text-slate-300">Venue:</strong> {notice.summary.venue || 'Campus'}</div>
                        <div><strong className="text-slate-300">Action:</strong> {notice.summary.required_action ? 'Required' : 'None'}</div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* AI Lost & Found Matches alert */}
          {matches.length > 0 && (
            <div className="glass-panel p-6 rounded-3xl border border-indigo-500/30 bg-indigo-950/20">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-indigo-400" />
                  <h3 className="font-bold text-base text-white">AI Lost & Found Matches Detected</h3>
                </div>
                <Link to="/student/lost-found" className="text-xs font-semibold text-indigo-400 hover:underline">
                  Resolve item
                </Link>
              </div>

              <div className="space-y-3">
                {matches.slice(0, 2).map((m) => (
                  <div key={m.match_id} className="p-3.5 rounded-xl bg-slate-900 border border-indigo-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-xs text-white">Possible Match: {m.lost_item?.title}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300">
                          {m.score}% Match Score
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Reasons: {m.reasons?.join(" • ") || "Category, location and timing overlap"}
                      </p>
                    </div>
                    <Link
                      to="/student/lost-found"
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shrink-0 text-center"
                    >
                      View Match Details
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Col: Free Classrooms & Study Spots */}
        <div className="space-y-6">
          {/* Classrooms */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-base text-white">Free Classrooms Now</h3>
                <p className="text-xs text-slate-400">Real-time availability by timetable</p>
              </div>
              <Link to="/student/rooms" className="text-xs font-semibold text-indigo-400 hover:underline">
                All rooms
              </Link>
            </div>

            <div className="space-y-3">
              {rooms.slice(0, 4).map((room) => (
                <div key={room.id} className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-white">{room.room_number}</span>
                      <span className="text-[11px] text-slate-400">• {room.building_name}</span>
                    </div>
                    <p className="text-[10px] text-emerald-400 mt-0.5 font-medium">
                      {room.next_occupied_period || 'Available now'}
                    </p>
                  </div>
                  <Link
                    to="/student/navigation"
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600/30 text-indigo-400 transition-colors"
                    title="Navigate to room"
                  >
                    <MapPin className="w-4 h-4" />
                  </Link>
                </div>
              ))}
            </div>
          </div>

          {/* Study Spot Suggestions */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-800">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-base text-white">Recommended Study Spots</h3>
                <p className="text-xs text-slate-400">Wi-Fi, charging & noise-rated spots</p>
              </div>
              <Link to="/student/study-spots" className="text-xs font-semibold text-indigo-400 hover:underline">
                Explore
              </Link>
            </div>

            <div className="space-y-3">
              {studySpots.slice(0, 3).map((spot) => (
                <div key={spot.id} className="p-3 rounded-xl bg-slate-900/70 border border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs text-white">{spot.name}</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                      {spot.noise_level}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">{spot.best_for}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
