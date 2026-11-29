import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DoorOpen,
  Search,
  Building,
  Users,
  Tv,
  Wind,
  Laptop,
  MapPin,
  Calendar,
  Clock,
  Filter,
  CheckCircle2,
  Bookmark
} from 'lucide-react';
import { roomService } from '../../services/campusService';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSkeleton from '../../components/LoadingSkeleton';

const ClassroomsPage = () => {
  const [rooms, setRooms] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [buildingFilter, setBuildingFilter] = useState('');
  const [floorFilter, setFloorFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Reservation modal
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [resPurpose, setResPurpose] = useState('');
  const [resStart, setResStart] = useState('');
  const [resEnd, setResEnd] = useState('');
  const [resSubmitting, setResSubmitting] = useState(false);
  const [resSuccess, setResSuccess] = useState('');

  const navigate = useNavigate();

  const fetchRooms = async () => {
    setLoading(true);
    try {
      const [roomsData, bldData] = await Promise.all([
        roomService.getRooms({
          search: search || undefined,
          building_id: buildingFilter || undefined,
          floor_number: floorFilter !== '' ? floorFilter : undefined,
          room_type: typeFilter !== 'ALL' ? typeFilter : undefined,
          status_filter: statusFilter !== 'ALL' ? statusFilter : undefined
        }),
        roomService.getBuildings()
      ]);
      setRooms(roomsData);
      setBuildings(bldData);
    } catch (err) {
      console.error('Error fetching rooms:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, [search, buildingFilter, floorFilter, typeFilter, statusFilter]);

  const handleReserve = async (e) => {
    e.preventDefault();
    if (!selectedRoom) return;
    setResSubmitting(true);
    try {
      await roomService.reserveRoom({
        room_id: selectedRoom.id,
        purpose: resPurpose,
        start_datetime: new Date(resStart).toISOString(),
        end_datetime: new Date(resEnd).toISOString()
      });
      setResSuccess(`Room ${selectedRoom.room_number} reserved successfully!`);
      setSelectedRoom(null);
      setResPurpose('');
      fetchRooms();
    } catch (err) {
      console.error(err);
    } finally {
      setResSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold mb-2">
            <DoorOpen className="w-3.5 h-3.5" />
            Timetable-Driven Real-Time Availability
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Classroom & Lab Availability
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Computed dynamically from academic timetables, schedules, and active bookings.
          </p>
        </div>
      </div>

      {resSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-between text-emerald-800 dark:text-emerald-300 text-xs">
          <span>{resSuccess}</span>
          <button onClick={() => setResSuccess('')} className="text-emerald-600 dark:text-emerald-400">✕</button>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Search */}
        <div className="col-span-2 sm:col-span-1 relative">
          <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Room number or lab..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* Building Filter */}
        <select
          value={buildingFilter}
          onChange={(e) => setBuildingFilter(e.target.value)}
          className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-indigo-500"
        >
          <option value="">All Buildings</option>
          {buildings.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>

        {/* Floor Filter */}
        <select
          value={floorFilter}
          onChange={(e) => setFloorFilter(e.target.value)}
          className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-indigo-500"
        >
          <option value="">All Floors</option>
          <option value="0">Ground Floor (0)</option>
          <option value="1">1st Floor</option>
          <option value="2">2nd Floor</option>
          <option value="3">3rd Floor</option>
        </select>

        {/* Room Type */}
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-indigo-500"
        >
          <option value="ALL">All Room Types</option>
          <option value="Classroom">Classroom</option>
          <option value="Lab">Lab / Research Lab</option>
          <option value="Seminar Hall">Seminar Hall</option>
          <option value="Conference">Conference Room</option>
        </select>

        {/* Availability Status */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-indigo-500"
        >
          <option value="ALL">All Statuses</option>
          <option value="AVAILABLE">Available Now</option>
          <option value="OCCUPIED">Occupied (Class)</option>
          <option value="RESERVED">Reserved</option>
        </select>
      </div>

      {/* Rooms Grid */}
      {loading ? (
        <LoadingSkeleton count={3} />
      ) : rooms.length === 0 ? (
        <EmptyState
          icon={DoorOpen}
          title="No classrooms match your filter"
          description="Try selecting a different building, floor, or clearing the status filter."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rooms.map((room) => (
            <div
              key={room.id}
              className="glass-panel glass-panel-hover p-6 rounded-3xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 px-2.5 py-0.5 rounded-full">
                    {room.room_type}
                  </span>
                  <StatusBadge status={room.status} />
                </div>

                <div className="flex items-baseline gap-2">
                  <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">{room.room_number}</h3>
                  {room.name && (
                    <span className="text-xs text-indigo-600 dark:text-indigo-400 font-medium truncate">
                      • {room.name}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {room.building_name} • Floor {room.floor_number}
                </p>

                {/* Status occupant note */}
                <div className="mt-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 text-xs">
                  {room.current_occupant ? (
                    <div>
                      <span className="text-rose-600 dark:text-rose-400 font-bold block mb-0.5">Currently Occupied</span>
                      <p className="text-slate-700 dark:text-slate-300">{room.current_occupant}</p>
                      <p className="text-[11px] text-slate-500 mt-1">{room.next_occupied_period}</p>
                    </div>
                  ) : (
                    <div>
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold block mb-0.5">Available for Use</span>
                      <p className="text-slate-600 dark:text-slate-300 text-[11px]">{room.next_occupied_period}</p>
                    </div>
                  )}
                </div>

                {/* Amenities */}
                <div className="flex items-center gap-3 mt-3 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                    <span>Cap: {room.capacity}</span>
                  </div>
                  {room.has_projector && (
                    <div className="flex items-center gap-1 text-slate-700 dark:text-slate-300" title="Projector available">
                      <Tv className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                      <span>Projector</span>
                    </div>
                  )}
                  {room.has_ac && (
                    <div className="flex items-center gap-1 text-slate-700 dark:text-slate-300" title="AC equipped">
                      <Wind className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
                      <span>AC</span>
                    </div>
                  )}
                  {room.has_computers && (
                    <div className="flex items-center gap-1 text-slate-700 dark:text-slate-300" title="Workstations">
                      <Laptop className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400" />
                      <span>PCs</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Actions: Navigate + Reserve */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                <button
                  onClick={() => navigate(`/student/navigation?dest=${encodeURIComponent(room.room_number)}`)}
                  className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all flex items-center justify-center gap-1.5"
                >
                  <MapPin className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  NAVIGATE
                </button>

                {room.status === 'AVAILABLE' && (
                  <button
                    onClick={() => {
                      setSelectedRoom(room);
                      const now = new Date();
                      const plusHour = new Date(now.getTime() + 60 * 60 * 1000);
                      setResStart(now.toISOString().slice(0, 16));
                      setResEnd(plusHour.toISOString().slice(0, 16));
                    }}
                    className="py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-all shadow-glow-sm flex items-center justify-center gap-1.5"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    Reserve
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reservation Modal */}
      <Modal
        isOpen={!!selectedRoom}
        onClose={() => setSelectedRoom(null)}
        title={`Reserve Room ${selectedRoom?.room_number}`}
      >
        <form onSubmit={handleReserve} className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Reserving {selectedRoom?.room_number} ({selectedRoom?.building_name}, Floor {selectedRoom?.floor_number}).
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Purpose / Session Name</label>
            <input
              type="text"
              required
              value={resPurpose}
              onChange={(e) => setResPurpose(e.target.value)}
              placeholder="e.g., Capstone Project Group Study / Hackathon Prep"
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Start Time</label>
              <input
                type="datetime-local"
                required
                value={resStart}
                onChange={(e) => setResStart(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">End Time</label>
              <input
                type="datetime-local"
                required
                value={resEnd}
                onChange={(e) => setResEnd(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={resSubmitting}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all shadow-glow-sm"
          >
            {resSubmitting ? 'Confirming...' : 'Confirm Room Reservation'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

export default ClassroomsPage;
