import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Camera,
  Upload,
  Send,
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  History,
  X,
  QrCode,
  Loader2,
} from 'lucide-react';
import { maintenanceService } from '../../services/campusService';
import { MaintenanceBadge, QRScannerModal } from './MaintenanceBadges';

const COMPLAINT_CATEGORIES = [
  'HVAC / Cooling',
  'Audio / Visual',
  'IT / Hardware',
  'Electrical',
  'Laboratory Equipment',
  'Plumbing',
  'Civil / Infrastructure',
  'General Maintenance',
];

const ReportComplaintSection = ({
  assets,
  preselectedAsset,
  onClearPreselected,
  onComplaintSubmitted,
  onNotify,
}) => {
  const [form, setForm] = useState({
    asset_id: preselectedAsset?.id ? String(preselectedAsset.id) : '',
    title: '',
    description: '',
    category: '',
    priority: '',
    location_snapshot: preselectedAsset?.location || '',
    image_url: '',
  });

  const [aiPreview, setAiPreview] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);

  useEffect(() => {
    if (preselectedAsset) {
      setForm((prev) => ({
        ...prev,
        asset_id: String(preselectedAsset.id),
        location_snapshot: preselectedAsset.location || prev.location_snapshot,
      }));
    }
  }, [preselectedAsset]);

  const selectedAssetObj = assets.find((a) => String(a.id) === String(form.asset_id)) || null;

  const handleAssetChange = (assetId) => {
    const found = assets.find((a) => String(a.id) === String(assetId));
    setForm((prev) => ({
      ...prev,
      asset_id: assetId,
      location_snapshot: found ? found.location : prev.location_snapshot,
    }));
  };

  const handleScanDetected = async (code) => {
    setScannerOpen(false);
    try {
      const asset = await maintenanceService.lookupAsset(code);
      setForm((prev) => ({
        ...prev,
        asset_id: String(asset.id),
        location_snapshot: asset.location,
      }));
      onNotify?.(`QR matched: ${asset.name} (${asset.asset_code})`);
    } catch (err) {
      onNotify?.(err.response?.data?.detail || `No asset found for QR '${code}'`, 'error');
    }
  };

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const res = await maintenanceService.uploadComplaintImage(file);
      setForm((prev) => ({ ...prev, image_url: res.image_url }));
      onNotify?.('Fault photo uploaded successfully.');
    } catch (err) {
      onNotify?.(err.response?.data?.detail || 'Failed to upload image.', 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleRunAI = async () => {
    if (!form.description.trim() && !form.title.trim()) {
      onNotify?.('Enter a complaint title or problem description first so AI can analyze it.', 'error');
      return;
    }
    setAnalyzing(true);
    try {
      const result = await maintenanceService.analyzeComplaintAI({
        asset_id: form.asset_id ? Number(form.asset_id) : null,
        title: form.title,
        description: form.description || form.title,
      });
      setAiPreview(result);
      setForm((prev) => ({
        ...prev,
        category: prev.category || result.suggested_category,
        priority: prev.priority || result.recommended_priority,
      }));
    } catch (err) {
      onNotify?.('AI analysis failed. Please try again.', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleApplyAI = () => {
    if (!aiPreview) return;
    setForm((prev) => ({
      ...prev,
      category: aiPreview.suggested_category,
      priority: aiPreview.recommended_priority,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await maintenanceService.submitComplaint({
        asset_id: form.asset_id ? Number(form.asset_id) : null,
        title: form.title,
        description: form.description,
        category: form.category || undefined,
        priority: form.priority || undefined,
        location_snapshot: form.location_snapshot || undefined,
        image_url: form.image_url || undefined,
      });

      setForm({
        asset_id: '',
        title: '',
        description: '',
        category: '',
        priority: '',
        location_snapshot: '',
        image_url: '',
      });
      setAiPreview(null);
      onClearPreselected?.();
      onNotify?.(
        `Complaint ${created.ticket_code} submitted (${created.priority} priority, AI categorized as ${created.category}).`
      );
      onComplaintSubmitted?.(created);
    } catch (err) {
      onNotify?.(err.response?.data?.detail || 'Failed to submit complaint.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Complaint Submission Form */}
      <form onSubmit={handleSubmit} className="lg:col-span-7 glass-panel p-5 sm:p-6 rounded-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Report Maintenance Issue
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select a registered asset or scan its QR label, describe the problem, and let AI assist triage.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-300 text-xs font-semibold transition-colors self-start"
          >
            <QrCode className="w-4 h-4" />
            Scan Asset QR
          </button>
        </div>

        {/* Asset Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Campus Asset (Optional / QR Linked)
            </label>
            <select
              value={form.asset_id}
              onChange={(e) => handleAssetChange(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="">General Facility / Select Asset...</option>
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.asset_code} — {a.name} ({a.department})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Room / Exact Location
            </label>
            <input
              type="text"
              value={form.location_snapshot}
              onChange={(e) => setForm({ ...form, location_snapshot: e.target.value })}
              placeholder="e.g., Science Block, Floor 2, Room A-204"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {selectedAssetObj && (
          <div className="p-3 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-500/20 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 mr-2">
                {selectedAssetObj.asset_code}
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {selectedAssetObj.name}
              </span>
              <span className="text-slate-500 dark:text-slate-400 ml-2">
                ({selectedAssetObj.complaint_count || 0} past tickets)
              </span>
            </div>
            <MaintenanceBadge value={selectedAssetObj.condition} kind="condition" />
          </div>
        )}

        {/* Title */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Complaint Title *
          </label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g., AC not cooling and water leaking near socket"
            className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* Description + AI Analyze button */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Problem Description *
            </label>
            <button
              type="button"
              onClick={handleRunAI}
              disabled={analyzing}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold transition-colors disabled:opacity-50"
            >
              {analyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              Analyze with AI
            </button>
          </div>
          <textarea
            rows={4}
            required
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe symptoms, error codes, safety hazards (sparks, leaks, smoke), or how long the equipment has been malfunctioning..."
            className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* Category & Priority (can be AI-filled or overridden) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Issue Category (AI auto-fills if blank)
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="">Let AI Auto-Detect Category</option>
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Priority Level (AI auto-recommends if blank)
            </label>
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="">Let AI Recommend Priority</option>
              <option value="LOW">LOW — Minor / Routine</option>
              <option value="MEDIUM">MEDIUM — Degraded Performance</option>
              <option value="HIGH">HIGH — Urgent / Hazard / Outage</option>
            </select>
          </div>
        </div>

        {/* Image Upload */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Attach Photo Evidence (Optional)
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer transition-colors">
              {uploadingImage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <span>{uploadingImage ? 'Uploading...' : 'Upload Image'}</span>
              <input type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
            </label>

            {form.image_url && (
              <div className="relative inline-flex items-center gap-2 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                <img
                  src={form.image_url}
                  alt="Fault preview"
                  className="w-12 h-12 rounded-lg object-cover"
                />
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold pr-1">
                  Attached
                </span>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, image_url: '' })}
                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
                  title="Remove image"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end gap-3">
          <button
            type="submit"
            disabled={submitting || uploadingImage}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'Submitting Ticket...' : 'Submit Maintenance Complaint'}
          </button>
        </div>
      </form>

      {/* Right: AI Diagnostic Assistant Panel */}
      <div className="lg:col-span-5 space-y-4">
        <div className="glass-panel p-5 sm:p-6 rounded-2xl space-y-4 border border-indigo-100 dark:border-indigo-500/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  AI Complaint Triage Assistant
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Real-time NLP classification & repeat-fault detection
                </p>
              </div>
            </div>
            {aiPreview && (
              <span className="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-[11px] font-bold">
                {Math.round((aiPreview.confidence || 0.8) * 100)}% match
              </span>
            )}
          </div>

          {!aiPreview ? (
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-2.5">
              <Camera className="w-8 h-8 text-indigo-400 mx-auto opacity-80" />
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Describe the issue & click “Analyze with AI”
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                AI will automatically suggest the issue category, recommend Low/Medium/High priority, provide actionable diagnostics, and warn if this asset has repeated historical failures.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Summary Banner */}
              <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-500/20 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                {aiPreview.analysis_summary}
              </div>

              {/* Suggested Category & Recommended Priority */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Suggested Category
                  </span>
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-300">
                    {aiPreview.suggested_category}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Recommended Priority
                  </span>
                  <MaintenanceBadge value={aiPreview.recommended_priority} kind="priority" />
                </div>
              </div>

              {/* Priority Reasons */}
              {aiPreview.priority_reasons?.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Priority Rationale
                  </p>
                  <ul className="space-y-1">
                    {aiPreview.priority_reasons.map((reason, idx) => (
                      <li key={idx} className="text-xs text-slate-600 dark:text-slate-300 flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Suggested Actions */}
              {aiPreview.suggested_actions?.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                    <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                    Suggested Possible Actions
                  </p>
                  <div className="space-y-1.5">
                    {aiPreview.suggested_actions.map((act, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-amber-50/60 dark:bg-amber-500/10 border border-amber-100 dark:border-amber-500/20 text-xs text-slate-700 dark:text-slate-200"
                      >
                        {idx + 1}. {act}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Repeated Historical Issues */}
              <div
                className={`p-3.5 rounded-xl border space-y-2 ${
                  aiPreview.is_repeated_issue
                    ? 'bg-rose-50/70 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30'
                    : 'bg-emerald-50/60 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-bold flex items-center gap-1.5 ${
                      aiPreview.is_repeated_issue
                        ? 'text-rose-700 dark:text-rose-300'
                        : 'text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {aiPreview.is_repeated_issue ? (
                      <AlertTriangle className="w-4 h-4" />
                    ) : (
                      <History className="w-4 h-4" />
                    )}
                    {aiPreview.is_repeated_issue
                      ? `Repeated Issue Detected (${aiPreview.repeat_count} related)`
                      : 'Historical Check Clear'}
                  </span>
                </div>

                {aiPreview.similar_complaints?.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {aiPreview.similar_complaints.slice(0, 3).map((sim) => (
                      <div
                        key={sim.id}
                        className="p-2 rounded-lg bg-white/80 dark:bg-slate-900/70 text-[11px] flex items-center justify-between gap-2"
                      >
                        <div className="truncate">
                          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 mr-1.5">
                            {sim.ticket_code}
                          </span>
                          <span className="text-slate-700 dark:text-slate-200">{sim.title}</span>
                        </div>
                        <span className="shrink-0 text-[10px] font-semibold text-slate-500">
                          {sim.similarity}% • {sim.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleApplyAI}
                className="w-full py-2 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 text-xs font-semibold transition-colors"
              >
                Apply AI Category & Priority to Form
              </button>
            </div>
          )}
        </div>
      </div>

      <QRScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={handleScanDetected}
      />
    </div>
  );
};

export default ReportComplaintSection;
