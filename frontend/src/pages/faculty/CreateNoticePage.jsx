import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Sparkles,
  Send,
  Calendar,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { noticeService } from '../../services/campusService';

const CreateNoticePage = () => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [priority, setPriority] = useState('NORMAL');
  const [targetAudience, setTargetAudience] = useState('ALL');
  const [preview, setPreview] = useState(null);
  const [summarizing, setSummarizing] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();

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
    if (!title || !content) return;
    setPublishing(true);
    setErrorMsg('');

    try {
      await noticeService.createNotice({
        title,
        content,
        priority,
        target_audience: targetAudience,
        auto_summarize: true
      });
      navigate('/faculty/dashboard');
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
          Type or paste official circular text. AI will parse dates, deadlines, venue, and summary before publishing.
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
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
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Annual Tech Symposium & Hackathon 2026"
              className="w-full px-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Target Audience</label>
              <select
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              >
                <option value="ALL">All Students & Faculty</option>
                <option value="Third and Final Year Students">3rd & Final Year Students</option>
                <option value="First Year Students">1st Year Students</option>
                <option value="Computer Science Students">CS / IT Department</option>
                <option value="Faculty & Staff">Faculty Only</option>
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
                className="text-xs text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 font-semibold flex items-center gap-1 disabled:opacity-40"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {summarizing ? 'Analyzing with AI...' : 'Preview AI Extraction'}
              </button>
            </div>
            <textarea
              required
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste announcement body. Mention event date, timings, venue, and deadline for the AI to extract automatically..."
              className="w-full px-3 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-amber-500 leading-relaxed"
            />
          </div>

          {/* AI Extraction Preview Card */}
          {preview && (
            <div className="p-5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-500/30 space-y-3 animate-fadeIn">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold text-xs">
                <Sparkles className="w-4 h-4" />
                AI Extraction Preview:
              </div>

              <p className="text-xs text-slate-800 dark:text-slate-200">
                <strong className="text-amber-800 dark:text-amber-300">Summary: </strong>
                {preview.summary}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-amber-200 dark:border-amber-500/20 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block">Date</span>
                  <span className="text-slate-900 dark:text-white font-medium">{preview.event_date}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block">Time</span>
                  <span className="text-slate-900 dark:text-white font-medium">{preview.event_time}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block">Venue</span>
                  <span className="text-slate-900 dark:text-white font-medium">{preview.venue}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block">Deadline</span>
                  <span className="text-amber-600 dark:text-amber-400 font-semibold">{preview.deadline}</span>
                </div>
              </div>

              <div className="pt-2 text-xs">
                <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block">Action Item</span>
                <span className="text-slate-700 dark:text-slate-300">{preview.required_action}</span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={publishing}
            className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm transition-all duration-200 shadow-glow-sm flex items-center justify-center gap-2"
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
