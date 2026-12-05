import React, { useState, useEffect, useRef } from 'react';
import { Search, MapPin, Bell, BookOpen, Bus, DoorOpen, Building, X, ExternalLink, Calendar, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { searchService } from '../services/campusService';

const SearchBar = ({ placeholder = "Search rooms, notices, buses, buildings...", className = "" }) => {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      setIsOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await searchService.searchCampus(query.trim());
        setResults(data);
        setIsOpen(true);
      } catch (e) {
        console.error("Search error:", e);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (link) => {
    setIsOpen(false);
    setQuery("");
    navigate(link);
  };

  const getIcon = (type) => {
    switch (type) {
      case 'room': return <DoorOpen className="w-4 h-4 text-emerald-400" />;
      case 'building': return <Building className="w-4 h-4 text-indigo-400" />;
      case 'notice': return <Bell className="w-4 h-4 text-amber-400" />;
      case 'bus': return <Bus className="w-4 h-4 text-cyan-400" />;
      case 'study_spot': return <BookOpen className="w-4 h-4 text-purple-400" />;
      case 'event': return <Calendar className="w-4 h-4 text-indigo-400" />;
      case 'team': return <Users className="w-4 h-4 text-emerald-400" />;
      default: return <MapPin className="w-4 h-4 text-rose-400" />;
    }
  };

  return (
    <div className={`relative w-full ${className}`} ref={dropdownRef}>
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-slate-400 absolute left-4 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => { if (results) setIsOpen(true); }}
          placeholder={placeholder}
          className="w-full pl-11 pr-10 py-2.5 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 rounded-full text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-950 transition-all shadow-sm"
        />
        {query && (
          <button
            onClick={() => { setQuery(""); setIsOpen(false); }}
            className="absolute right-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-900 dark:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Results Dropdown */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 max-h-96 overflow-y-auto p-3 space-y-3">
          {loading && (
            <div className="py-4 text-center text-xs text-slate-400">
              Searching campus database...
            </div>
          )}

          {!loading && results && results.total_results === 0 && (
            <div className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No campus matches found for "{query}".
            </div>
          )}

          {!loading && results && results.total_results > 0 && (
            <>
              {Object.entries(results.results).map(([category, items]) => {
                if (!items || items.length === 0) return null;
                return (
                  <div key={category} className="space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-2 py-1">
                      {category}
                    </p>
                    {items.map((item, idx) => (
                      <div
                        key={idx}
                        onClick={() => handleSelect(item.link)}
                        className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                            {getIcon(item.type)}
                          </div>
                          <div className="truncate">
                            <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">{item.title}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{item.subtitle}</p>
                          </div>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0 ml-2" />
                      </div>
                    ))}
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchBar;
