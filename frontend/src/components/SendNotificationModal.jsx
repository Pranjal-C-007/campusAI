import React, { useState, useEffect } from 'react';
import { X, Send, Users, BookOpen, Building2, User as UserIcon, Globe } from 'lucide-react';
import { notificationService } from '../services/campusService';
import { useNotifications } from '../contexts/NotificationContext';

const SendNotificationModal = ({ isOpen, onClose }) => {
  const { createNotification } = useNotifications();
  const [targets, setTargets] = useState({ courses: [], departments: [], roles: ['STUDENT', 'FACULTY', 'ADMIN'], users: [] });
  const [targetType, setTargetType] = useState('ALL');
  const [targetId, setTargetId] = useState('');
  const [targetRole, setTargetRole] = useState('STUDENT');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState('NORMAL');
  const [notificationType, setNotificationType] = useState('ANNOUNCEMENT');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setSuccess('');
    notificationService
      .getTargets()
      .then((data) => {
        setTargets(data);
      })
      .catch(() => {
        setError('Could not load notification targets.');
      });
  }, [isOpen]);

  if (!isOpen) return null;

  const targetOptions = [
    { id: 'ALL', label: 'Everyone', icon: Globe },
    { id: 'COURSE', label: 'Course', icon: BookOpen },
    { id: 'DEPARTMENT', label: 'Department', icon: Building2 },
    { id: 'ROLE', label: 'Role', icon: Users },
    { id: 'USER', label: 'Single User', icon: UserIcon },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!title.trim() || !message.trim()) {
      setError('Title and message are required.');
      return;
    }

    const payload = {
      title: title.trim(),
      message: message.trim(),
      notification_type: notificationType,
      priority,
      target_type: targetType,
      channels: ['IN_APP'],
    };

    if (targetType === 'USER') {
      if (!targetId) {
        setError('Please select a user.');
        return;
      }
      payload.user_id = Number(targetId);
    } else if (targetType === 'COURSE' || targetType === 'DEPARTMENT') {
      if (!targetId) {
        setError(`Please select a ${targetType.toLowerCase()}.`);
        return;
      }
      payload.target_id = Number(targetId);
    } else if (targetType === 'ROLE') {
      payload.target_role = targetRole;
    }

    setSubmitting(true);
    try {
      const res = await createNotification(payload);
      setSuccess(`Sent to ${res.recipient_count} recipient(s) (${res.target_label}).`);
      setTitle('');
      setMessage('');
      setTimeout(() => {
        onClose();
      }, 900);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to dispatch notification.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-white">Broadcast Notification</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Deliver realtime alerts to a user, course, department, or everyone</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Target Scope Pills */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Target Audience</label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {targetOptions.map((opt) => {
                const Icon = opt.icon;
                const active = targetType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setTargetType(opt.id);
                      setTargetId('');
                    }}
                    className={`flex flex-col items-center justify-center gap-1 p-2 rounded-xl border text-[11px] font-semibold transition-all ${
                      active
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                        : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Conditional Target Selector */}
          {targetType === 'COURSE' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Select Course</label>
              <select
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              >
                <option value="">Choose a course...</option>
                {targets.courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.code} — {c.title}</option>
                ))}
              </select>
            </div>
          )}

          {targetType === 'DEPARTMENT' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Select Department</label>
              <select
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              >
                <option value="">Choose a department...</option>
                {targets.departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.code} — {d.name}</option>
                ))}
              </select>
            </div>
          )}

          {targetType === 'ROLE' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Select Role</label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              >
                {targets.roles.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          )}

          {targetType === 'USER' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Select Recipient</label>
              <select
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              >
                <option value="">Choose a user...</option>
                {targets.users.map((u) => (
                  <option key={u.id} value={u.id}>{u.full_name} ({u.role})</option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Category</label>
              <select
                value={notificationType}
                onChange={(e) => setNotificationType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              >
                <option value="ANNOUNCEMENT">Announcement</option>
                <option value="DEADLINE">Deadline</option>
                <option value="EVENT">Event</option>
                <option value="COURSE_UPDATE">Course Update</option>
                <option value="ROOM_CHANGE">Room Change</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              >
                <option value="NORMAL">Normal</option>
                <option value="IMPORTANT">Important</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., CS601 Lab Room Shifted to A-301"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Message</label>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write the notification details..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
            />
          </div>

          {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
          {success && <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{success}</p>}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? 'Sending...' : 'Send Notification'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SendNotificationModal;
