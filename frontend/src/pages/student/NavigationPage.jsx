import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  MapPin,
  Navigation,
  Compass,
  Footprints,
  Clock,
  ArrowRight,
  Sparkles,
  Accessibility,
  CheckCircle2,
  Building
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { navigationService } from '../../services/campusService';
import LoadingSkeleton from '../../components/LoadingSkeleton';

// Fix Leaflet marker icons with clean SVG markers
const createCustomIcon = (color, text) => {
  return L.divIcon({
    className: 'custom-map-marker',
    html: `
      <div style="background-color: ${color}; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 11px; border: 2px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.5);">
        ${text || '📍'}
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
};

// Component to dynamically pan & fit map bounds to the calculated path
const MapFocusHandler = ({ coordinates }) => {
  const map = useMap();
  useEffect(() => {
    if (coordinates && coordinates.length > 0) {
      const bounds = L.latLngBounds(coordinates);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 18 });
    }
  }, [coordinates, map]);
  return null;
};

const NavigationPage = () => {
  const [searchParams] = useSearchParams();
  const destParam = searchParams.get('dest');

  const [locations, setLocations] = useState([]);
  const [nodes, setNodes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form selections
  const [sourceNodeId, setSourceNodeId] = useState('');
  const [destNodeId, setDestNodeId] = useState('');
  const [accessibleOnly, setAccessibleOnly] = useState(false);

  // Calculated route
  const [pathResult, setPathResult] = useState(null);
  const [calculating, setCalculating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Default campus center (Mumbai/Pune educational hub coordinates)
  const defaultCenter = [19.0760, 72.8780];

  useEffect(() => {
    const fetchNavData = async () => {
      setLoading(true);
      try {
        const [locs, nds] = await Promise.all([
          navigationService.getLocations(),
          navigationService.getNodes()
        ]);
        setLocations(locs);
        setNodes(nds);

        if (nds.length >= 2) {
          // Default source: Main Gate
          const gateNode = nds.find(n => n.name.toLowerCase().includes('gate')) || nds[0];
          setSourceNodeId(gateNode.id);

          // If dest parameter was passed (e.g. from Classrooms "NAVIGATE" button)
          if (destParam) {
            const matchedNode = nds.find(n => n.name.toLowerCase().includes(destParam.toLowerCase()));
            if (matchedNode) {
              setDestNodeId(matchedNode.id);
            } else {
              setDestNodeId(nds[nds.length - 1].id);
            }
          } else {
            setDestNodeId(nds[nds.length - 1].id);
          }
        }
      } catch (err) {
        console.error('Failed to load navigation data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchNavData();
  }, [destParam]);

  const handleCalculateRoute = async (e) => {
    if (e) e.preventDefault();
    if (!sourceNodeId || !destNodeId) return;
    setErrorMsg('');
    setCalculating(true);

    try {
      const result = await navigationService.calculatePath({
        source_node_id: parseInt(sourceNodeId),
        destination_node_id: parseInt(destNodeId),
        accessible_only: accessibleOnly
      });
      setPathResult(result);
    } catch (err) {
      setErrorMsg(err.response?.data?.detail || 'No navigable path found between selected locations.');
      setPathResult(null);
    } finally {
      setCalculating(false);
    }
  };

  // Automatically calculate initial route once nodes load
  useEffect(() => {
    if (sourceNodeId && destNodeId && !pathResult) {
      handleCalculateRoute();
    }
  }, [sourceNodeId, destNodeId]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-600 dark:text-cyan-400 text-xs font-semibold mb-2">
            <Compass className="w-3.5 h-3.5" />
            Dijkstra Shortest Path Engine
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Smart Campus Navigation
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Interactive campus route planning with turn-by-turn floor & corridor guidance.
          </p>
        </div>
      </div>

      {/* Main Grid: Control / Steps Panel + Interactive Leaflet Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (5 Cols): Route Selector & Turn-by-Turn Steps */}
        <div className="lg:col-span-5 space-y-5">
          {/* Navigation Controls */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4 shadow-glow-sm">
            <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <Navigation className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Route Planner
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Starting Point (Source)
                </label>
                <select
                  value={sourceNodeId}
                  onChange={(e) => setSourceNodeId(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                >
                  {nodes.map((node) => (
                    <option key={node.id} value={node.id}>
                      {node.name} {node.floor_number > 0 ? `(Floor ${node.floor_number})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Destination
                </label>
                <select
                  value={destNodeId}
                  onChange={(e) => setDestNodeId(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                >
                  {nodes.map((node) => (
                    <option key={node.id} value={node.id}>
                      {node.name} {node.floor_number > 0 ? `(Floor ${node.floor_number})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={accessibleOnly}
                    onChange={(e) => setAccessibleOnly(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-0 bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700"
                  />
                  <Accessibility className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Accessible Path (Elevator / Ramps)</span>
                </label>

                <button
                  type="button"
                  onClick={handleCalculateRoute}
                  disabled={calculating}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all shadow-glow-sm flex items-center gap-1.5"
                >
                  {calculating ? 'Calculating...' : 'Find Route'}
                </button>
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/20 p-2.5 rounded-xl border border-rose-200 dark:border-rose-500/20">
                {errorMsg}
              </p>
            )}
          </div>

          {/* Route Summary & Steps */}
          {pathResult && (
            <div className="glass-panel p-6 rounded-3xl border border-indigo-200 dark:border-indigo-500/30 bg-white dark:bg-slate-900/90 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] uppercase font-bold text-indigo-600 dark:text-indigo-400">Optimal Route Found</span>
                  <h4 className="font-extrabold text-slate-900 dark:text-white text-base">
                    {pathResult.total_distance_meters} meters
                  </h4>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-500/20">
                  <Clock className="w-3.5 h-3.5" />
                  <span>~{Math.ceil(pathResult.estimated_walking_seconds / 60)} min walk</span>
                </div>
              </div>

              {/* Turn-by-turn guidance list */}
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Turn-by-turn Guidance
                </p>
                {pathResult.steps.map((step) => (
                  <div key={step.step_number} className="flex items-start gap-3 text-xs">
                    <div className="w-6 h-6 rounded-full bg-indigo-50 dark:bg-indigo-600/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/40 flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5">
                      {step.step_number}
                    </div>
                    <div className="flex-1">
                      <p className="text-slate-700 dark:text-slate-200 font-medium">{step.instruction}</p>
                      {step.floor_number > 0 && (
                        <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold">
                          Floor {step.floor_number}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column (7 Cols): Leaflet Map */}
        <div className="lg:col-span-7 glass-panel rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl h-[550px] relative z-0">
          {loading ? (
            <div className="h-full flex items-center justify-center text-slate-500 dark:text-slate-400 text-xs">
              Loading OpenStreetMap data...
            </div>
          ) : (
            <MapContainer
              center={defaultCenter}
              zoom={17}
              scrollWheelZoom={true}
              style={{ height: '100%', width: '100%' }}
            >
              {/* Dark Styled Tile Layer from OpenStreetMap CartoDB Dark Matter */}
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
              />

              {/* Auto Focus Map Bounds when path is calculated */}
              {pathResult && pathResult.coordinates && (
                <MapFocusHandler coordinates={pathResult.coordinates} />
              )}

              {/* Render Campus Location Landmarks */}
              {locations.map((loc) => (
                <Marker
                  key={loc.id}
                  position={[loc.latitude, loc.longitude]}
                  icon={createCustomIcon('#4f46e5', '🏛️')}
                >
                  <Popup>
                    <div className="text-slate-900 p-1">
                      <strong className="block text-sm">{loc.name}</strong>
                      <span className="text-xs text-slate-600">{loc.description}</span>
                    </div>
                  </Popup>
                </Marker>
              ))}

              {/* Render Navigation Nodes */}
              {nodes.map((node) => {
                const isSource = parseInt(sourceNodeId) === node.id;
                const isDest = parseInt(destNodeId) === node.id;
                const color = isSource ? '#10b981' : isDest ? '#f43f5e' : '#6366f1';
                const label = isSource ? 'A' : isDest ? 'B' : '•';

                return (
                  <Marker
                    key={node.id}
                    position={[node.latitude, node.longitude]}
                    icon={createCustomIcon(color, label)}
                  >
                    <Popup>
                      <div className="text-slate-900 p-1">
                        <strong className="block text-sm">{node.name}</strong>
                        <span className="text-xs text-slate-600">
                          {node.floor_number > 0 ? `Floor ${node.floor_number}` : 'Ground Level'}
                        </span>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}

              {/* Render Dijkstra Shortest Path Polyline */}
              {pathResult && pathResult.coordinates && (
                <Polyline
                  positions={pathResult.coordinates}
                  color="#4f46e5"
                  weight={5}
                  opacity={0.85}
                  dashArray="8, 6"
                />
              )}
            </MapContainer>
          )}
        </div>
      </div>
    </div>
  );
};

export default NavigationPage;
