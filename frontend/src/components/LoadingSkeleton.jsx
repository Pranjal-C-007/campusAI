import React from 'react';

const LoadingSkeleton = ({ count = 3, type = 'card' }) => {
  if (type === 'table') {
    return (
      <div className="space-y-3 animate-pulse">
        <div className="h-10 bg-slate-200 dark:bg-slate-800/60 rounded-lg w-full"></div>
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="h-14 bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/50 rounded-lg w-full"></div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="glass-panel p-6 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-4">
          <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3"></div>
          <div className="h-7 bg-slate-200 dark:bg-slate-800/80 rounded w-3/4"></div>
          <div className="h-3 bg-slate-200 dark:bg-slate-800/50 rounded w-5/6"></div>
          <div className="pt-2 flex justify-between items-center">
            <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/4"></div>
            <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-lg w-20"></div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default LoadingSkeleton;
