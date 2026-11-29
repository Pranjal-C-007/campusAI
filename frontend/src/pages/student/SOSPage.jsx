import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Phone,
  Flame,
  Activity,
  UserCheck,
  AlertTriangle,
  MapPin,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { emergencyService } from '../../services/campusService';
import LoadingSkeleton from '../../components/LoadingSkeleton';

const SOSPage = () => {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);

  // SOS Form state
  const [category, setCategory] = useState('SECURITY');
  const [location, setLocation] = useState('Near Central Quad Lawn');
  const [note, setNote] = useState('');
  const [dispatching, setDispatching] = useState(false);
  const [dispatchResult, setDispatchResult] = useState(null);

  useEffect(() => {
    const fetchContacts = async () => {
      setLoading(true);
      try {
        const data = await emergencyService.getContacts();
        setContacts(data);
      } catch (err) {
        console.error('Failed to load emergency contacts:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchContacts();
  }, []);

  const handleTriggerSOS = async (e) => {
    e.preventDefault();
    setDispatching(true);
    setDispatchResult(null);

    try {
      const res = await emergencyService.triggerSOS({
        category,
        current_location: location,
        message: note || undefined
      });
      setDispatchResult(res);
    } catch (err) {
      console.error('SOS dispatch error:', err);
    } finally {
      setDispatching(false);
    }
  };

  const getCategoryIcon = (cat) => {
    switch (cat.toUpperCase()) {
      case 'MEDICAL': return <Activity className="w-5 h-5 text-rose-400" />;
      case 'FIRE': return <Flame className="w-5 h-5 text-amber-400" />;
      case 'WOMEN_SAFETY': return <UserCheck className="w-5 h-5 text-purple-400" />;
      default: return <ShieldAlert className="w-5 h-5 text-indigo-400" />;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold mb-2">
            <ShieldAlert className="w-3.5 h-3.5 animate-pulse" />
            Rapid Campus Emergency Dispatch
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Emergency SOS Assistance
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            One-tap emergency signal broadcasted directly to Campus Security & Medical Response Teams.
          </p>
        </div>
      </div>

      {/* Official Disclaimer */}
      <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 flex items-start gap-3 text-xs text-amber-800 dark:text-amber-300">
        <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
        <div>
          <strong className="block font-semibold text-amber-900 dark:text-amber-200">Campus Protocol Notice:</strong>
          This system connects directly to campus internal security and medical desks. For national life-threatening emergencies off-campus, dial official emergency services (112) immediately.
        </div>
      </div>

      {/* Main Grid: SOS Button / Dispatch Form + Campus Contact Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (6 cols): One-Tap Dispatch Trigger */}
        <div className="lg:col-span-6 space-y-5">
          <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-rose-200 dark:border-rose-500/30 bg-gradient-to-b from-white to-rose-50/40 dark:from-slate-900 dark:to-rose-950/20 shadow-glow-sm space-y-6">
            <div className="text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">Distress Broadcast</span>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">Select Emergency Nature</h3>
            </div>

            <form onSubmit={handleTriggerSOS} className="space-y-4">
              {/* Emergency Category Buttons */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'SECURITY', label: 'Security & Threat', icon: ShieldAlert },
                  { id: 'MEDICAL', label: 'Medical Ambulance', icon: Activity },
                  { id: 'FIRE', label: 'Fire & Hazard', icon: Flame },
                  { id: 'WOMEN_SAFETY', label: "Women's Safety", icon: UserCheck }
                ].map((item) => {
                  const Icon = item.icon;
                  const isSelected = category === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCategory(item.id)}
                      className={`p-3.5 rounded-2xl border flex items-center gap-3 text-left transition-all ${
                        isSelected
                          ? 'border-rose-500 bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-white shadow-glow-sm'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <Icon className={`w-5 h-5 ${isSelected ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}`} />
                      <span className="text-xs font-bold">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Current Campus Location</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., Science Block Floor 2 / Near Cafeteria"
                    className="w-full pl-9 pr-3 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Additional Note (Optional)</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., Someone fell unconscious / suspicious activity"
                  className="w-full px-3 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-rose-500"
                />
              </div>

              {/* Big Red SOS Button */}
              <button
                type="submit"
                disabled={dispatching}
                className="w-full py-4 rounded-2xl bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white font-extrabold text-sm uppercase tracking-wider transition-all duration-200 shadow-lg shadow-rose-500/25 dark:shadow-rose-900/50 flex items-center justify-center gap-2"
              >
                {dispatching ? (
                  <span>TRANSMITTING SIGNAL...</span>
                ) : (
                  <>
                    <ShieldAlert className="w-5 h-5 animate-bounce" />
                    <span>BROADCAST EMERGENCY SOS NOW</span>
                  </>
                )}
              </button>
            </form>

            {/* Broadcast Confirmation */}
            {dispatchResult && (
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs space-y-2 animate-fadeIn">
                <div className="flex items-center gap-2 font-bold text-sm text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-5 h-5" />
                  Signal Dispatched ({dispatchResult.alert_id})
                </div>
                <p>{dispatchResult.message}</p>
                <div className="pt-2 border-t border-emerald-200 dark:border-emerald-500/20 text-[11px] text-slate-600 dark:text-slate-300 flex items-center justify-between">
                  <span>Direct Hotline: <strong className="text-slate-900 dark:text-white">{dispatchResult.primary_helpline}</strong></span>
                  <span>{dispatchResult.timestamp}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (6 cols): Direct Contact Helplines */}
        <div className="lg:col-span-6 space-y-4">
          <h3 className="font-bold text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
            24/7 Campus Emergency Directory
          </h3>

          {loading ? (
            <LoadingSkeleton count={3} />
          ) : (
            <div className="space-y-3">
              {contacts.map((contact) => (
                <div
                  key={contact.id}
                  className="glass-panel p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 flex items-center justify-center shrink-0 mt-0.5">
                      {getCategoryIcon(contact.category)}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-sm">{contact.name}</h4>
                      <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">{contact.role_title}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{contact.location_on_campus}</p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <a
                      href={`tel:${contact.phone_number}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-slate-800 dark:hover:bg-indigo-600/30 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-slate-700 text-xs font-bold transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {contact.phone_number}
                    </a>
                    {contact.is_24_7 && (
                      <span className="block text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-1">24/7 Available</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SOSPage;
