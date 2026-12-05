import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Circle,
  Calendar,
  Clock,
  Building2,
  Paperclip,
  Download,
  Sparkles,
  Edit3,
  Trash2,
  Users,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { noticeService } from '../../services/campusService';
import StatusBadge from '../../components/StatusBadge';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import ErrorState from '../../components/ErrorState';
import NoticeFormModal from '../../components/NoticeFormModal';
import { getCategoryBadgeClass } from '../../constants/noticeOptions';

const NoticeDetailPage = () => {
  const { noticeId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [editOpen, setEditOpen] = useState(false);

  const isPrivileged = user?.role === 'ADMIN' || (user?.role === 'FACULTY' && notice?.publisher_id === user?.id);
  const baseNoticePath =
    user?.role === 'ADMIN' ? '/admin/notices' : user?.role === 'FACULTY' ? '/faculty/notices' : '/student/notices';

  const loadNotice = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await noticeService.getNoticeById(noticeId);
      setNotice(data);
      if (user && !data.is_read) {
        await noticeService.markRead(noticeId, true).catch(() => {});
        setNotice((prev) => (prev ? { ...prev, is_read: true } : prev));
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Notice could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotice();
  }, [noticeId]);

  const handleToggleRead = async () => {
    if (!notice) return;
    try {
      const res = await noticeService.markRead(notice.id, !notice.is_read);
      setNotice({ ...notice, is_read: res.is_read });
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleBookmark = async () => {
    if (!notice) return;
    try {
      const res = await noticeService.toggleBookmark(notice.id);
      setNotice({ ...notice, is_bookmarked: res.is_bookmarked });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async () => {
    if (!notice || !window.confirm('Are you sure you want to permanently delete this notice?')) return;
    try {
      await noticeService.deleteNotice(notice.id);
      navigate(baseNoticePath);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to delete notice.');
    }
  };

  if (loading) return <LoadingSkeleton count={2} />;
  if (errorMsg) return <ErrorState title="Unable to open notice" message={errorMsg} onRetry={loadNotice} />;
  if (!notice) return null;

  return (
    <div className="space-y-6 pb-12 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => navigate(baseNoticePath)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Notices
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleToggleRead}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
              notice.is_read
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            {notice.is_read ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
            {notice.is_read ? 'Read (Mark Unread)' : 'Mark as Read'}
          </button>

          <button
            onClick={handleToggleBookmark}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
              notice.is_bookmarked
                ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
            }`}
          >
            {notice.is_bookmarked ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
            {notice.is_bookmarked ? 'Bookmarked' : 'Bookmark'}
          </button>

          {isPrivileged && (
            <>
              <button
                onClick={() => setEditOpen(true)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 flex items-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit
              </button>
              <button
                onClick={handleDelete}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </>
          )}
        </div>
      </div>

      {notice.is_archived && (
        <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>This notice has passed its expiry date and is archived from standard student feeds.</span>
        </div>
      )}

      <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-6">
        <div className="space-y-3 border-b border-slate-100 dark:border-slate-800 pb-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={notice.priority} />
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getCategoryBadgeClass(notice.category)}`}>
              {notice.category}
            </span>
            {notice.is_archived && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                Archived
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {notice.title}
          </h1>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-indigo-500 shrink-0" />
              <span className="truncate">
                Dept: <strong className="text-slate-900 dark:text-slate-200">{notice.department_name}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-purple-500 shrink-0" />
              <span className="truncate">
                Target: <strong className="text-slate-900 dark:text-slate-200">{notice.target_audience}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>
                Published: <strong className="text-slate-900 dark:text-slate-200">{new Date(notice.created_at).toLocaleDateString()}</strong>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500 shrink-0" />
              <span>
                Expires:{' '}
                <strong className="text-slate-900 dark:text-slate-200">
                  {notice.expiry_date ? new Date(notice.expiry_date).toLocaleDateString() : 'No expiry'}
                </strong>
              </span>
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Published by <strong className="text-slate-800 dark:text-slate-200">{notice.publisher_name}</strong>
          </p>
        </div>

        {/* AI Summary Snapshot */}
        {notice.summary && (
          <div className="p-5 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-500/30 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300 font-bold text-sm">
                <Sparkles className="w-4 h-4" />
                AI Key Summary & Extracted Information
              </div>
              <Link
                to={`/student/summaries?notice_id=${notice.id}`}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Open in AI Summaries →
              </Link>
              {notice.event_id && (
                <Link
                  to="/student/events"
                  className="text-xs font-semibold text-purple-600 dark:text-purple-400 hover:underline"
                >
                  View Linked Event →
                </Link>
              )}
            </div>

            <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
              {notice.summary.summary}
            </p>

            {notice.summary.key_points?.length > 0 && (
              <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-5">
                {notice.summary.key_points.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-2">
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Date</span>
                <span className="font-semibold text-slate-900 dark:text-white">{notice.summary.event_date || 'Not specified'}</span>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Time</span>
                <span className="font-semibold text-slate-900 dark:text-white">{notice.summary.event_time || 'Not specified'}</span>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Venue</span>
                <span className="font-semibold text-slate-900 dark:text-white">{notice.summary.venue || 'Not specified'}</span>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Deadline</span>
                <span className="font-semibold text-amber-600 dark:text-amber-400">{notice.summary.deadline || 'None specified'}</span>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Eligibility</span>
                <span className="font-semibold text-slate-900 dark:text-white">{notice.summary.eligibility || notice.target_audience}</span>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Action Required</span>
                <span className="font-semibold text-indigo-600 dark:text-indigo-300">{notice.summary.required_action}</span>
              </div>
            </div>
          </div>
        )}

        {/* Full Notice Content */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
            Full Official Circular
          </h3>
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
            {notice.content}
          </div>
        </div>

        {/* Attachment */}
        {notice.attachment_url && (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Paperclip className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {notice.attachment_name || 'Official Circular Attachment'}
                </p>
                <p className="text-[11px] text-slate-500">Attached document from {notice.publisher_name}</p>
              </div>
            </div>
            <a
              href={notice.attachment_url}
              target="_blank"
              rel="noreferrer"
              download={notice.attachment_name || true}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              Download
            </a>
          </div>
        )}
      </div>

      <NoticeFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        initialNotice={notice}
        onSaved={loadNotice}
      />
    </div>
  );
};

export default NoticeDetailPage;
