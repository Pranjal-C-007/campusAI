import React, { useState, useEffect } from 'react';
import {
  HelpCircle,
  PlusCircle,
  Search,
  Sparkles,
  MapPin,
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  Filter,
  Check
} from 'lucide-react';
import { lostFoundService } from '../../services/campusService';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSkeleton from '../../components/LoadingSkeleton';

const LostFoundPage = () => {
  const [activeTab, setActiveTab] = useState('lost'); // 'lost', 'found', 'matches'
  const [lostItems, setLostItems] = useState([]);
  const [foundItems, setFoundItems] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Modals
  const [isReportLostOpen, setIsReportLostOpen] = useState(false);
  const [isReportFoundOpen, setIsReportFoundOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Form states
  const [lostForm, setLostForm] = useState({
    title: '',
    description: '',
    category: 'Electronics',
    color: '',
    location: '',
    date_lost: new Date().toISOString().split('T')[0],
    time_lost: '10:00 AM',
    image_url: ''
  });

  const [foundForm, setFoundForm] = useState({
    title: '',
    description: '',
    category: 'Electronics',
    color: '',
    location: '',
    current_storage_location: 'Campus Security Desk Gate 1',
    date_found: new Date().toISOString().split('T')[0],
    time_found: '11:00 AM',
    image_url: ''
  });

  const categories = [
    'ALL',
    'Electronics',
    'ID Card/Wallet',
    'Books',
    'Clothing',
    'Keys',
    'Accessories',
    'Others'
  ];

  const fetchData = async () => {
    setLoading(true);
    try {
      const [lost, found, matchData] = await Promise.all([
        lostFoundService.getLostItems({ search: search || undefined, category: categoryFilter }),
        lostFoundService.getFoundItems({ search: search || undefined, category: categoryFilter }),
        lostFoundService.getMatches()
      ]);
      setLostItems(lost);
      setFoundItems(found);
      setMatches(matchData);
    } catch (err) {
      console.error('Error fetching lost and found records:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [categoryFilter, search]);

  const handleReportLost = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await lostFoundService.reportLostItem(lostForm);
      setIsReportLostOpen(false);
      setSuccessMsg('Lost item reported! AI matching initiated against campus records.');
      setLostForm({
        title: '',
        description: '',
        category: 'Electronics',
        color: '',
        location: '',
        date_lost: new Date().toISOString().split('T')[0],
        time_lost: '10:00 AM',
        image_url: ''
      });
      fetchData();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportFound = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await lostFoundService.reportFoundItem(foundForm);
      setIsReportFoundOpen(false);
      setSuccessMsg('Found item reported! AI scanning lost item registry.');
      setFoundForm({
        title: '',
        description: '',
        category: 'Electronics',
        color: '',
        location: '',
        current_storage_location: 'Campus Security Desk Gate 1',
        date_found: new Date().toISOString().split('T')[0],
        time_found: '11:00 AM',
        image_url: ''
      });
      fetchData();
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveMatch = async (matchId) => {
    try {
      await lostFoundService.resolveMatch(matchId);
      setSuccessMsg('Match resolved! The item has been marked as claimed.');
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            AI Multi-Factor Matching Algorithm
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            AI Campus Lost & Found
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Report lost items or turned-in belongings. AI automatically calculates similarity scores.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsReportLostOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs sm:text-sm transition-all duration-200 shadow-glow-sm flex items-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            Report Lost
          </button>
          <button
            onClick={() => setIsReportFoundOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs sm:text-sm transition-all duration-200 shadow-glow-sm flex items-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            Report Found
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-between text-emerald-800 dark:text-emerald-300 text-xs">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-white">✕</button>
        </div>
      )}

      {/* Tabs and Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('lost')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'lost'
                ? 'bg-indigo-600 text-white shadow-glow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            Lost Items ({lostItems.length})
          </button>
          <button
            onClick={() => setActiveTab('found')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'found'
                ? 'bg-indigo-600 text-white shadow-glow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            Found Items ({foundItems.length})
          </button>
          <button
            onClick={() => setActiveTab('matches')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              activeTab === 'matches'
                ? 'bg-purple-600 text-white shadow-glow-sm'
                : 'bg-purple-50 dark:bg-slate-900 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-slate-800 hover:bg-purple-100 dark:hover:text-white dark:hover:bg-slate-800'
            }`}
          >
            <Sparkles className={`w-3.5 h-3.5 ${activeTab === 'matches' ? 'text-white' : 'text-purple-600 dark:text-purple-300'}`} />
            AI Matches ({matches.length})
          </button>
        </div>

        {/* Filter & Search */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search items, places..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-indigo-500"
          >
            {categories.map((c) => (
              <option key={c} value={c}>{c === 'ALL' ? 'All Categories' : c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <LoadingSkeleton count={3} />
      ) : activeTab === 'matches' ? (
        /* AI Matches Tab */
        <div className="space-y-4">
          {matches.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="No AI matches computed yet"
              description="When lost and found items are reported with compatible categories and locations, AI calculates match scores here."
            />
          ) : (
            matches.map((m) => (
              <div
                key={m.match_id}
                className="glass-panel p-6 rounded-3xl border border-indigo-200 dark:border-indigo-500/30 bg-white dark:bg-slate-900/90 shadow-glow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6"
              >
                <div className="space-y-3 flex-1">
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      {m.score}% AI Match Confidence
                    </span>
                    <StatusBadge status={m.status} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                      <p className="text-[10px] uppercase font-bold text-rose-600 dark:text-rose-400 mb-1">Lost Item</p>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">{m.lost_item?.title}</h4>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{m.lost_item?.description}</p>
                      <div className="flex items-center gap-3 mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>📍 {m.lost_item?.location}</span>
                        <span>🏷️ {m.lost_item?.category}</span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                      <p className="text-[10px] uppercase font-bold text-indigo-600 dark:text-indigo-400 mb-1">Found Item</p>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">{m.found_item?.title}</h4>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{m.found_item?.description}</p>
                      <div className="flex items-center gap-3 mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>📍 {m.found_item?.location}</span>
                        <span>🏷️ {m.found_item?.category}</span>
                      </div>
                    </div>
                  </div>

                  {/* Why it matched */}
                  <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-500/20 text-xs">
                    <strong className="text-indigo-700 dark:text-indigo-300 block mb-1">Why this matched:</strong>
                    <ul className="list-disc list-inside space-y-0.5 text-slate-700 dark:text-slate-300 text-[11px]">
                      {m.reasons?.map((reason, i) => (
                        <li key={i}>{reason}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex lg:flex-col items-center gap-3 shrink-0">
                  {m.status !== 'CONFIRMED' ? (
                    <button
                      onClick={() => handleResolveMatch(m.match_id)}
                      className="w-full px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-all shadow-glow-sm flex items-center justify-center gap-2"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Confirm & Claim
                    </button>
                  ) : (
                    <div className="text-emerald-700 dark:text-emerald-400 text-xs font-bold flex items-center gap-1.5 p-2 bg-emerald-50 dark:bg-emerald-500/10 rounded-xl border border-emerald-200 dark:border-transparent">
                      <CheckCircle className="w-4 h-4" />
                      Resolved & Claimed
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        /* Lost or Found Items Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(activeTab === 'lost' ? lostItems : foundItems).length === 0 ? (
            <div className="col-span-full">
              <EmptyState
                icon={HelpCircle}
                title={`No ${activeTab} items reported`}
                description={`There are currently no items under the selected category in the ${activeTab} inventory.`}
                actionText={`Report ${activeTab === 'lost' ? 'Lost' : 'Found'} Item`}
                onAction={() =>
                  activeTab === 'lost' ? setIsReportLostOpen(true) : setIsReportFoundOpen(true)
                }
              />
            </div>
          ) : (
            (activeTab === 'lost' ? lostItems : foundItems).map((item) => (
              <div
                key={item.id}
                className="glass-panel glass-panel-hover p-6 rounded-3xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 px-2.5 py-0.5 rounded-full border border-indigo-500/20">
                      {item.category}
                    </span>
                    <StatusBadge status={item.status} />
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">{item.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">{item.description}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                    <span>{item.location}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                    <span>{item.date_lost || item.date_found || 'Today'}</span>
                  </div>
                  {item.current_storage_location && (
                    <div className="text-[11px] text-amber-600 dark:text-amber-300 font-medium">
                      Holding at: {item.current_storage_location}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Modal: Report Lost Item */}
      <Modal
        isOpen={isReportLostOpen}
        onClose={() => setIsReportLostOpen(false)}
        title="Report a Lost Belonging"
      >
        <form onSubmit={handleReportLost} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Item Title</label>
            <input
              type="text"
              required
              value={lostForm.title}
              onChange={(e) => setLostForm({ ...lostForm, title: e.target.value })}
              placeholder="e.g., Black Leather Tommy Hilfiger Wallet"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Category</label>
              <select
                value={lostForm.category}
                onChange={(e) => setLostForm({ ...lostForm, category: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                {categories.filter((c) => c !== 'ALL').map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Color</label>
              <input
                type="text"
                value={lostForm.color}
                onChange={(e) => setLostForm({ ...lostForm, color: e.target.value })}
                placeholder="e.g., Black / Blue"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Last Seen Location</label>
              <input
                type="text"
                required
                value={lostForm.location}
                onChange={(e) => setLostForm({ ...lostForm, location: e.target.value })}
                placeholder="e.g., Central Library 2nd Floor"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Date Lost</label>
              <input
                type="date"
                value={lostForm.date_lost}
                onChange={(e) => setLostForm({ ...lostForm, date_lost: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Detailed Description</label>
            <textarea
              required
              rows={3}
              value={lostForm.description}
              onChange={(e) => setLostForm({ ...lostForm, description: e.target.value })}
              placeholder="Provide distinctive marks, contents, branding, or stickers..."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all"
          >
            {submitting ? 'Submitting & Running AI...' : 'Submit Lost Report'}
          </button>
        </form>
      </Modal>

      {/* Modal: Report Found Item */}
      <Modal
        isOpen={isReportFoundOpen}
        onClose={() => setIsReportFoundOpen(false)}
        title="Report a Found Item"
      >
        <form onSubmit={handleReportFound} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Item Title</label>
            <input
              type="text"
              required
              value={foundForm.title}
              onChange={(e) => setFoundForm({ ...foundForm, title: e.target.value })}
              placeholder="e.g., HP 65W Laptop Charger"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Category</label>
              <select
                value={foundForm.category}
                onChange={(e) => setFoundForm({ ...foundForm, category: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              >
                {categories.filter((c) => c !== 'ALL').map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Found Location</label>
              <input
                type="text"
                required
                value={foundForm.location}
                onChange={(e) => setFoundForm({ ...foundForm, location: e.target.value })}
                placeholder="e.g., Cafeteria Counter Table 4"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Current Storage Desk</label>
            <input
              type="text"
              required
              value={foundForm.current_storage_location}
              onChange={(e) => setFoundForm({ ...foundForm, current_storage_location: e.target.value })}
              placeholder="e.g., Security Desk Gate 1 / Library Reception"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Description</label>
            <textarea
              required
              rows={3}
              value={foundForm.description}
              onChange={(e) => setFoundForm({ ...foundForm, description: e.target.value })}
              placeholder="Describe condition, color, and location where found..."
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all"
          >
            {submitting ? 'Submitting & Computing AI Matches...' : 'Submit Found Report'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default LostFoundPage;
