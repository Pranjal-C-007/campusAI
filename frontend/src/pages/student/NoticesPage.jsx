import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Sparkles,
  Search,
  ChevronRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Circle,
  PlusCircle,
  Edit3,
  Trash2,
  Paperclip,
  Calendar,
  Building2,
  Clock,
  Archive,
  AlertTriangle
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { authService, noticeService } from '../../services/campusService';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import ErrorState from '../../components/ErrorState';
import NoticeFormModal from '../../components/NoticeFormModal';
import { NOTICE_CATEGORIES, getCategoryBadgeClass } from '../../constants/noticeOptions';

const NoticesPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [notices, setNotices] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [viewMode, setViewMode] = useState('ALL'); // ALL, UNREAD, BOOKMARKED, ARCHIVED

  // Admin / Faculty form modal
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const canManage = user?.role === 'ADMIN' || user?.role === 'FACULTY';
  const detailBasePath =
    user?.role === 'ADMIN' ? '/admin/notices' : user?.role === 'FACULTY' ? '/faculty/notices' : '/student/notices';

  useEffect(() => {
    authService.getDepartments().then(setDepartments).catch(() => {});
  }, []);

  const fetchNotices = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await noticeService.getNotices({
        search: search.trim() || undefined,
        category: categoryFilter !== 'ALL' ? categoryFilter : undefined,
        priority: priorityFilter !== 'ALL' ? priorityFilter : undefined,
        department_id: departmentFilter || undefined,
        date_from: dateFilter || undefined,
        date_to: dateFilter || undefined,
        unread_only: viewMode === 'UNREAD' ? true : undefined,
        bookmarked_only: viewMode === 'BOOKMARKED' ? true : undefined,
        archived_only: viewMode === 'ARCHIVED' && canManage ? true : undefined,
      });
      setNotices(data);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to load notices.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotices();
  }, [search, categoryFilter, priorityFilter, departmentFilter, dateFilter, viewMode]);

  const handleToggleRead = async (e, notice) => {
    e.stopPropagation();
    try {
      const res = await noticeService.markRead(notice.id, !notice.is_read);
      setNotices((prev) =>
        prev.map((n) => (n.id === notice.id ? { ...n, is_read: res.is_read } : n))
      );
      if (viewMode === 'UNREAD' && res.is_read) {
        setNotices((prev) => prev.filter((n) => n.id !== notice.id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleBookmark = async (e, notice) => {
    e.stopPropagation();
    try {
      const res = await noticeService.toggleBookmark(notice.id);
      setNotices((prev) =>
        prev.map((n) => (n.id === notice.id ? { ...n, is_bookmarked: res.is_bookmarked } : n))
      );
      if (viewMode === 'BOOKMARKED' && !res.is_bookmarked) {
        setNotices((prev) => prev.filter((n) => n.id !== notice.id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (e, noticeId) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to permanently delete this notice?')) return;
    try {
      await noticeService.deleteNotice(noticeId);
      setToastMsg('Notice deleted successfully.');
      fetchNotices();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to delete notice.');
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Digital Campus Notice Board & AI Extraction
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Campus Circulars & Notices
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Categorized, department-targeted announcements with AI summaries, bookmarks, and auto-expiry archiving.
          </p>
        </div>

        {canManage && (
          <button
            onClick={() => {
              setEditingNotice(null);
              setFormModalOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs sm:text-sm transition-all flex items-center gap-1.5 self-start shadow-glow-sm"
          >
            <PlusCircle className="w-4 h-4" />
            Publish Notice
          </button>
        )}
      </div>

      {toastMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-center justify-between">
          <span>{toastMsg}</span>
          <button onClick={() => setToastMsg('')}>✕</button>
        </div>
      )}

      {/* View Mode Tabs & Category Pills */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL', label: 'All Active' },
              { id: 'UNREAD', label: 'Unread' },
              { id: 'BOOKMARKED', label: 'Bookmarked' },
              ...(canManage ? [{ id: 'ARCHIVED', label: 'Archived / Expired' }] : []),
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setViewMode(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  viewMode === tab.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search title, text, category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 w-52 sm:w-64"
              />
            </div>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">All Priorities</option>
              <option value="NORMAL">Normal</option>
              <option value="IMPORTANT">Important</option>
              <option value="URGENT">Urgent</option>
            </select>

            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-indigo-500"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} - {d.name}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              title="Filter by publication date"
              className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-indigo-500"
            />
            {dateFilter && (
              <button
                onClick={() => setDateFilter('')}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Clear date
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Chips */}
        <div className="flex flex-wrap items-center gap-2">
          {['ALL', ...NOTICE_CATEGORIES].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border transition-all ${
                categoryFilter === cat
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-300 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/40'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-300'
              }`}
            >
              {cat === 'ALL' ? 'All Categories' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Notices Feed */}
      {errorMsg ? (
        <ErrorState title="Error loading notices" message={errorMsg} onRetry={fetchNotices} />
      ) : loading ? (
        <LoadingSkeleton count={3} />
      ) : notices.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No notices found"
          description="No announcements match your selected filters or department targeting."
        />
      ) : (
        <div className="space-y-4">
          {notices.map((notice) => {
            const isUrgent = notice.priority === 'URGENT' || notice.category === 'Urgent';
            const isImportant = notice.priority === 'IMPORTANT';
            const canEditThis =
              user?.role === 'ADMIN' || (user?.role === 'FACULTY' && notice.publisher_id === user?.id);

            return (
              <div
                key={notice.id}
                onClick={() => navigate(`${detailBasePath}/${notice.id}`)}
                className={`glass-panel glass-panel-hover p-5 sm:p-6 rounded-3xl border cursor-pointer transition-all ${
                  isUrgent
                    ? 'border-l-4 border-l-rose-500 border-rose-200/80 dark:border-rose-500/30 bg-rose-50/30 dark:bg-rose-950/10'
                    : isImportant
                    ? 'border-l-4 border-l-amber-500 border-amber-200/80 dark:border-amber-500/30'
                    : 'border-slate-100 dark:border-slate-800'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-3 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {!notice.is_read && (
                        <span
                          className="w-2.5 h-2.5 rounded-full bg-indigo-600 shrink-0"
                          title="Unread notice"
                        ></span>
                      )}
                      {isUrgent && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold uppercase">
                          <AlertTriangle className="w-3 h-3" /> Urgent
                        </span>
                      )}
                      <StatusBadge status={notice.priority} />
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getCategoryBadgeClass(
                          notice.category
                        )}`}
                      >
                        {notice.category}
                      </span>
                      {notice.is_archived && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-semibold">
                          <Archive className="w-3 h-3" /> Archived
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                      {notice.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-indigo-500" />
                        {notice.department_name}
                      </span>
                      <span>
                        Audience: <strong className="text-slate-700 dark:text-slate-300">{notice.target_audience}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        Published {new Date(notice.created_at).toLocaleDateString()}
                      </span>
                      {notice.expiry_date && (
                        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                          <Clock className="w-3.5 h-3.5" />
                          Expires {new Date(notice.expiry_date).toLocaleDateString()}
                        </span>
                      )}
                      {notice.attachment_url && (
                        <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-medium">
                          <Paperclip className="w-3.5 h-3.5" />
                          {notice.attachment_name || 'Attachment'}
                        </span>
                      )}
                    </div>

                    {notice.summary ? (
                      <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-500/20 text-xs">
                        <p className="text-indigo-600 dark:text-indigo-300 font-semibold mb-1.5 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          AI Summary:
                        </p>
                        <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{notice.summary.summary}</p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 pt-2.5 border-t border-indigo-100 dark:border-slate-800/80 text-[11px]">
                          <div>
                            <span className="text-slate-500 dark:text-slate-400 block">Date</span>
                            <strong className="text-slate-800 dark:text-slate-200">{notice.summary.event_date || 'Not specified'}</strong>
                          </div>
                          <div>
                            <span className="text-slate-500 dark:text-slate-400 block">Venue</span>
                            <strong className="text-slate-800 dark:text-slate-200">{notice.summary.venue || 'Not specified'}</strong>
                          </div>
                          <div>
                            <span className="text-slate-500 dark:text-slate-400 block">Deadline</span>
                            <strong className="text-amber-600 dark:text-amber-400">{notice.summary.deadline || 'None specified'}</strong>
                          </div>
                          <div>
                            <span className="text-slate-500 dark:text-slate-400 block">Eligibility</span>
                            <strong className="text-slate-800 dark:text-slate-200">{notice.summary.eligibility || notice.target_audience}</strong>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{notice.content}</p>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className="flex lg:flex-col items-center lg:items-end justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => handleToggleRead(e, notice)}
                        title={notice.is_read ? 'Mark as unread' : 'Mark as read'}
                        className={`p-2 rounded-xl border text-xs transition-colors ${
                          notice.is_read
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                            : 'bg-white dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700 hover:text-indigo-600'
                        }`}
                      >
                        {notice.is_read ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => handleToggleBookmark(e, notice)}
                        title={notice.is_bookmarked ? 'Remove bookmark' : 'Bookmark notice'}
                        className={`p-2 rounded-xl border text-xs transition-colors ${
                          notice.is_bookmarked
                            ? 'bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30'
                            : 'bg-white dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700 hover:text-amber-600'
                        }`}
                      >
                        {notice.is_bookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                      </button>

                      {canEditThis && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingNotice(notice);
                              setFormModalOpen(true);
                            }}
                            title="Edit notice"
                            className="p-2 rounded-xl border bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 border-slate-200 dark:border-slate-700 hover:border-indigo-400"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDelete(e, notice.id)}
                            title="Delete notice"
                            className="p-2 rounded-xl border bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 border-slate-200 dark:border-slate-700 hover:border-rose-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 text-xs font-semibold pt-2">
                      View Details <ChevronRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <NoticeFormModal
        isOpen={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setEditingNotice(null);
        }}
        initialNotice={editingNotice}
        onSaved={() => {
          setToastMsg(editingNotice ? 'Notice updated successfully.' : 'Notice published successfully.');
          fetchNotices();
        }}
      />
    </div>
  );
};

export default NoticesPage;
