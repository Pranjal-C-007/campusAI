import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  FileText,
  Upload,
  RefreshCw,
  Copy,
  Check,
  Download,
  Trash2,
  History,
  AlertCircle,
  CheckCircle2,
  BookOpen
} from 'lucide-react';
import { noticeService, summaryService } from '../../services/campusService';
import EmptyState from '../../components/EmptyState';
import LoadingSkeleton from '../../components/LoadingSkeleton';

const LENGTH_OPTIONS = [
  { value: 'short', label: 'Short' },
  { value: 'medium', label: 'Medium' },
  { value: 'detailed', label: 'Detailed' },
];

const AISummariesPage = () => {
  const [searchParams] = useSearchParams();
  const initialNoticeId = searchParams.get('notice_id') || '';

  const [mode, setMode] = useState(initialNoticeId ? 'NOTICE' : 'NOTICE'); // NOTICE, UPLOAD, TEXT
  const [length, setLength] = useState('medium');
  const [notices, setNotices] = useState([]);
  const [selectedNoticeId, setSelectedNoticeId] = useState(initialNoticeId);

  const [uploadFile, setUploadFile] = useState(null);
  const [docTitle, setDocTitle] = useState('');
  const [rawText, setRawText] = useState('');

  const [history, setHistory] = useState([]);
  const [activeSummary, setActiveSummary] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadInitialData = async () => {
    setLoadingHistory(true);
    try {
      const [noticeList, histList] = await Promise.all([
        noticeService.getNotices().catch(() => []),
        summaryService.getHistory().catch(() => []),
      ]);
      setNotices(noticeList);
      setHistory(histList);

      if (initialNoticeId) {
        setSelectedNoticeId(initialNoticeId);
        const existing = histList.find((h) => String(h.notice_id) === String(initialNoticeId));
        if (existing) {
          setActiveSummary(existing);
        } else {
          handleSummarizeNotice(initialNoticeId, 'medium');
        }
      } else {
        if (noticeList.length > 0 && !selectedNoticeId) {
          setSelectedNoticeId(String(noticeList[0].id));
        }
        if (histList.length > 0) {
          setActiveSummary(histList[0]);
        }
      }
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  const handleSummarizeNotice = async (noticeIdOverride = null, lenOverride = null) => {
    const targetId = noticeIdOverride || selectedNoticeId;
    if (!targetId) return;
    setGenerating(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const created = await summaryService.summarizeNotice(targetId, lenOverride || length);
      setActiveSummary(created);
      setHistory((prev) => [created, ...prev.filter((x) => x.id !== created.id)]);
      setSuccessMsg('Notice summarized and saved to your history.');
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to summarize notice.');
    } finally {
      setGenerating(false);
    }
  };

  const handleUploadSummarize = async (e) => {
    e.preventDefault();
    if (!uploadFile) {
      setErrorMsg('Please select a .pdf or .txt document first.');
      return;
    }
    setGenerating(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const created = await summaryService.uploadAndSummarize(uploadFile, length, docTitle);
      setActiveSummary(created);
      setHistory((prev) => [created, ...prev]);
      setUploadFile(null);
      setDocTitle('');
      setSuccessMsg(`Extracted & summarized "${created.file_name || created.title}" successfully.`);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Document processing failed. Ensure the file is a valid PDF or TXT under 5 MB.');
    } finally {
      setGenerating(false);
    }
  };

  const handleTextSummarize = async (e) => {
    e.preventDefault();
    if (rawText.trim().length < 15) {
      setErrorMsg('Please paste at least 15 characters of text to summarize.');
      return;
    }
    setGenerating(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const created = await summaryService.summarizeText({
        title: docTitle.trim() || undefined,
        text: rawText.trim(),
        length,
      });
      setActiveSummary(created);
      setHistory((prev) => [created, ...prev]);
      setSuccessMsg('Text summarized and saved to your history.');
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to summarize text.');
    } finally {
      setGenerating(false);
    }
  };

  const handleRegenerate = async (newLength) => {
    if (!activeSummary) return;
    setRegenerating(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      const updated = await summaryService.regenerateSummary(activeSummary.id, newLength || activeSummary.length);
      setActiveSummary(updated);
      setHistory((prev) => [updated, ...prev.filter((h) => h.id !== updated.id)]);
      setSuccessMsg(`Regenerated ${updated.length} summary.`);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to regenerate summary.');
    } finally {
      setRegenerating(false);
    }
  };

  const handleDeleteHistory = async (e, id) => {
    e.stopPropagation();
    try {
      await summaryService.deleteSummary(id);
      const remaining = history.filter((h) => h.id !== id);
      setHistory(remaining);
      if (activeSummary?.id === id) {
        setActiveSummary(remaining[0] || null);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Could not delete summary.');
    }
  };

  const buildPlainSummaryText = (doc) => {
    if (!doc) return '';
    const bullets = (doc.key_points || []).map((pt) => `- ${pt}`).join('\n');
    return [
      `Title: ${doc.title}`,
      `Summary (${doc.length}):`,
      doc.summary_text,
      '',
      'Key Points:',
      bullets,
      '',
      `Important Dates: ${doc.important_dates || 'Not specified'}`,
      `Deadline: ${doc.deadline || 'None specified'}`,
      `Event Name: ${doc.event_name || doc.title}`,
      `Venue: ${doc.venue || 'Not specified'}`,
      `Eligibility: ${doc.eligibility || 'Not specified'}`,
      `Required Actions: ${doc.required_action || 'Not specified'}`,
    ].join('\n');
  };

  const handleCopy = async () => {
    if (!activeSummary) return;
    try {
      await navigator.clipboard.writeText(buildPlainSummaryText(activeSummary));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMsg('Clipboard copy failed in this browser.');
    }
  };

  const handleDownload = () => {
    if (!activeSummary) return;
    const blob = new Blob([buildPlainSummaryText(activeSummary)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = (activeSummary.title || 'summary').replace(/[^a-z0-9_-]+/gi, '_').slice(0, 40);
    a.download = `${safeName}_${activeSummary.length}_summary.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-600 dark:text-purple-400 text-xs font-semibold mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          Intelligent Circular & Document Analyzer
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          AI Summaries Studio
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Summarize published campus notices or upload PDF/TXT documents with multi-length extraction, side-by-side verification, and saved history.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg('')}>✕</button>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')}>✕</button>
        </div>
      )}

      {/* Generator Card */}
      <div className="glass-panel p-5 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Source Mode Switch */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'NOTICE', label: 'Published Notice', icon: FileText },
              { id: 'UPLOAD', label: 'Upload PDF / TXT', icon: Upload },
              { id: 'TEXT', label: 'Paste Text', icon: BookOpen },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setMode(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                    mode === tab.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Length Selector */}
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-2">Length:</span>
            {LENGTH_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setLength(opt.value)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  length === opt.value
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mode 1: Summarize Published Notice */}
        {mode === 'NOTICE' && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Select Campus Notice
              </label>
              <select
                value={selectedNoticeId}
                onChange={(e) => setSelectedNoticeId(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="">Choose a notice...</option>
                {notices.map((n) => (
                  <option key={n.id} value={n.id}>
                    [{n.category}] {n.title}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => handleSummarizeNotice()}
              disabled={generating || !selectedNoticeId}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              {generating ? 'Generating Summary...' : 'Generate Notice Summary'}
            </button>
          </div>
        )}

        {/* Mode 2: Upload PDF / TXT */}
        {mode === 'UPLOAD' && (
          <form onSubmit={handleUploadSummarize} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Document Title (Optional)
                </label>
                <input
                  type="text"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="Defaults to uploaded filename"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Upload PDF or TXT Document (max 5 MB)
                </label>
                <input
                  type="file"
                  accept=".pdf,.txt"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-200 file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 dark:file:bg-indigo-500/20 dark:file:text-indigo-300 file:font-semibold"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={generating || !uploadFile}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Upload className="w-4 h-4" />
              {generating ? 'Extracting & Summarizing...' : 'Upload & Summarize Document'}
            </button>
          </form>
        )}

        {/* Mode 3: Paste Raw Text */}
        {mode === 'TEXT' && (
          <form onSubmit={handleTextSummarize} className="space-y-3">
            <input
              type="text"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="Optional document title..."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
            <textarea
              rows={4}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste circular, syllabus guidelines, or event rules here..."
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={generating || rawText.trim().length < 15}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              {generating ? 'Analyzing Text...' : 'Summarize Pasted Text'}
            </button>
          </form>
        )}
      </div>

      {/* Main Workspace: History Sidebar + Side-by-Side Summary & Original View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Saved History */}
        <div className="lg:col-span-4 glass-panel p-4 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3 max-h-[680px] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-indigo-500" />
              Saved History ({history.length})
            </span>
          </div>

          {loadingHistory ? (
            <LoadingSkeleton count={2} type="table" />
          ) : history.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">
              Your generated summaries will appear here automatically.
            </p>
          ) : (
            <div className="space-y-2">
              {history.map((item) => {
                const isSelected = activeSummary?.id === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => setActiveSummary(item)}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-start justify-between gap-2 ${
                      isSelected
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-500/40'
                        : 'bg-slate-50/70 dark:bg-slate-950/60 border-slate-100 dark:border-slate-800 hover:border-indigo-300'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                          {item.source_type} • {item.length}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{item.title}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {new Date(item.updated_at || item.created_at).toLocaleString()}
                      </p>
                    </div>
                    <button
                      onClick={(e) => handleDeleteHistory(e, item.id)}
                      className="p-1 text-slate-400 hover:text-rose-600"
                      title="Delete from history"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Side-by-Side Summary + Original Document View */}
        <div className="lg:col-span-8">
          {!activeSummary ? (
            <EmptyState
              icon={Sparkles}
              title="No summary selected"
              description="Choose a notice, upload a PDF/TXT document, or paste text above to generate a structured AI summary."
            />
          ) : (
            <div className="glass-panel p-5 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-5">
              {/* Top Action Bar */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    {activeSummary.source_type} Summary ({activeSummary.length})
                  </span>
                  <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {activeSummary.title}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Regenerate length switcher */}
                  {LENGTH_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => handleRegenerate(opt.value)}
                      disabled={regenerating}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors ${
                        activeSummary.length === opt.value
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}

                  <button
                    onClick={() => handleRegenerate(activeSummary.length)}
                    disabled={regenerating}
                    className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 text-xs font-semibold flex items-center gap-1"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`} />
                    Regenerate
                  </button>

                  <button
                    onClick={handleCopy}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>

                  <button
                    onClick={handleDownload}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </button>
                </div>
              </div>

              {/* Side-by-Side Split: Summary (left) & Original Document (right) */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                {/* Summary & Extracted Info */}
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-500/30 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      AI Summary ({activeSummary.length})
                    </h3>
                    <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                      {activeSummary.summary_text}
                    </p>
                  </div>

                  {activeSummary.key_points?.length > 0 && (
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Key Points
                      </h4>
                      <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                        {activeSummary.key_points.map((pt, i) => (
                          <li key={i}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* 6 Extracted Entities */}
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Important Dates</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{activeSummary.important_dates || 'Not specified'}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Deadlines</span>
                      <span className="font-semibold text-amber-600 dark:text-amber-400">{activeSummary.deadline || 'None specified'}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Event Name</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{activeSummary.event_name || activeSummary.title}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Venue</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{activeSummary.venue || 'Not specified'}</span>
                    </div>
                    <div className="col-span-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Eligibility</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{activeSummary.eligibility || 'Not specified'}</span>
                    </div>
                    <div className="col-span-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Required Actions</span>
                      <span className="font-semibold text-indigo-600 dark:text-indigo-300">{activeSummary.required_action || 'Not specified'}</span>
                    </div>
                  </div>
                </div>

                {/* Original Document Side-by-Side */}
                <div className="flex flex-col h-full">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Original Document / Notice
                    </h3>
                    {activeSummary.file_url && (
                      <a
                        href={activeSummary.file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        Open Original File
                      </a>
                    )}
                  </div>
                  <div className="flex-1 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed max-h-[520px] overflow-y-auto">
                    {activeSummary.original_text}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AISummariesPage;
