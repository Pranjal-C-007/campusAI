import React from 'react';

const StatusBadge = ({ status, className = '' }) => {
  const getStyle = (st) => {
    const s = (st || '').toUpperCase();
    switch (s) {
      case 'AVAILABLE':
      case 'OPEN':
      case 'APPROVED':
      case 'ACTIVE':
      case 'ON_ROUTE':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      case 'OCCUPIED':
      case 'FULL':
      case 'URGENT':
      case 'REJECTED':
      case 'CANCELLED':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
      case 'RESERVED':
      case 'IMPORTANT':
      case 'PENDING':
      case 'POTENTIAL':
      case 'MODERATE':
      case 'SCHEDULED':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      case 'RESOLVED':
      case 'CLAIMED':
      case 'CONFIRMED':
      case 'SILENT':
        return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStyle(
        status
      )} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 opacity-80 animate-pulse"></span>
      {status || 'UNKNOWN'}
    </span>
  );
};

export default StatusBadge;
