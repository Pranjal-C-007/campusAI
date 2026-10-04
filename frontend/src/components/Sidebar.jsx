import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Search,
  HelpCircle,
  FileText,
  DoorOpen,
  MapPin,
  Users,
  Bus,
  BookOpen,
  ShieldAlert,
  User,
  PlusCircle,
  Settings,
  BarChart3,
  CalendarCheck,
  Building
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const role = user?.role || 'STUDENT';

  const studentLinks = [
    { name: 'Dashboard', path: '/student/dashboard', icon: LayoutDashboard },
    { name: 'AI Lost & Found', path: '/student/lost-found', icon: HelpCircle },
    { name: 'Notices & Summaries', path: '/student/notices', icon: FileText },
    { name: 'Classrooms & Labs', path: '/student/rooms', icon: DoorOpen },
    { name: 'Campus Navigation', path: '/student/navigation', icon: MapPin },
    { name: 'AI Team Builder', path: '/student/team-builder', icon: Users },
    { name: 'Bus Information', path: '/student/buses', icon: Bus },
    { name: 'Study Spots', path: '/student/study-spots', icon: BookOpen },
    { name: 'Emergency SOS', path: '/student/sos', icon: ShieldAlert },
    { name: 'My Profile', path: '/student/profile', icon: User },
  ];

  const facultyLinks = [
    { name: 'Faculty Dashboard', path: '/faculty/dashboard', icon: LayoutDashboard },
    { name: 'Campus Notices', path: '/faculty/notices', icon: FileText },
    { name: 'Publish Notice (AI)', path: '/faculty/notices/create', icon: PlusCircle },
    { name: 'Room Availability', path: '/faculty/rooms', icon: DoorOpen },
    { name: 'My Profile', path: '/student/profile', icon: User },
  ];

  const adminLinks = [
    { name: 'Admin Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Campus Analytics', path: '/admin/analytics', icon: BarChart3 },
    { name: 'Manage Users', path: '/admin/users', icon: Users },
    { name: 'Manage Rooms', path: '/admin/rooms', icon: DoorOpen },
    { name: 'Manage Notices', path: '/admin/notices', icon: FileText },
    { name: 'Lost & Found Vault', path: '/admin/lost-found', icon: HelpCircle },
    { name: 'Manage Buses', path: '/admin/buses', icon: Bus },
    { name: 'Manage Study Spots', path: '/admin/study-spots', icon: BookOpen },
    { name: 'Emergency Dispatch', path: '/admin/emergency', icon: ShieldAlert },
  ];

  let links = studentLinks;
  if (role === 'ADMIN') links = adminLinks;
  else if (role === 'FACULTY') links = facultyLinks;

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        ></div>
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 glass-panel border-r border-slate-800/80 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-glow-sm">
              CP
            </div>
            <div>
              <span className="font-bold text-sm text-white tracking-tight">CampusPilot</span>
              <span className="block text-[10px] text-slate-400 font-medium">Smart Navigation</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        {/* Links Navigation */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          <p className="px-3 pt-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            {role} PORTAL
          </p>

          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.path}
                to={link.path}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-glow-sm font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{link.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Footer info */}
        <div className="p-4 border-t border-slate-800/80 text-xs text-slate-400">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-300">CampusPilot AI</span>
            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-400">v1.0</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Final-Year Capstone Project</p>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
