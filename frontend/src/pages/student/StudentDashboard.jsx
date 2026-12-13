import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  Bus,
  Utensils,
  FileText,
  Users,
  Compass,
  ShieldAlert,
  ArrowRight,
  ChevronRight,
  Sparkles,
  Calendar,
  Mic,
  X,
  ShoppingBag,
  Heart,
  Send,
  Bell,
  BookOpen,
  Clock,
  CheckCheck
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { dashboardService } from '../../services/campusService';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import ErrorState from '../../components/ErrorState';

const StudentDashboard = () => {
  const { user } = useAuth();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const navigate = useNavigate();

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [canteenModalOpen, setCanteenModalOpen] = useState(false);
  const [stopsModalRoute, setStopsModalRoute] = useState(null);
  const [aiAssistantOpen, setAiAssistantOpen] = useState(false);
  const [aiQuery, setAiQuery] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [isAsking, setIsAsking] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await dashboardService.getSummary();
      setSummary(data);
    } catch (err) {
      console.error('Dashboard data load error:', err);
      setError(err.response?.data?.detail || 'Failed to load dashboard data from server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const firstName = (summary?.user?.full_name || user?.full_name || 'Student').split(' ')[0];
  const stats = summary?.stats || {};
  const upcomingEvents = summary?.upcoming_events || [];
  const announcements = summary?.recent_announcements || [];
  const recentNotifications = notifications.length > 0 ? notifications.slice(0, 4) : (summary?.recent_notifications || []).slice(0, 4);
  const busRoutes = summary?.bus_routes || [];
  const enrolledCourses = summary?.courses || [];

  const quickAccessItems = [
    {
      id: 'lost-found',
      title: 'Lost & Found',
      desc: 'Report or search lost items',
      icon: Search,
      bg: 'bg-purple-100/70 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
      link: '/student/lost-found'
    },
    {
      id: 'navigation',
      title: 'Navigation',
      desc: 'Find classrooms, labs, departments',
      icon: MapPin,
      bg: 'bg-emerald-100/70 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
      link: '/student/navigation'
    },
    {
      id: 'bus-info',
      title: 'Bus Information',
      desc: 'View routes, timings and stops',
      icon: Bus,
      bg: 'bg-blue-100/70 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
      link: '/student/buses'
    },
    {
      id: 'canteen',
      title: 'Canteen',
      desc: "Today's menu, food availability",
      icon: Utensils,
      bg: 'bg-orange-100/70 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300',
      action: () => setCanteenModalOpen(true)
    },
    {
      id: 'notices',
      title: 'Notices',
      desc: 'Get AI summary of notices',
      icon: FileText,
      bg: 'bg-pink-100/70 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300',
      link: '/student/notices'
    },
    {
      id: 'team-builder',
      title: 'Team Builder',
      desc: 'Find teammates for projects & hackathons',
      icon: Users,
      bg: 'bg-indigo-100/70 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
      link: '/student/team-builder'
    },
    {
      id: 'study-spots',
      title: 'Study Spot Finder',
      desc: 'Locate quiet and empty study areas',
      icon: Compass,
      bg: 'bg-teal-100/70 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300',
      link: '/student/study-spots'
    },
    {
      id: 'sos',
      title: 'Emergency SOS',
      desc: 'Get help in emergency with one click',
      icon: ShieldAlert,
      bg: 'bg-rose-100/70 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
      link: '/student/sos'
    },
  ];

  const routeColors = ['bg-amber-500', 'bg-emerald-500', 'bg-blue-500', 'bg-indigo-500'];

  const formatEventParts = (iso) => {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) {
      return { day: '--', month: 'TBD', time: 'TBA' };
    }
    return {
      day: String(dt.getDate()).padStart(2, '0'),
      month: dt.toLocaleString(undefined, { month: 'short' }),
      time: dt.toLocaleString(undefined, { hour: '2-digit', minute: '2-digit' })
    };
  };

  const handleAiAssistantSubmit = (e) => {
    e?.preventDefault();
    if (!aiQuery.trim()) return;

    setIsAsking(true);
    const q = aiQuery.toLowerCase();
    setTimeout(() => {
      if (q.includes('bus') || q.includes('route')) {
        const firstRoute = busRoutes[0];
        setAiResponse(
          firstRoute
            ? `Active bus route "${firstRoute.route_name}" (${firstRoute.route_code}) has ${firstRoute.stops?.length || 0} stops. Check Bus Information for live timings.`
            : 'Check the Bus Information page for all active campus shuttle timings and stops.'
        );
      } else if (q.includes('library') || q.includes('study') || q.includes('quiet')) {
        setAiResponse('Check Study Spot Finder for real-time quiet study zones and available seating across campus.');
      } else if (q.includes('lost') || q.includes('found') || q.includes('item')) {
        setAiResponse(`We currently have ${stats.resolved_matches ?? 0} confirmed Lost & Found matches. Report or search items anytime in Lost & Found.`);
      } else if (q.includes('canteen') || q.includes('food') || q.includes('lunch')) {
        setAiResponse("Today's Canteen Special: Pav Bhaji, Veg Thali, and Cold Coffee. Current token wait time is under 5 minutes!");
      } else if (q.includes('event') || q.includes('deadline') || q.includes('hackathon')) {
        const nextEvt = upcomingEvents[0];
        setAiResponse(
          nextEvt
            ? `Next upcoming event: "${nextEvt.title}" at ${nextEvt.venue || 'Campus'}.`
            : 'No upcoming events scheduled right now.'
        );
      } else {
        setAiResponse(`You are enrolled in ${enrolledCourses.length} course(s), with ${stats.available_rooms ?? 0} available rooms on campus right now.`);
      }
      setIsAsking(false);
    }, 300);
  };

  if (loading) {
    return <LoadingSkeleton count={6} />;
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load dashboard"
        message={error}
        onRetry={loadDashboard}
      />
    );
  }

  const latestNotice = announcements[0];

  return (
    <div className="space-y-6 pb-12 transition-colors duration-200">
      {/* 1. TOP ROW: WELCOME HEADER & CAMPUS BANNER */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#fff9f1] via-[#f7f5ff] to-[#edf3ff] dark:from-slate-900 dark:via-indigo-950/40 dark:to-slate-900 border border-indigo-100 dark:border-slate-800 p-6 sm:p-7 flex flex-col justify-between shadow-[0_2px_14px_rgba(99,102,241,0.04)]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 z-10">
            <div className="space-y-2 max-w-lg">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold">
                <span>{summary?.user?.department_name || 'CampusPilot Member'}</span>
                <span>•</span>
                <span>{summary?.user?.role || user?.role}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl sm:text-[26px] font-bold text-slate-900 dark:text-white tracking-tight">
                  {getGreeting()}, {firstName}!
                </h1>
              </div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Make your campus life easier with CampusPilot AI.
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {enrolledCourses.length} active course(s) • {upcomingEvents.length} upcoming event(s) • {unreadCount} unread notification(s)
              </p>
            </div>

            {/* Campus Building Vector Illustration */}
            <div className="hidden sm:block shrink-0 -my-4 pr-2">
              <svg width="180" height="110" viewBox="0 0 200 120" fill="none" xmlns="http://www.w3.org/2000/svg">
                <ellipse cx="100" cy="114" rx="95" ry="6" fill="#86efac" fillOpacity="0.4" />
                <circle cx="35" cy="85" r="22" fill="#4ade80" />
                <circle cx="20" cy="90" r="16" fill="#22c55e" />
                <circle cx="165" cy="85" r="22" fill="#4ade80" />
                <circle cx="180" cy="90" r="16" fill="#22c55e" />
                <rect x="42" y="60" width="116" height="52" rx="3" fill="#fde047" fillOpacity="0.3" stroke="#f59e0b" strokeWidth="1.5" />
                <polygon points="40,60 100,32 160,60" fill="#f87171" fillOpacity="0.8" stroke="#ef4444" strokeWidth="1" />
                <rect x="82" y="35" width="36" height="77" rx="2" fill="#fef08a" stroke="#d97706" strokeWidth="1.5" />
                <polygon points="80,35 100,10 120,35" fill="#f87171" stroke="#dc2626" strokeWidth="1.5" />
                <line x1="100" y1="10" x2="100" y2="4" stroke="#d97706" strokeWidth="2" strokeLinecap="round" />
                <circle cx="100" cy="3" r="2" fill="#f59e0b" />
                <circle cx="100" cy="48" r="8" fill="#ffffff" stroke="#92400e" strokeWidth="1.2" />
                <line x1="100" y1="48" x2="100" y2="44" stroke="#92400e" strokeWidth="1.5" strokeLinecap="round" />
                <line x1="100" y1="48" x2="104" y2="48" stroke="#92400e" strokeWidth="1.2" strokeLinecap="round" />
                <path d="M94 112 V96 C94 92.5 106 92.5 106 96 V112 Z" fill="#92400e" />
                <path d="M52 80 V72 C52 70 58 70 58 72 V80 Z" fill="#60a5fa" fillOpacity="0.7" stroke="#2563eb" strokeWidth="0.8" />
                <path d="M68 80 V72 C68 70 74 70 74 72 V80 Z" fill="#60a5fa" fillOpacity="0.7" stroke="#2563eb" strokeWidth="0.8" />
                <path d="M126 80 V72 C126 70 132 70 132 72 V80 Z" fill="#60a5fa" fillOpacity="0.7" stroke="#2563eb" strokeWidth="0.8" />
                <path d="M142 80 V72 C142 70 148 70 148 72 V80 Z" fill="#60a5fa" fillOpacity="0.7" stroke="#2563eb" strokeWidth="0.8" />
                <circle cx="48" cy="112" r="7" fill="#15803d" />
                <circle cx="76" cy="112" r="6" fill="#16a34a" />
                <circle cx="124" cy="112" r="6" fill="#16a34a" />
                <circle cx="152" cy="112" r="7" fill="#15803d" />
              </svg>
            </div>
          </div>
        </div>

        {/* Right: Campus Inspiration Card */}
        <div className="lg:col-span-4 relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-[0_2px_14px_rgba(0,0,0,0.03)] group min-h-[140px] flex items-end bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 dark:from-slate-800 dark:to-indigo-950">
          <div
            className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105 opacity-90 dark:opacity-75"
            style={{
              backgroundImage: `url('https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800&auto=format&fit=crop&q=80')`
            }}
          ></div>
          <div className="absolute inset-0 bg-gradient-to-t from-white/90 via-white/40 to-transparent dark:from-slate-950/80 dark:via-slate-900/40"></div>
          <div className="relative z-10 p-5 text-right w-full flex items-center justify-end gap-2">
            <span
              className="text-base sm:text-lg font-serif italic text-indigo-950 dark:text-indigo-200 font-bold drop-shadow-sm tracking-wide"
              style={{ fontFamily: 'Georgia, Cambria, serif' }}
            >
              A smarter campus for a brighter future
            </span>
            <Heart className="w-4 h-4 text-indigo-600 dark:text-pink-400 fill-indigo-500/20 dark:fill-pink-400/30 inline-block shrink-0" />
          </div>
        </div>
      </div>

      {/* 2. SUMMARY STAT CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-[0_1px_4px_rgba(0,0,0,0.02)] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Enrolled Courses</p>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">{stats.enrolled_courses ?? enrolledCourses.length}</h3>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-[0_1px_4px_rgba(0,0,0,0.02)] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Upcoming Events</p>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">{stats.upcoming_events ?? upcomingEvents.length}</h3>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <Calendar className="w-5 h-5" />
          </div>
        </div>

        <Link to="/student/notices" className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-pink-200 dark:hover:border-pink-900/50 transition-colors shadow-[0_1px_4px_rgba(0,0,0,0.02)] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Announcements</p>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">{stats.active_announcements ?? announcements.length}</h3>
          </div>
          <div className="w-10 h-10 rounded-xl bg-pink-50 dark:bg-pink-950/60 text-pink-600 dark:text-pink-400 flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
        </Link>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-[0_1px_4px_rgba(0,0,0,0.02)] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Unread Notifications</p>
            <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">{unreadCount}</h3>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <Bell className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 3. QUICK ACCESS LINKS */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
            Quick Access
          </h2>
          <Link
            to="/student/lost-found"
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center gap-1 transition-colors"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
          {quickAccessItems.map((item) => {
            const Icon = item.icon;
            const cardContent = (
              <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-indigo-200 dark:hover:border-indigo-900/50 hover:shadow-md transition-all duration-200 flex flex-col justify-between h-32 group cursor-pointer shadow-[0_1px_4px_rgba(0,0,0,0.02)]">
                <div className={`w-10 h-10 rounded-xl ${item.bg} flex items-center justify-center transition-transform group-hover:scale-110`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors leading-tight">
                    {item.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                    {item.desc}
                  </p>
                </div>
              </div>
            );

            if (item.link) {
              return (
                <Link key={item.id} to={item.link}>
                  {cardContent}
                </Link>
              );
            }

            return (
              <div key={item.id} onClick={item.action}>
                {cardContent}
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. MAIN CONTENT GRID: EVENTS/DEADLINES, ANNOUNCEMENTS, NOTIFICATIONS, BUS & STATS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* COLUMN 1: Upcoming Events & Deadlines + My Courses */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-[0_1px_4px_rgba(0,0,0,0.02)] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                  <Calendar className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Upcoming Events & Deadlines
                </h3>
              </div>
              <Link
                to="/student/notices"
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                Notices <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {upcomingEvents.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">No upcoming events or deadlines.</p>
            ) : (
              <div className="space-y-3">
                {upcomingEvents.slice(0, 4).map((evt) => {
                  const parts = formatEventParts(evt.event_date);
                  const isDeadline = evt.event_type === 'DEADLINE' || evt.event_type === 'EXAM';
                  return (
                    <div
                      key={evt.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80 hover:border-indigo-200 dark:hover:border-indigo-900/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-11 h-12 rounded-xl border flex flex-col items-center justify-center text-center shrink-0 ${
                          isDeadline
                            ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-900/50'
                            : 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-100/80 dark:border-indigo-900/50'
                        }`}>
                          <span className={`text-xs font-extrabold leading-none ${isDeadline ? 'text-rose-600 dark:text-rose-400' : 'text-indigo-600 dark:text-indigo-400'}`}>
                            {parts.day}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase mt-0.5">
                            {parts.month}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                              isDeadline
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                                : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                            }`}>
                              {evt.event_type}
                            </span>
                          </div>
                          <h4 className="text-xs font-bold text-slate-900 dark:text-slate-200 truncate mt-1">
                            {evt.title}
                          </h4>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate flex items-center gap-1">
                            <Clock className="w-3 h-3 shrink-0" />
                            {parts.time} • {evt.venue || 'Campus'}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* College Bus Card (live routes from API) */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-[0_1px_4px_rgba(0,0,0,0.02)] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
                  <Bus className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  College Bus
                </h3>
              </div>
              <Link
                to="/student/buses"
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                View All <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {busRoutes.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-3 text-center">No bus routes configured.</p>
            ) : (
              <div className="space-y-2.5">
                {busRoutes.slice(0, 3).map((route, idx) => (
                  <div
                    key={route.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80 hover:border-slate-200 dark:hover:border-slate-700 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <span className={`w-6 h-6 rounded-full ${routeColors[idx % routeColors.length]} text-white text-[10px] font-bold flex items-center justify-center shrink-0`}>
                        {idx + 1}
                      </span>
                      <div className="truncate">
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-200 truncate">
                          {route.route_name}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          {route.route_code} • {route.stops?.length || 0} stops
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => setStopsModalRoute({
                        num: idx + 1,
                        badgeColor: routeColors[idx % routeColors.length],
                        name: route.route_name,
                        stops: (route.stops || []).map((s) => `${s.stop_name} (${s.arrival_time || 'Scheduled'})`),
                      })}
                      className="px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:text-indigo-600 dark:hover:text-indigo-400 hover:border-indigo-300 transition-colors shrink-0"
                    >
                      View Stops
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* COLUMN 2: Recent Announcements & Enrolled Courses */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-[0_1px_4px_rgba(0,0,0,0.02)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                Recent Announcements
              </h3>
              <Link
                to="/student/notices"
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                View All <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {announcements.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">No announcements published yet.</p>
            ) : (
              <div className="space-y-2.5">
                {announcements.slice(0, 3).map((notice) => (
                  <Link
                    key={notice.id}
                    to="/student/notices"
                    className="block p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80 hover:border-indigo-200 dark:hover:border-indigo-900/50 group transition-all"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5">
                          <FileText className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                              notice.priority === 'URGENT'
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                                : notice.priority === 'IMPORTANT'
                                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                                  : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                            }`}>
                              {notice.priority}
                            </span>
                          </div>
                          <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 transition-colors mt-1 truncate">
                            {notice.title}
                          </h4>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2 leading-snug">
                            {notice.summary?.summary || notice.content}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {latestNotice?.summary && (
              <div className="p-3.5 rounded-xl bg-[#f7f5ff] dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 space-y-1.5">
                <div className="flex items-center gap-1.5 text-purple-700 dark:text-purple-300 font-bold text-xs">
                  <Sparkles className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                  <span>AI Highlight</span>
                </div>
                <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                  {latestNotice.summary.summary}
                </p>
                {latestNotice.summary.deadline && (
                  <p className="text-[10px] font-semibold text-purple-700 dark:text-purple-300">
                    Deadline: {latestNotice.summary.deadline}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Courses Overview */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-[0_1px_4px_rgba(0,0,0,0.02)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-indigo-500" />
                My Courses
              </h3>
              <span className="text-[11px] font-semibold text-slate-500">{enrolledCourses.length} active</span>
            </div>
            <div className="space-y-2">
              {enrolledCourses.slice(0, 3).map((course) => (
                <div key={course.id} className="p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {course.code} • {course.title}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {course.schedule_info || 'Schedule TBA'} {course.room_code ? `• Room ${course.room_code}` : ''}
                    </p>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 shrink-0">
                    {course.credits} Cr
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* COLUMN 3: Recent Notifications, Campus Stats & AI Assistant */}
        <div className="lg:col-span-4 space-y-5">
          {/* Recent Notifications Widget */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-[0_1px_4px_rgba(0,0,0,0.02)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <Bell className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                Recent Notifications
              </h3>
              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark all read
                </button>
              )}
            </div>

            {recentNotifications.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">No notifications yet.</p>
            ) : (
              <div className="space-y-2">
                {recentNotifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => {
                      if (!n.is_read) markRead(n.id);
                      if (n.link_url) navigate(n.link_url);
                    }}
                    className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                      !n.is_read
                        ? 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-100 dark:border-indigo-900/40'
                        : 'bg-slate-50/80 dark:bg-slate-800/40 border-slate-100 dark:border-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{n.title}</p>
                      {!n.is_read && <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0"></span>}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Campus Stats 2x2 Grid (Live API values) */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-[0_1px_4px_rgba(0,0,0,0.02)] space-y-3">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              Campus Pulse
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                <div className="w-7 h-7 rounded-lg bg-blue-100/70 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 flex items-center justify-center mb-2">
                  <Users className="w-4 h-4" />
                </div>
                <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {stats.total_students ?? 0}
                </h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                  Active Students
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                <div className="w-7 h-7 rounded-lg bg-emerald-100/70 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-2">
                  <Bus className="w-4 h-4" />
                </div>
                <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {stats.active_bus_routes ?? busRoutes.length}
                </h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                  Active Bus Routes
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                <div className="w-7 h-7 rounded-lg bg-orange-100/70 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 flex items-center justify-center mb-2">
                  <MapPin className="w-4 h-4" />
                </div>
                <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {stats.campus_locations ?? 0}
                </h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                  Campus Locations
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                <div className="w-7 h-7 rounded-lg bg-purple-100/70 dark:bg-purple-950/60 text-purple-700 dark:text-purple-400 flex items-center justify-center mb-2">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {stats.resolved_matches ?? 0}
                </h4>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                  Items Recovered
                </p>
              </div>
            </div>
          </div>

          {/* AI Assistant Floating Pill Bar */}
          <div
            onClick={() => setAiAssistantOpen(true)}
            className="p-2.5 rounded-2xl bg-[#ede9fe] dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-800/60 flex items-center justify-between gap-3 cursor-pointer shadow-sm hover:scale-[1.01] transition-transform duration-200"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center shadow-sm">
                <Mic className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Hey! Ask me anything...
              </span>
            </div>

            <div className="flex items-center gap-0.5 px-2">
              <span className="w-1 h-3 bg-purple-500 rounded-full animate-pulse"></span>
              <span className="w-1 h-5 bg-indigo-600 rounded-full animate-pulse delay-75"></span>
              <span className="w-1 h-2 bg-purple-500 rounded-full animate-pulse delay-150"></span>
              <span className="w-1 h-4 bg-indigo-600 rounded-full animate-pulse delay-100"></span>
            </div>
          </div>
        </div>
      </div>

      {/* CANTEEN MODAL */}
      {canteenModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
                  <Utensils className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">Campus Central Canteen</h3>
                  <p className="text-xs text-slate-500">Timings: 8:00 AM - 7:00 PM • Token Counter Active</p>
                </div>
              </div>
              <button
                onClick={() => setCanteenModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              <div className="p-3 rounded-xl bg-orange-50/70 dark:bg-orange-950/20 border border-orange-100 dark:border-orange-900/30">
                <div className="flex items-center justify-between text-xs font-bold text-orange-900 dark:text-orange-300">
                  <span>Chef's Special Today</span>
                  <span>₹60</span>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">Special Mumbai Pav Bhaji + Amul Butter Toast</p>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                <div className="py-2.5 flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-white">North Indian Veg Thali</span>
                    <p className="text-[11px] text-slate-500">Paneer, Dal Tadka, 3 Roti, Rice, Gulab Jamun</p>
                  </div>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">₹90</span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-white">Masala Dosa with Sambar</span>
                    <p className="text-[11px] text-slate-500">Fresh crispy dosa with coconut & tomato chutney</p>
                  </div>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">₹45</span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-white">Cold Coffee with Ice Cream</span>
                    <p className="text-[11px] text-slate-500">Thick blend espresso with chocolate drizzle</p>
                  </div>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">₹40</span>
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between text-xs">
              <span className="text-slate-500">Wait time: <strong className="text-emerald-600">~4 mins</strong></span>
              <button
                onClick={() => setCanteenModalOpen(false)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl"
              >
                Close Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BUS STOPS MODAL */}
      {stopsModalRoute && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className={`w-6 h-6 rounded-full ${stopsModalRoute.badgeColor} text-white text-xs font-bold flex items-center justify-center`}>
                  {stopsModalRoute.num}
                </span>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">{stopsModalRoute.name} Stops</h3>
              </div>
              <button
                onClick={() => setStopsModalRoute(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 py-2">
              {stopsModalRoute.stops.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">No stops listed for this route.</p>
              ) : (
                stopsModalRoute.stops.map((stop, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs">
                    <div className="w-6 h-6 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{stop}</span>
                  </div>
                ))
              )}
            </div>

            <button
              onClick={() => setStopsModalRoute(null)}
              className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-xl text-xs"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* AI ASSISTANT DIALOG */}
      {aiAssistantOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center shadow-sm">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">CampusPilot AI Companion</h3>
                  <p className="text-xs text-slate-500">Ask anything about campus, buses, circulars, or free rooms</p>
                </div>
              </div>
              <button
                onClick={() => setAiAssistantOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAiAssistantSubmit} className="relative">
              <input
                type="text"
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
                placeholder="Ask e.g. When is the next bus? Or what events are upcoming?"
                className="w-full pl-4 pr-12 py-3 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                autoFocus
              />
              <button
                type="submit"
                disabled={isAsking}
                className="absolute right-2 top-2 w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center hover:bg-indigo-500 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            {aiResponse && (
              <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                <p className="font-semibold text-indigo-600 dark:text-indigo-400 mb-1 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> CampusPilot Response:
                </p>
                {aiResponse}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <span
                onClick={() => setAiQuery('When is the next bus route?')}
                className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                🚌 Bus routes?
              </span>
              <span
                onClick={() => setAiQuery('What upcoming events are scheduled?')}
                className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                📅 Upcoming events?
              </span>
              <span
                onClick={() => setAiQuery("What is today's canteen menu?")}
                className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                🥪 Canteen menu?
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;
