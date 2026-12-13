import React, { useState, useEffect } from 'react';
import {
  Bus,
  MapPin,
  Clock,
  Phone,
  Users,
  Navigation,
  CheckCircle2,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { busService } from '../../services/campusService';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import LoadingSkeleton from '../../components/LoadingSkeleton';

const BusesPage = () => {
  const [routes, setRoutes] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRoute, setSelectedRoute] = useState(null);

  useEffect(() => {
    const fetchBusData = async () => {
      setLoading(true);
      try {
        const [routesData, vehiclesData] = await Promise.all([
          busService.getBusRoutes(),
          busService.getVehicles()
        ]);
        setRoutes(routesData);
        setVehicles(vehiclesData);
        if (routesData.length > 0) setSelectedRoute(routesData[0]);
      } catch (err) {
        console.error('Error fetching bus schedules:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchBusData();
  }, []);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-700 dark:text-cyan-400 text-xs font-semibold mb-2">
            <Bus className="w-3.5 h-3.5" />
            Official Campus Transit & Shuttles
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Campus Bus Information & Timetables
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Real-time database schedules, assigned drivers, and detailed stop-by-stop timings.
          </p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (5 cols): Routes List */}
        <div className="lg:col-span-5 space-y-4">
          <h3 className="font-bold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
            Available Lines ({routes.length})
          </h3>

          {loading ? (
            <LoadingSkeleton count={3} />
          ) : routes.length === 0 ? (
            <EmptyState
              icon={Bus}
              title="No bus schedules found"
              description="Campus transit schedules will appear here."
            />
          ) : (
            routes.map((route) => {
              const isSelected = selectedRoute?.id === route.id;
              return (
                <div
                  key={route.id}
                  onClick={() => setSelectedRoute(route)}
                  className={`glass-panel p-5 rounded-3xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-cyan-500 bg-cyan-50/40 dark:bg-slate-900 shadow-glow-sm'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-cyan-500/15 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300 font-extrabold text-xs">
                      {route.route_code}
                    </span>
                    {route.bus && <StatusBadge status={route.bus.status} />}
                  </div>

                  <h4 className="font-bold text-slate-900 dark:text-white text-base leading-snug">{route.route_name}</h4>
                  <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 mt-1">
                    <span>{route.start_point}</span>
                    <span>➔</span>
                    <span>{route.end_point}</span>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1 text-slate-700 dark:text-slate-300">
                      <Clock className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                      Morning: {route.morning_departure || 'Not announced'}
                    </span>
                    <span>{route.stops?.length || 4} Stops</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Column (7 cols): Route Stops & Vehicle Info */}
        <div className="lg:col-span-7 space-y-5">
          {selectedRoute && (
            <div className="glass-panel p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-6">
              {/* Route Summary */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <span className="text-[10px] uppercase font-bold text-cyan-700 dark:text-cyan-400">
                    Route Code: {selectedRoute.route_code}
                  </span>
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-xl mt-0.5">{selectedRoute.route_name}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{selectedRoute.description}</p>
                </div>

                {selectedRoute.bus && (
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 text-xs text-right shrink-0">
                    <div className="font-bold text-slate-900 dark:text-white">{selectedRoute.bus.bus_number}</div>
                    <div className="text-slate-600 dark:text-slate-400">Driver: {selectedRoute.bus.driver_name || 'Not assigned'}</div>
                    <div className="text-cyan-700 dark:text-cyan-400 font-semibold flex items-center justify-end gap-1 mt-1">
                      <Phone className="w-3 h-3" />
                      {selectedRoute.bus.driver_phone || 'Not provided'}
                    </div>
                  </div>
                )}
              </div>

              {/* Live Status Note */}
              {selectedRoute.bus?.current_location_note && (
                <div className="p-3.5 rounded-2xl bg-cyan-50 dark:bg-cyan-950/20 border border-cyan-200 dark:border-cyan-500/20 flex items-center gap-3 text-xs">
                  <div className="w-2.5 h-2.5 rounded-full bg-cyan-500 dark:bg-cyan-400 animate-ping"></div>
                  <div>
                    <span className="text-slate-600 dark:text-slate-400">Current Transit Note: </span>
                    <strong className="text-cyan-800 dark:text-cyan-300">{selectedRoute.bus.current_location_note}</strong>
                  </div>
                </div>
              )}

              {/* Stop by stop itinerary */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Stop Itinerary & Timetable
                </h4>

                <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
                  {selectedRoute.stops?.map((stop) => (
                    <div key={stop.id} className="relative text-xs">
                      {/* Circle on timeline */}
                      <div className="absolute -left-6 top-1 w-4 h-4 rounded-full bg-white dark:bg-slate-900 border-2 border-cyan-500 flex items-center justify-center">
                        <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 dark:bg-cyan-400"></div>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white text-sm">{stop.stop_name}</p>
                          {stop.landmark && (
                            <span className="text-[11px] text-slate-600 dark:text-slate-400">Landmark: {stop.landmark}</span>
                          )}
                        </div>

                        <div className="text-right">
                          <span className="text-cyan-700 dark:text-cyan-400 font-semibold block">{stop.pickup_time || 'Not announced'}</span>
                          <span className="text-[10px] text-slate-500">Drop: {stop.drop_time || 'Not announced'}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BusesPage;
