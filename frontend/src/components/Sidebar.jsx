import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Home,
  HelpCircle,
  MapPin,
  Bus,
  Utensils,
  FileText,
  Users,
  Compass,
  ShieldAlert,
  Bell,
  Wrench,
  BarChart3,
  Settings,
  ChevronRight,
  PlusCircle,
  DoorOpen,
  User as UserIcon,
  Calendar,
  Bot,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const role = user?.role || 'STUDENT';

  const studentLinks = [
    { name: 'Home', path: '/student/dashboard', icon: Home },
    { name: 'AI Assistant', path: '/student/assistant', icon: Bot },
    { name: 'AI Summaries', path: '/student/summaries', icon: Sparkles },
    { name: 'Lost & Found', path: '/student/lost-found', icon: HelpCircle },
    { name: 'Navigation', path: '/student/navigation', icon: MapPin },
    { name: 'Bus Information', path: '/student/buses', icon: Bus },
    { name: 'Canteen', path: '/student/canteen', icon: Utensils },
    { name: 'Notices', path: '/student/notices', icon: FileText },
    { name: 'Events', path: '/student/events', icon: Calendar },
    { name: 'Team Builder', path: '/student/team-builder', icon: Users },
    { name: 'Study Spot Finder', path: '/student/study-spots', icon: Compass },
    { name: 'Emergency SOS', path: '/student/sos', icon: ShieldAlert },
    { name: 'Notifications', path: '/student/notices', icon: Bell },
    { name: 'Smart Maintenance', path: '/student/maintenance', icon: Wrench },
    { name: 'Analytics', path: '/admin/dashboard', icon: BarChart3 },
  ];

  const facultyLinks = [
    { name: 'Home', path: '/faculty/dashboard', icon: Home },
    { name: 'AI Assistant', path: '/faculty/assistant', icon: Bot },
    { name: 'AI Summaries', path: '/faculty/summaries', icon: Sparkles },
    { name: 'Campus Notices', path: '/faculty/notices', icon: FileText },
    { name: 'Campus Events', path: '/faculty/events', icon: Calendar },
    { name: 'Publish Notice (AI)', path: '/faculty/notices/create', icon: PlusCircle },
    { name: 'Room Availability', path: '/faculty/rooms', icon: DoorOpen },
    { name: 'Navigation', path: '/student/navigation', icon: MapPin },
    { name: 'Bus Timetable', path: '/student/buses', icon: Bus },
    { name: 'Smart Maintenance', path: '/student/maintenance', icon: Wrench },
    { name: 'My Profile', path: '/student/profile', icon: UserIcon },
  ];

  const adminLinks = [
    { name: 'Home', path: '/admin/dashboard', icon: Home },
    { name: 'AI Assistant', path: '/admin/assistant', icon: Bot },
    { name: 'AI Summaries', path: '/admin/summaries', icon: Sparkles },
    { name: 'Analytics', path: '/admin/dashboard', icon: BarChart3 },
    { name: 'Smart Maintenance', path: '/student/maintenance', icon: Wrench },
    { name: 'Manage Users', path: '/admin/users', icon: Users },
    { name: 'Manage Rooms', path: '/admin/rooms', icon: DoorOpen },
    { name: 'Manage Notices', path: '/admin/notices', icon: FileText },
    { name: 'Manage Events', path: '/admin/events', icon: Calendar },
    { name: 'Lost & Found Vault', path: '/admin/lost-found', icon: HelpCircle },
    { name: 'Manage Buses', path: '/admin/buses', icon: Bus },
    { name: 'Manage Study Spots', path: '/admin/study-spots', icon: Compass },
    { name: 'Emergency Dispatch', path: '/admin/emergency', icon: ShieldAlert },
  ];

  const technicianLinks = [
    { name: 'Smart Maintenance', path: '/student/maintenance', icon: Wrench },
    { name: 'Navigation', path: '/student/navigation', icon: MapPin },
    { name: 'Notices', path: '/student/notices', icon: FileText },
    { name: 'Events', path: '/student/events', icon: Calendar },
    { name: 'My Profile', path: '/student/profile', icon: UserIcon },
  ];

  let links = studentLinks;
  if (role === 'ADMIN') links = adminLinks;
  else if (role === 'FACULTY') links = facultyLinks;
  else if (role === 'TECHNICIAN') links = technicianLinks;

  const displayName = user?.full_name || 'Jagruti Thakare';
  const displayDept = user?.department?.name 
    ? `${role === 'STUDENT' ? 'Student' : role} | ${user.department.name}`
    : 'Student | IT Dept.';

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-white dark:bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        ></div>
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 border-r border-slate-100 dark:border-slate-800 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } shadow-[2px_0_12px_rgba(0,0,0,0.02)] dark:shadow-none`}
      >
        {/* Header Branding */}
        <div className="p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm shadow-indigo-200 dark:shadow-none">
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" stroke="currentColor" strokeWidth="1.5">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c3 3 9 3 12 0v-5" fill="none" />
                <circle cx="12" cy="10" r="1.5" className="fill-white" />
              </svg>
            </div>
            <div>
              <span className="font-extrabold text-sm text-slate-900 dark:text-white tracking-tight">
                CampusPilot <span className="text-indigo-600 dark:text-indigo-400">AI</span>
              </span>
              <span className="block text-[10px] text-slate-400 font-medium leading-none mt-0.5">
                Your Smart Campus Companion
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-900 dark:text-white"
          >
            ✕
          </button>
        </div>

        {/* Links Navigation */}
        <nav className="flex-1 overflow-y-auto px-3.5 py-2 space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.path + link.name}
                to={link.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-[#ede9fe] text-[#5b50e6] dark:bg-indigo-950/60 dark:text-indigo-300 font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{link.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Footer: User Profile & Settings */}
        <div className="p-3 border-t border-slate-100 dark:border-slate-800/80 space-y-1">
          <NavLink
            to="/student/profile"
            onClick={onClose}
            className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group"
          >
            <div className="flex items-center gap-2.5 truncate">
              <img
                src={user?.avatar_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces"}
                alt="Profile"
                className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
              <div className="truncate text-left">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate">
                  {displayName}
                </p>
                <p className="text-[10px] text-slate-400 truncate">
                  {displayDept}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 shrink-0" />
          </NavLink>

          <NavLink
            to="/student/profile"
            onClick={onClose}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            <Settings className="w-4 h-4 text-slate-400" />
            <span>Settings</span>
          </NavLink>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
