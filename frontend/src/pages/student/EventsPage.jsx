import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Search,
  PlusCircle,
  Bell,
  BellOff,
  CheckCircle2,
  XCircle,
  Edit3,
  Paperclip,
  Download,
  Upload,
  AlertCircle,
  Sparkles,
  UserCheck,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { authService, eventService } from '../../services/campusService';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSkeleton from '../../components/LoadingSkeleton';
import ErrorState from '../../components/ErrorState';

const EVENT_CATEGORIES = [
  'Technical',
  'Cultural',
  'Sports',
  'Workshops',
  'Seminars',
  'Hackathons',
  'Placement activities',
];

const toLocalInput = (isoStr) => {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const EventsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  // Filters
  const [statusTab, setStatusTab] = useState('ALL'); // ALL, UPCOMING, ONGOING, COMPLETED, REGISTERED
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  // Detail & Form Modals
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [formError, setFormError] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Technical',
    start_datetime: '',
    end_datetime: '',
    venue: '',
    organizer: '',
    department_id: '',
    capacity: 100,
    registration_deadline: '',
    image_url: '',
    attachment_url: '',
    attachment_name: '',
    publish_notice: true,
  });

  const canManage = user?.role === 'ADMIN' || user?.role === 'FACULTY';

  useEffect(() => {
    authService.getDepartments().then(setDepartments).catch(() => {});
  }, []);

  const fetchEvents = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const params = {
        search: search.trim() || undefined,
        category: categoryFilter !== 'ALL' ? categoryFilter : undefined,
        status_filter: statusTab !== 'ALL' && statusTab !== 'REGISTERED' ? statusTab : undefined,
        registered_only: statusTab === 'REGISTERED' ? true : undefined,
      };
      const data = await eventService.getEvents(params);
      setEvents(data);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'Failed to load campus events.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [statusTab, categoryFilter, search]);

  const openCreateModal = () => {
    setEditingEvent(null);
    setFormError('');
    setForm({
      title: '',
      description: '',
      category: 'Technical',
      start_datetime: '',
      end_datetime: '',
      venue: '',
      organizer: user?.full_name || 'Campus Administration',
      department_id: '',
      capacity: 100,
      registration_deadline: '',
      image_url: '',
      attachment_url: '',
      attachment_name: '',
      publish_notice: true,
    });
    setFormOpen(true);
  };

  const openEditModal = (ev) => {
    setEditingEvent(ev);
    setFormError('');
    setForm({
      title: ev.title,
      description: ev.description,
      category: ev.category,
      start_datetime: toLocalInput(ev.start_datetime),
      end_datetime: toLocalInput(ev.end_datetime),
      venue: ev.venue,
      organizer: ev.organizer,
      department_id: ev.department_id ? String(ev.department_id) : '',
      capacity: ev.capacity,
      registration_deadline: toLocalInput(ev.registration_deadline),
      image_url: ev.image_url || '',
      attachment_url: ev.attachment_url || '',
      attachment_name: ev.attachment_name || '',
      publish_notice: false,
    });
    setFormOpen(true);
  };

  const handleUpload = async (e, targetField) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    setFormError('');
    try {
      const res = await eventService.uploadFile(file);
      if (targetField === 'image') {
        setForm((prev) => ({ ...prev, image_url: res.file_url }));
      } else {
        setForm((prev) => ({
          ...prev,
          attachment_url: res.file_url,
          attachment_name: res.file_name,
        }));
      }
    } catch (err) {
      setFormError(err.response?.data?.detail || 'File upload failed.');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        start_datetime: form.start_datetime,
        end_datetime: form.end_datetime,
        venue: form.venue.trim(),
        organizer: form.organizer.trim(),
        department_id: form.department_id ? parseInt(form.department_id, 10) : null,
        capacity: parseInt(form.capacity, 10) || 100,
        registration_deadline: form.registration_deadline || null,
        image_url: form.image_url || null,
        attachment_url: form.attachment_url || null,
        attachment_name: form.attachment_name || null,
      };
      if (editingEvent) {
        await eventService.updateEvent(editingEvent.id, payload);
        setToastMsg('Event updated successfully.');
      } else {
        await eventService.createEvent({ ...payload, publish_notice: form.publish_notice });
        setToastMsg('Event created successfully.');
      }
      setFormOpen(false);
      fetchEvents();
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Failed to save event.');
    } finally {
      setSaving(false);
    }
  };

  const handleRegister = async (ev) => {
    setActionLoadingId(ev.id);
    setErrorMsg('');
    try {
      await eventService.registerForEvent(ev.id);
      setToastMsg(`Registered for "${ev.title}". Reminder notifications are active.`);
      await fetchEvents();
      if (selectedEvent?.id === ev.id) {
        const refreshed = await eventService.getEventById(ev.id);
        setSelectedEvent(refreshed);
      }
    } catch (err) {
      setToastMsg(err.response?.data?.detail || 'Registration failed.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancelRegistration = async (ev) => {
    setActionLoadingId(ev.id);
    try {
      const res = await eventService.cancelRegistration(ev.id);
      setToastMsg(res.message);
      await fetchEvents();
      if (selectedEvent?.id === ev.id) {
        const refreshed = await eventService.getEventById(ev.id);
        setSelectedEvent(refreshed);
      }
    } catch (err) {
      setToastMsg(err.response?.data?.detail || 'Unable to cancel registration.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleToggleReminder = async (ev) => {
    setActionLoadingId(ev.id);
    try {
      const res = await eventService.toggleReminder(ev.id);
      setToastMsg(res.message);
      await fetchEvents();
      if (selectedEvent?.id === ev.id) {
        const refreshed = await eventService.getEventById(ev.id);
        setSelectedEvent(refreshed);
      }
    } catch (err) {
      setToastMsg(err.response?.data?.detail || 'Unable to update reminder.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancelEvent = async (ev) => {
    if (!window.confirm(`Cancel "${ev.title}" and notify registered students?`)) return;
    setActionLoadingId(ev.id);
    try {
      await eventService.cancelEvent(ev.id);
      setToastMsg(`Event "${ev.title}" cancelled.`);
      fetchEvents();
      setSelectedEvent(null);
    } catch (err) {
      setToastMsg(err.response?.data?.detail || 'Failed to cancel event.');
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-xs font-semibold mb-2">
            <Calendar className="w-3.5 h-3.5" />
            Campus Events & Registrations
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Campus Events Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Discover workshops, hackathons, seminars, and placement drives with instant seat booking and reminders.
          </p>
        </div>

        {canManage && (
          <button
            onClick={openCreateModal}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs sm:text-sm transition-all flex items-center gap-1.5 self-start shadow-glow-sm"
          >
            <PlusCircle className="w-4 h-4" />
            Create Event
          </button>
        )}
      </div>

      {toastMsg && (
        <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-xs flex items-center justify-between">
          <span>{toastMsg}</span>
          <button onClick={() => setToastMsg('')}>✕</button>
        </div>
      )}

      {/* Status Tabs & Search */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL', label: 'All Events' },
              { id: 'UPCOMING', label: 'Upcoming' },
              { id: 'ONGOING', label: 'Ongoing' },
              { id: 'COMPLETED', label: 'Completed' },
              { id: 'REGISTERED', label: 'My Registered Events' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  statusTab === tab.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, venue, organizer..."
              className="pl-8 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500 w-60"
            />
          </div>
        </div>

        {/* Categories */}
        <div className="flex flex-wrap items-center gap-2">
          {['ALL', ...EVENT_CATEGORIES].map((cat) => (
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

      {/* Events Grid */}
      {errorMsg ? (
        <ErrorState title="Unable to load events" message={errorMsg} onRetry={fetchEvents} />
      ) : loading ? (
        <LoadingSkeleton count={3} />
      ) : events.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={statusTab === 'REGISTERED' ? 'No registered events yet' : 'No matching events found'}
          description={
            statusTab === 'REGISTERED'
              ? 'Register for upcoming campus workshops, hackathons, or seminars to track them here.'
              : 'Try adjusting your category filter or search query.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((ev) => {
            const pct = Math.min(100, Math.round((ev.registered_count / Math.max(1, ev.capacity)) * 100));
            const isHackOrTech = ev.category === 'Hackathons' || ev.category === 'Technical';
            const canEditThis = canManage && (user?.role === 'ADMIN' || ev.created_by_id === user?.id);

            return (
              <div
                key={ev.id}
                className="glass-panel glass-panel-hover rounded-3xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {/* Cover Image */}
                  <div
                    onClick={() => setSelectedEvent(ev)}
                    className="h-40 bg-gradient-to-br from-indigo-500/20 via-purple-500/15 to-cyan-500/20 relative cursor-pointer overflow-hidden"
                  >
                    {ev.image_url && (
                      <img
                        src={ev.image_url}
                        alt={ev.title}
                        className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                      />
                    )}
                    <div className="absolute top-3 left-3 flex items-center gap-2">
                      <StatusBadge status={ev.status} />
                      <span className="px-2.5 py-0.5 rounded-full bg-white/90 dark:bg-slate-900/90 text-slate-800 dark:text-slate-200 text-[11px] font-semibold shadow-sm">
                        {ev.category}
                      </span>
                    </div>
                    {ev.is_registered && (
                      <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center gap-1 shadow">
                        <CheckCircle2 className="w-3 h-3" /> Registered
                      </span>
                    )}
                  </div>

                  {/* Body */}
                  <div className="p-5 space-y-3">
                    <h3
                      onClick={() => setSelectedEvent(ev)}
                      className="text-base font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer line-clamp-2"
                    >
                      {ev.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{ev.description}</p>

                    <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 pt-1">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        <span>
                          {new Date(ev.start_datetime).toLocaleDateString()} •{' '}
                          {new Date(ev.start_datetime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span className="truncate">{ev.venue}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <UserCheck className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                        <span className="truncate">By {ev.organizer}</span>
                      </div>
                    </div>

                    {/* Capacity Bar */}
                    <div className="pt-2 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 dark:text-slate-400">
                          Seats: <strong className="text-slate-800 dark:text-slate-200">{ev.seats_available}</strong> / {ev.capacity} available
                        </span>
                        {ev.is_full && (
                          <span className="text-rose-600 dark:text-rose-400 font-bold">FULL</span>
                        )}
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${ev.is_full ? 'bg-rose-500' : 'bg-indigo-600'}`}
                          style={{ width: `${pct}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="px-5 pb-5 pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800/70">
                  {ev.is_registered ? (
                    <div className="flex items-center gap-2 w-full">
                      <button
                        onClick={() => handleToggleReminder(ev)}
                        disabled={actionLoadingId === ev.id}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 ${
                          ev.reminder_enabled
                            ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {ev.reminder_enabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                        {ev.reminder_enabled ? 'Reminder On' : 'Set Reminder'}
                      </button>
                      {ev.can_cancel && (
                        <button
                          onClick={() => handleCancelRegistration(ev)}
                          disabled={actionLoadingId === ev.id}
                          className="py-2 px-3 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      onClick={() => handleRegister(ev)}
                      disabled={!ev.can_register || actionLoadingId === ev.id}
                      className="flex-1 py-2 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 text-white text-xs font-semibold transition-all"
                    >
                      {ev.status === 'CANCELLED'
                        ? 'Cancelled'
                        : ev.status === 'COMPLETED'
                        ? 'Completed'
                        : ev.is_full
                        ? 'Event Full'
                        : actionLoadingId === ev.id
                        ? 'Registering...'
                        : 'Register Now'}
                    </button>
                  )}

                  <div className="flex items-center justify-between w-full pt-1 text-xs">
                    <button
                      onClick={() => setSelectedEvent(ev)}
                      className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                    >
                      Details
                    </button>
                    {isHackOrTech && ev.status !== 'COMPLETED' && ev.status !== 'CANCELLED' && (
                      <button
                        onClick={() => navigate(`/student/team-builder?event_id=${ev.id}`)}
                        className="text-purple-600 dark:text-purple-400 font-semibold hover:underline flex items-center gap-1"
                      >
                        <Users className="w-3.5 h-3.5" /> Find Teammates
                      </button>
                    )}
                    {canEditThis && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditModal(ev)}
                          className="text-slate-500 hover:text-indigo-600"
                          title="Edit Event"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {ev.status !== 'CANCELLED' && ev.status !== 'COMPLETED' && (
                          <button
                            onClick={() => handleCancelEvent(ev)}
                            className="text-slate-500 hover:text-rose-600"
                            title="Cancel Event"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Event Details Modal */}
      <Modal
        isOpen={!!selectedEvent}
        onClose={() => setSelectedEvent(null)}
        title={selectedEvent?.title || 'Event Details'}
        maxWidth="max-w-2xl"
      >
        {selectedEvent && (
          <div className="space-y-5">
            {selectedEvent.image_url && (
              <img
                src={selectedEvent.image_url}
                alt={selectedEvent.title}
                className="w-full h-52 object-cover rounded-2xl border border-slate-200 dark:border-slate-800"
              />
            )}

            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={selectedEvent.status} />
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-xs font-semibold">
                {selectedEvent.category}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Organizer: <strong className="text-slate-800 dark:text-slate-200">{selectedEvent.organizer}</strong>
              </span>
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
              {selectedEvent.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-400 block uppercase text-[10px] font-bold">Start & End</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {new Date(selectedEvent.start_datetime).toLocaleString()} —{' '}
                  {new Date(selectedEvent.end_datetime).toLocaleString()}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-400 block uppercase text-[10px] font-bold">Venue</span>
                <span className="font-semibold text-slate-900 dark:text-white">{selectedEvent.venue}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-400 block uppercase text-[10px] font-bold">Available Seats</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {selectedEvent.seats_available} of {selectedEvent.capacity} remaining ({selectedEvent.registered_count} registered)
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-400 block uppercase text-[10px] font-bold">Registration Deadline</span>
                <span className="font-semibold text-amber-600 dark:text-amber-400">
                  {selectedEvent.registration_deadline
                    ? new Date(selectedEvent.registration_deadline).toLocaleString()
                    : 'Open until event start'}
                </span>
              </div>
            </div>

            {selectedEvent.attachment_url && (
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <Paperclip className="w-4 h-4 text-indigo-500" />
                  <span>{selectedEvent.attachment_name || 'Event Attachment'}</span>
                </div>
                <a
                  href={selectedEvent.attachment_url}
                  target="_blank"
                  rel="noreferrer"
                  download={selectedEvent.attachment_name || true}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </a>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                {selectedEvent.notice_id && (
                  <button
                    onClick={() => {
                      setSelectedEvent(null);
                      navigate(`/student/notices/${selectedEvent.notice_id}`);
                    }}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> View Notice
                  </button>
                )}
                {(selectedEvent.category === 'Hackathons' || selectedEvent.category === 'Technical') &&
                  selectedEvent.status !== 'COMPLETED' &&
                  selectedEvent.status !== 'CANCELLED' && (
                    <button
                      onClick={() => {
                        setSelectedEvent(null);
                        navigate(`/student/team-builder?event_id=${selectedEvent.id}`);
                      }}
                      className="px-3 py-2 rounded-xl bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-500/30 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Users className="w-3.5 h-3.5" /> Find Team for This Event
                    </button>
                  )}
              </div>

              <div className="flex items-center gap-2">
                {selectedEvent.is_registered ? (
                  <>
                    <button
                      onClick={() => handleToggleReminder(selectedEvent)}
                      className="px-3.5 py-2 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-semibold"
                    >
                      {selectedEvent.reminder_enabled ? 'Reminder Enabled' : 'Enable Reminder'}
                    </button>
                    {selectedEvent.can_cancel && (
                      <button
                        onClick={() => handleCancelRegistration(selectedEvent)}
                        className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                      >
                        Cancel Registration
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    onClick={() => handleRegister(selectedEvent)}
                    disabled={!selectedEvent.can_register}
                    className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold"
                  >
                    {selectedEvent.is_full ? 'Full Capacity' : 'Register Now'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Create / Edit Event Modal (Admin / Faculty) */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingEvent ? 'Update Event' : 'Create Campus Event'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveEvent} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Event Title</label>
            <input
              type="text"
              required
              minLength={3}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Capacity</label>
              <input
                type="number"
                min={1}
                max={5000}
                required
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Department</label>
              <select
                value={form.department_id}
                onChange={(e) => setForm({ ...form, department_id: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Start Date & Time</label>
              <input
                type="datetime-local"
                required
                value={form.start_datetime}
                onChange={(e) => setForm({ ...form, start_datetime: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">End Date & Time</label>
              <input
                type="datetime-local"
                required
                value={form.end_datetime}
                onChange={(e) => setForm({ ...form, end_datetime: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Venue</label>
              <input
                type="text"
                required
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                placeholder="e.g., Auditorium"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Organizer</label>
              <input
                type="text"
                required
                value={form.organizer}
                onChange={(e) => setForm({ ...form, organizer: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Reg. Deadline</label>
              <input
                type="datetime-local"
                value={form.registration_deadline}
                onChange={(e) => setForm({ ...form, registration_deadline: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Description</label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer flex items-center justify-between">
              <span className="truncate text-slate-700 dark:text-slate-300">
                {form.image_url ? 'Banner image uploaded' : 'Upload Event Banner Image'}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                <Upload className="w-3.5 h-3.5" /> Image
              </span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.gif"
                onChange={(e) => handleUpload(e, 'image')}
                className="hidden"
                disabled={uploadingFile}
              />
            </label>

            <label className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer flex items-center justify-between">
              <span className="truncate text-slate-700 dark:text-slate-300">
                {form.attachment_name || 'Upload Brochure / Attachment'}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                <Paperclip className="w-3.5 h-3.5" /> File
              </span>
              <input
                type="file"
                accept=".pdf,.txt,.doc,.docx"
                onChange={(e) => handleUpload(e, 'attachment')}
                className="hidden"
                disabled={uploadingFile}
              />
            </label>
          </div>

          {!editingEvent && (
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.publish_notice}
                onChange={(e) => setForm({ ...form, publish_notice: e.target.checked })}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span>Automatically publish an announcement in Campus Notices (with AI summary)</span>
            </label>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingFile}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : editingEvent ? 'Save Changes' : 'Publish Event'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default EventsPage;
