import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Send,
  AlertCircle,
  Upload,
  Paperclip,
  X
} from 'lucide-react';
import { authService, noticeService } from '../../services/campusService';
import { NOTICE_CATEGORIES, TARGET_GROUP_OPTIONS } from '../../constants/noticeOptions';

const CreateNoticePage = () => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('General');
  const [priority, setPriority] = useState('NORMAL');
  const [departmentId, setDepartmentId] = useState('');
  const [targetGroup, setTargetGroup] = useState('ALL');
  const [expiryDate, setExpiryDate] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [departments, setDepartments] = useState([]);
  const [preview, setPreview] = useState(null);
  const [summarizing, setSummarizing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    authService.getDepartments().then(setDepartments).catch(() => { });
  }, []);

  const handleAttachmentUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg('');
    try {
      const res = await noticeService.uploadAttachment(file);
      setAttachmentUrl(res.attachment_url);
      setAttachmentName(res.attachment_name);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Attachment upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleTestSummarize = async () => {
    if (!content.trim()) return;
    setSummarizing(true);
    setErrorMsg('');
    try {
      const res = await noticeService.summarizeText({
        text: content,
        title_hint: title || undefined
      });
      setPreview(res.result);
      if (!title && res.result.extracted_title) {
        setTitle(res.result.extracted_title);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('AI text extraction failed. Please try again.');
    } finally {
      setSummarizing(false);
    }
  };

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setPublishing(true);
    setErrorMsg('');

    const groupObj = TARGET_GROUP_OPTIONS.find((g) => g.value === targetGroup);

    try {
      await noticeService.createNotice({
        title: title.trim(),
        content: content.trim(),
        category,
        priority,
        department_id: departmentId ? parseInt(departmentId, 10) : null,
        target_group: targetGroup,
        target_audience: groupObj ? groupObj.audienceLabel : 'ALL',
        expiry_date: expiryDate ? `${expiryDate}T23:59:59` : null,
        attachment_url: attachmentUrl || null,
        attachment_name: attachmentName || null,
        auto_summarize: true
      });
      navigate('/faculty/notices');
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to publish notice.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-6 pb-12 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-semibold mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          AI Notice Summarizer Pipeline
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Publish Official Notice & AI Circular
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Categorize, target specific departments or student groups, attach circulars, and auto-generate AI summaries.
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Publishing Form */}
      <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-6">
        <form onSubmit={handlePublish} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Notice Title</label>
            <input
              type="text"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Annual Tech Symposium & Hackathon 2026"
              className="w-full px-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              >
                {NOTICE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Priority Level</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              >
                <option value="NORMAL">Normal</option>
                <option value="IMPORTANT">Important</option>
                <option value="URGENT">Urgent (Campus Alert)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Expiry Date (Auto-Archive)</label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Target Department</label>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Target Audience / Group</label>
              <select
                value={targetGroup}
                onChange={(e) => setTargetGroup(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              >
                {TARGET_GROUP_OPTIONS.map((g) => (
                  <option key={g.value} value={g.value}>{g.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Notice Full Text Content
              </label>
              <button
                type="button"
                onClick={handleTestSummarize}
                disabled={summarizing || !content.trim()}
                className="text-xs text-amber-600 dark:text-amber-400 hover:underline font-semibold flex items-center gap-1 disabled:opacity-40"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {summarizing ? 'Analyzing with AI...' : 'Preview AI Extraction'}
              </button>
            </div>
            <textarea
              required
              minLength={10}
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste announcement body. Mention event date, timings, venue, eligibility, and deadline for the AI to extract automatically..."
              className="w-full px-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-amber-500 leading-relaxed"
            />
          </div>

          {/* Attachment */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <Paperclip className="w-4 h-4 text-amber-500" />
              {attachmentUrl ? (
                <span className="font-semibold text-indigo-600 dark:text-indigo-400">{attachmentName}</span>
              ) : (
                <span>Optional attachment (PDF, DOC/DOCX, TXT, PNG, JPG — max 5 MB)</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {attachmentUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setAttachmentUrl('');
                    setAttachmentName('');
                  }}
                  className="p-1 text-slate-400 hover:text-rose-500"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <label className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : 'Attach File'}</span>
                <input
                  type="file"
                  accept=".pdf,.txt,.doc,.docx,.png,.jpg,.jpeg"
                  onChange={handleAttachmentUpload}
                  className="hidden"
                  disabled={uploading}
                />
              </label>
            </div>
          </div>

          {/* AI Extraction Preview Card */}
          {preview && (
            <div className="p-5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-500/30 space-y-3">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold text-xs">
                <Sparkles className="w-4 h-4" />
                AI Extraction Preview:
              </div>

              <p className="text-xs text-slate-800 dark:text-slate-200">
                <strong className="text-amber-700 dark:text-amber-300">Summary: </strong>
                {preview.summary}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-amber-200 dark:border-amber-500/20 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block">Date</span>
                  <span className="text-slate-900 dark:text-white">{preview.event_date}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block">Time</span>
                  <span className="text-slate-900 dark:text-white">{preview.event_time}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block">Venue</span>
                  <span className="text-slate-900 dark:text-white">{preview.venue}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block">Deadline</span>
                  <span className="text-amber-600 dark:text-amber-400 font-semibold">{preview.deadline}</span>
                </div>
              </div>

              <div className="pt-1 text-xs">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block">Action Item</span>
                <span className="text-slate-700 dark:text-slate-300">{preview.required_action}</span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={publishing || uploading}
            className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm transition-all duration-200 shadow-glow-sm flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{publishing ? 'Publishing & Notifying Campus...' : 'Publish Official Notice'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateNoticePage;
