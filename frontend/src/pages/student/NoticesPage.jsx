import React, { useState, useEffect } from 'react';
import {
  FileText,
  Sparkles,
  Calendar,
  Clock,
  MapPin,
  AlertCircle,
  Search,
  CheckCircle2,
  Users,
  ChevronRight,
  Filter
} from 'lucide-react';
import { noticeService } from '../../services/campusService';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSkeleton from '../../components/LoadingSkeleton';

const NoticesPage = () => {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [selectedNotice, setSelectedNotice] = useState(null);

  const fetchNotices = async () => {
    setLoading(true);
    try {
      const data = await noticeService.getNotices({
        search: search || undefined,
        priority: priorityFilter !== 'ALL' ? priorityFilter : undefined
      });
      setNotices(data);
    } catch (err) {
      console.error('Error fetching notices:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotices();
  }, [search, priorityFilter]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            AI Notice Information Extraction
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Campus Circulars & AI Summaries
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Key event details, dates, venues, deadlines, and action items extracted automatically by AI.
          </p>
        </div>

        {/* Search & Priority Filter */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search circulars..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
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
        </div>
      </div>

      {/* Notices List */}
      {loading ? (
        <LoadingSkeleton count={3} />
      ) : notices.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No notices found"
          description="There are currently no active announcements matching your filters."
        />
      ) : (
        <div className="space-y-4">
          {notices.map((notice) => (
            <div
              key={notice.id}
              className="glass-panel glass-panel-hover p-6 rounded-3xl border border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-6 cursor-pointer"
              onClick={() => setSelectedNotice(notice)}
            >
              <div className="space-y-3 flex-1">
                <div className="flex items-center gap-3">
                  <StatusBadge status={notice.priority} />
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Target: <strong className="text-slate-700 dark:text-slate-300">{notice.target_audience}</strong>
                  </span>
                  <span className="text-xs text-slate-400 dark:text-slate-500">
                    • {new Date(notice.created_at).toLocaleDateString()}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  {notice.title}
                </h3>

                {notice.summary && (
                  <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-500/20 text-xs">
                    <p className="text-indigo-600 dark:text-indigo-300 font-semibold mb-2 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
                      AI Executive Summary:
                    </p>
                    <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{notice.summary.summary}</p>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 pt-3 border-t border-indigo-100 dark:border-slate-800/80 text-[11px]">
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block">Date</span>
                        <strong className="text-slate-800 dark:text-slate-200">{notice.summary.event_date || 'N/A'}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block">Time</span>
                        <strong className="text-slate-800 dark:text-slate-200">{notice.summary.event_time || 'N/A'}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block">Venue</span>
                        <strong className="text-slate-800 dark:text-slate-200">{notice.summary.venue || 'N/A'}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 dark:text-slate-400 block">Deadline</span>
                        <strong className="text-amber-600 dark:text-amber-400">{notice.summary.deadline || 'N/A'}</strong>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="shrink-0 flex items-center gap-2 text-indigo-400 text-xs font-semibold">
                <span>View Full Details</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Notice Detail Modal */}
      <Modal
        isOpen={!!selectedNotice}
        onClose={() => setSelectedNotice(null)}
        title={selectedNotice?.title || 'Notice Details'}
        maxWidth="max-w-2xl"
      >
        {selectedNotice && (
          <div className="space-y-5">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <StatusBadge status={selectedNotice.priority} />
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Audience: <strong className="text-slate-800 dark:text-slate-200">{selectedNotice.target_audience}</strong>
              </span>
            </div>

            {/* AI Structured Data Cards */}
            {selectedNotice.summary && (
              <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/30 space-y-3">
                <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300 font-bold text-sm">
                  <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  AI Structured Snapshot
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold">Event Date</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{selectedNotice.summary.event_date || 'N/A'}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold">Time</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{selectedNotice.summary.event_time || 'N/A'}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold">Venue</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{selectedNotice.summary.venue || 'N/A'}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold">Deadline</span>
                    <span className="font-semibold text-amber-600 dark:text-amber-400">{selectedNotice.summary.deadline || 'N/A'}</span>
                  </div>
                  <div className="col-span-2 p-2.5 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-bold">Required Action</span>
                    <span className="font-semibold text-indigo-700 dark:text-indigo-300">{selectedNotice.summary.required_action}</span>
                  </div>
                </div>
              </div>
            )}

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">Original Announcement</h4>
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
                {selectedNotice.content}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default NoticesPage;
