import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  ShieldAlert,
  LogOut,
  User as UserIcon,
  CheckCheck,
  Menu,
  Sun,
  Moon,
  Trash2,
  Send,
  X,
  Wifi
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';
import { useTheme } from '../contexts/ThemeContext';
import SearchBar from './SearchBar';
import SendNotificationModal from './SendNotificationModal';

const Navbar = ({ toggleSidebar }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const {
    notifications,
    unreadCount,
    wsConnected,
    latestToast,
    dismissToast,
    markRead,
    markAllRead,
    deleteNotification,
    clearRead,
  } = useNotifications();
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifTab, setNotifTab] = useState('ALL');
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const notifRef = useRef(null);
  const userRef = useRef(null);
  const navigate = useNavigate();

  const canBroadcast = user?.role === 'FACULTY' || user?.role === 'ADMIN';
  const displayedNotifications = notifTab === 'UNREAD'
    ? notifications.filter((n) => !n.is_read)
    : notifications;

  const formatNotifTime = (iso) => {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (userRef.current && !userRef.current.contains(e.target)) setUserMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getRoleBadge = (role) => {
    switch (role) {
      case 'ADMIN': return 'bg-rose-500/10 text-rose-600 dark:text-rose-300 border-rose-500/20';
      case 'FACULTY': return 'bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/20';
      default: return 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border-indigo-500/20';
    }
  };

  const getUserInitials = (name) => {
    if (!name) return 'JT';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-100 dark:border-slate-800 px-4 lg:px-8 py-2.5 flex items-center justify-between gap-4 transition-colors duration-200 shadow-[0_1px_8px_rgba(0,0,0,0.03)] dark:shadow-none">
      {/* Left: Mobile Toggle & Brand (Mobile only) */}
      <div className="flex items-center gap-2 lg:hidden">
        <button
          onClick={toggleSidebar}
          aria-label="Toggle navigation menu"
          className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white">
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" stroke="currentColor" strokeWidth="1.5">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" fill="none" />
              <circle cx="12" cy="10" r="1.5" className="fill-white" />
            </svg>
          </div>
          <span className="font-extrabold text-sm text-slate-900 dark:text-white">CampusPilot</span>
        </Link>
      </div>

      {/* Middle: Global Search */}
      <div className="flex-1 max-w-xl hidden md:block">
        <SearchBar placeholder="Search anything... (rooms, bus, notices, etc.)" />
      </div>

      {/* Right Actions: Theme Toggle, SOS, Notifications, User Menu */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Light / Dark Mode Toggle */}
        <button
          onClick={toggleTheme}
          aria-label="Toggle light and dark mode"
          title={theme === 'dark' ? "Switch to Light Mode" : "Switch to Dark Mode"}
          className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-slate-100/90 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700/80 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60 transition-all duration-200 hover:scale-105"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400 transition-transform duration-300 rotate-0 hover:rotate-45" />
          ) : (
            <Moon className="w-4 h-4 text-indigo-600 transition-transform duration-300" />
          )}
        </button>

        {/* Quick SOS Button */}
        <Link
          to={user?.role === 'STUDENT' ? '/student/sos' : '/admin/emergency'}
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 text-xs font-bold transition-all duration-200"
          title="Emergency Campus SOS"
        >
          <ShieldAlert className="w-4 h-4 text-rose-500 dark:text-rose-400 animate-bounce" />
          <span>SOS</span>
        </Link>

        {/* Notifications Bell */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            aria-label="View notifications"
            className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white rounded-full text-[10px] font-bold flex items-center justify-center shadow-sm">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {notifOpen && (
            <div className="absolute right-0 mt-3 w-80 sm:w-[400px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 p-4 transition-all">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 gap-2">
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-sm text-slate-900 dark:text-white">Notifications</h4>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-bold">
                      {unreadCount} new
                    </span>
                  )}
                  <span
                    title={wsConnected ? 'Realtime WebSocket connected' : 'Fallback polling active'}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                      wsConnected
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    <Wifi className="w-2.5 h-2.5" />
                    {wsConnected ? 'Live' : 'Sync'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {canBroadcast && (
                    <button
                      onClick={() => {
                        setNotifOpen(false);
                        setSendModalOpen(true);
                      }}
                      className="text-xs px-2 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100 font-semibold flex items-center gap-1"
                    >
                      <Send className="w-3 h-3" />
                      Send
                    </button>
                  )}
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllRead}
                      className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Read all
                    </button>
                  )}
                </div>
              </div>

              {/* Filter Tabs & Clear Read */}
              <div className="flex items-center justify-between pt-2.5 pb-1">
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl">
                  <button
                    onClick={() => setNotifTab('ALL')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      notifTab === 'ALL'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    All ({notifications.length})
                  </button>
                  <button
                    onClick={() => setNotifTab('UNREAD')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      notifTab === 'UNREAD'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Unread ({unreadCount})
                  </button>
                </div>

                {notifications.some((n) => n.is_read) && (
                  <button
                    onClick={clearRead}
                    className="text-[11px] text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors"
                  >
                    Clear read
                  </button>
                )}
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 mt-1 space-y-1">
                {displayedNotifications.length === 0 ? (
                  <p className="text-center text-xs text-slate-400 py-6">
                    {notifTab === 'UNREAD' ? 'All caught up! No unread notifications.' : 'No notifications yet.'}
                  </p>
                ) : (
                  displayedNotifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        if (!n.is_read) markRead(n.id);
                        if (n.link_url) {
                          setNotifOpen(false);
                          navigate(n.link_url);
                        }
                      }}
                      className={`py-2.5 px-2.5 rounded-xl transition-colors cursor-pointer group ${
                        !n.is_read ? 'bg-indigo-50/70 dark:bg-indigo-950/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            {!n.is_read && (
                              <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0"></span>
                            )}
                            <p className={`text-xs font-semibold truncate ${!n.is_read ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-800 dark:text-slate-200'}`}>
                              {n.title}
                            </p>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{n.message}</p>
                          <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-400">
                            <span className="uppercase font-semibold">{n.notification_type}</span>
                            {n.target_label && <span>• {n.target_label}</span>}
                            <span>• {formatNotifTime(n.created_at)}</span>
                          </div>
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteNotification(n.id);
                          }}
                          aria-label="Delete notification"
                          title="Delete notification"
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 opacity-70 group-hover:opacity-100 transition-all shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Avatar / Dropdown */}
        <div className="relative" ref={userRef}>
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            aria-label="User account menu"
            className="flex items-center gap-2 p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
          >
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt="Profile"
                className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 font-bold text-xs flex items-center justify-center">
                {getUserInitials(user?.full_name)}
              </div>
            )}
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 mt-3 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 p-2 text-sm transition-all">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                <p className="font-semibold text-slate-900 dark:text-white truncate">{user?.full_name || 'Jagruti Thakare'}</p>
                <p className="text-xs text-slate-400 truncate">{user?.email || 'student@campus.edu'}</p>
                <span className={`inline-block px-1.5 py-0.5 text-[9px] font-bold rounded uppercase border mt-1.5 ${getRoleBadge(user?.role)}`}>
                  {user?.role || 'STUDENT'}
                </span>
              </div>

              <div className="py-1">
                <Link
                  to="/student/profile"
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <UserIcon className="w-4 h-4 text-indigo-500" />
                  Your Profile
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors text-left"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Realtime Notification Toast */}
      {latestToast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 rounded-2xl shadow-2xl p-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{latestToast.title}</p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">{latestToast.message}</p>
          </div>
          <button
            onClick={dismissToast}
            aria-label="Dismiss toast"
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Send Notification Modal for Faculty / Admin */}
      <SendNotificationModal
        isOpen={sendModalOpen}
        onClose={() => setSendModalOpen(false)}
      />
    </header>
  );
};

export default Navbar;
