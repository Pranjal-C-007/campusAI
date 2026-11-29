import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Wifi,
  BatteryCharging,
  Laptop,
  Users,
  Volume2,
  VolumeX,
  Volume1,
  MapPin,
  Sparkles,
  Check
} from 'lucide-react';
import { studySpotService } from '../../services/campusService';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import LoadingSkeleton from '../../components/LoadingSkeleton';

const StudySpotsPage = () => {
  const [spots, setSpots] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [noiseFilter, setNoiseFilter] = useState('ALL');
  const [reqWifi, setReqWifi] = useState(false);
  const [reqCharging, setReqCharging] = useState(false);
  const [reqPc, setReqPc] = useState(false);

  const fetchSpots = async () => {
    setLoading(true);
    try {
      const data = await studySpotService.getStudySpots({
        noise_level: noiseFilter !== 'ALL' ? noiseFilter : undefined,
        has_wifi: reqWifi ? true : undefined,
        has_charging: reqCharging ? true : undefined,
        has_computers: reqPc ? true : undefined
      });
      setSpots(data);
    } catch (err) {
      console.error('Error fetching study spots:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSpots();
  }, [noiseFilter, reqWifi, reqCharging, reqPc]);

  const getNoiseIcon = (level) => {
    switch (level) {
      case 'SILENT': return <VolumeX className="w-4 h-4 text-purple-400" />;
      case 'QUIET': return <Volume1 className="w-4 h-4 text-indigo-400" />;
      default: return <Volume2 className="w-4 h-4 text-amber-400" />;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-600 dark:text-purple-400 text-xs font-semibold mb-2">
            <BookOpen className="w-3.5 h-3.5" />
            Productivity & Focus Hubs
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Study Spot Finder
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Discover ideal campus spots by noise tolerance, Wi-Fi speed, charging availability, and crowd levels.
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
        {/* Noise Filter */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Noise Level:</span>
          {['ALL', 'SILENT', 'QUIET', 'MODERATE'].map((lvl) => (
            <button
              key={lvl}
              onClick={() => setNoiseFilter(lvl)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                noiseFilter === lvl
                  ? 'bg-purple-600 text-white shadow-glow-sm'
                  : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>

        {/* Feature Checkboxes */}
        <div className="flex items-center gap-4 text-xs text-slate-700 dark:text-slate-300">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={reqWifi}
              onChange={(e) => setReqWifi(e.target.checked)}
              className="w-4 h-4 rounded text-purple-600 bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
            />
            <Wifi className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span>High-Speed Wi-Fi</span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={reqCharging}
              onChange={(e) => setReqCharging(e.target.checked)}
              className="w-4 h-4 rounded text-purple-600 bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
            />
            <BatteryCharging className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Charging Plugs</span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={reqPc}
              onChange={(e) => setReqPc(e.target.checked)}
              className="w-4 h-4 rounded text-purple-600 bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
            />
            <Laptop className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Computer Terminals</span>
          </label>
        </div>
      </div>

      {/* Spots Grid */}
      {loading ? (
        <LoadingSkeleton count={3} />
      ) : spots.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No study spots match criteria"
          description="Try loosening your amenity filters or noise selection."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {spots.map((spot) => (
            <div
              key={spot.id}
              className="glass-panel glass-panel-hover p-6 rounded-3xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-500/10 px-2.5 py-0.5 rounded-full border border-purple-200 dark:border-purple-500/20">
                    {getNoiseIcon(spot.noise_level)}
                    {spot.noise_level}
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    spot.crowd_status === 'LOW'
                      ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30'
                      : 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30'
                  }`}>
                    {spot.crowd_status} CROWD
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">{spot.name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                  {spot.location_details}
                </p>

                <p className="text-xs text-indigo-700 dark:text-indigo-300 font-medium mt-3 bg-indigo-50/70 dark:bg-indigo-950/20 p-2.5 rounded-xl border border-indigo-100 dark:border-indigo-500/20">
                  🎯 Best for: {spot.best_for}
                </p>
                {spot.description && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">{spot.description}</p>
                )}
              </div>

              {/* Amenities & Capacity */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-3">
                  {spot.has_wifi && <Wifi className="w-4 h-4 text-cyan-600 dark:text-cyan-400" title="Wi-Fi Available" />}
                  {spot.has_charging && <BatteryCharging className="w-4 h-4 text-emerald-600 dark:text-emerald-400" title="Power Plugs" />}
                  {spot.has_computers && <Laptop className="w-4 h-4 text-indigo-600 dark:text-indigo-400" title="Workstations" />}
                </div>

                <div className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                  <Users className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  <span>Cap: {spot.capacity}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default StudySpotsPage;
