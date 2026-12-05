import React, { useState, useEffect } from 'react';
import { Upload, Sparkles, AlertCircle, Paperclip, X } from 'lucide-react';
import Modal from './Modal';
import { authService, noticeService } from '../services/campusService';
import { NOTICE_CATEGORIES, TARGET_GROUP_OPTIONS } from '../constants/noticeOptions';

const NoticeFormModal = ({ isOpen, onClose, initialNotice = null, onSaved }) => {
  const [departments, setDepartments] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('General');
  const [priority, setPriority] = useState('NORMAL');
  const [departmentId, setDepartmentId] = useState('');
  const [targetGroup, setTargetGroup] = useState('ALL');
  const [expiryDate, setExpiryDate] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    authService.getDepartments().then(setDepartments).catch(() => {});
  }, []);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      if (initialNotice) {
        setTitle(initialNotice.title || '');
        setContent(initialNotice.content || '');
        setCategory(initialNotice.category || 'General');
        setPriority(initialNotice.priority || 'NORMAL');
        setDepartmentId(initialNotice.department_id ? String(initialNotice.department_id) : '');
        setTargetGroup(initialNotice.target_group || 'ALL');
        setExpiryDate(
          initialNotice.expiry_date ? new Date(initialNotice.expiry_date).toISOString().slice(0, 10) : ''
        );
        setAttachmentUrl(initialNotice.attachment_url || '');
        setAttachmentName(initialNotice.attachment_name || '');
      } else {
        setTitle('');
        setContent('');
        setCategory('General');
        setPriority('NORMAL');
        setDepartmentId('');
        setTargetGroup('ALL');
        setExpiryDate('');
        setAttachmentUrl('');
        setAttachmentName('');
      }
    }
  }, [isOpen, initialNotice]);

  const handleFileChange = async (e) => {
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    setSaving(true);
    setErrorMsg('');
    const groupObj = TARGET_GROUP_OPTIONS.find((g) => g.value === targetGroup);
    const payload = {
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
    };

    try {
      if (initialNotice) {
        await noticeService.updateNotice(initialNotice.id, { ...payload, re_summarize: true });
      } else {
        await noticeService.createNotice({ ...payload, auto_summarize: true });
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to save notice.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialNotice ? 'Edit Official Notice' : 'Publish Official Notice'}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Notice Title
          </label>
          <input
            type="text"
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Semester 6 Project Evaluation Schedule"
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            >
              {NOTICE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="NORMAL">Normal</option>
              <option value="IMPORTANT">Important</option>
              <option value="URGENT">Urgent</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Expiry Date
            </label>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Target Department
            </label>
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="">All Campus Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Target Student / Campus Group
            </label>
            <select
              value={targetGroup}
              onChange={(e) => setTargetGroup(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            >
              {TARGET_GROUP_OPTIONS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Announcement Description & Circular Details
          </label>
          <textarea
            required
            minLength={10}
            rows={5}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Include event dates, venue, eligibility, deadlines, and required student actions for automatic AI extraction..."
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 leading-relaxed"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <Paperclip className="w-4 h-4 text-indigo-500" />
            {attachmentUrl ? (
              <span className="font-medium text-indigo-600 dark:text-indigo-400">
                {attachmentName || 'Attachment ready'}
              </span>
            ) : (
              <span>Attach circular PDF, image, or document (max 5 MB)</span>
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
                title="Remove attachment"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <label className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-400 cursor-pointer flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Uploading...' : 'Upload File'}</span>
              <input
                type="file"
                accept=".pdf,.txt,.doc,.docx,.png,.jpg,.jpeg"
                onChange={handleFileChange}
                className="hidden"
                disabled={uploading}
              />
            </label>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || uploading}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center gap-1.5 disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving & Summarizing...' : initialNotice ? 'Save Changes' : 'Publish Notice'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default NoticeFormModal;
