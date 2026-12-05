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
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30';
      case 'OCCUPIED':
      case 'FULL':
      case 'URGENT':
      case 'REJECTED':
      case 'CANCELLED':
        return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/30';
      case 'RESERVED':
      case 'IMPORTANT':
      case 'PENDING':
      case 'POTENTIAL':
      case 'MODERATE':
      case 'SCHEDULED':
        return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30';
      case 'RESOLVED':
      case 'CLAIMED':
      case 'CONFIRMED':
      case 'SILENT':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/10 dark:text-indigo-400 dark:border-indigo-500/30';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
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
