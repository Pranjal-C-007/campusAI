import React from 'react';
import { FolderOpen } from 'lucide-react';

const EmptyState = ({
  icon: Icon = FolderOpen,
  title = "No records found",
  description = "There are currently no items matching your criteria.",
  actionText,
  onAction
}) => {
  return (
    <div className="glass-panel rounded-2xl p-10 border border-slate-200 dark:border-slate-800 text-center flex flex-col items-center justify-center my-6">
      <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mb-4 shadow-glow-sm">
        <Icon className="w-8 h-8" />
      </div>
      <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-1">{title}</h3>
      <p className="text-slate-500 dark:text-slate-400 text-sm max-w-md mb-6">{description}</p>
      {actionText && onAction && (
        <button
          onClick={onAction}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all duration-200 shadow-glow-sm"
        >
          {actionText}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
