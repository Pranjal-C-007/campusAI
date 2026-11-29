import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

const ErrorState = ({
  title = "Something went wrong",
  message = "Failed to load data from the campus server.",
  onRetry
}) => {
  return (
    <div className="glass-panel rounded-2xl p-8 border border-rose-200 dark:border-rose-500/20 bg-rose-50/50 dark:bg-rose-950/10 text-center flex flex-col items-center justify-center my-6">
      <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-600 dark:text-rose-400 mb-3">
        <AlertCircle className="w-7 h-7" />
      </div>
      <h3 className="text-lg font-semibold text-rose-700 dark:text-rose-300 mb-1">{title}</h3>
      <p className="text-slate-600 dark:text-slate-400 text-sm max-w-md mb-5">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-sm font-medium transition-all shadow-sm"
        >
          <RefreshCw className="w-4 h-4" />
          Retry
        </button>
      )}
    </div>
  );
};

export default ErrorState;
