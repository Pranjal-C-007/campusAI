import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const DashboardCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  color = "indigo", // indigo, emerald, amber, rose, cyan
  link,
  linkText = "View details"
}) => {
  const colorMap = {
    indigo: {
      bg: 'bg-indigo-50 dark:bg-indigo-500/10',
      border: 'border-indigo-100 dark:border-indigo-500/20',
      text: 'text-indigo-600 dark:text-indigo-400',
      glow: 'hover:border-indigo-200 dark:hover:border-indigo-500/40'
    },
    emerald: {
      bg: 'bg-emerald-50 dark:bg-emerald-500/10',
      border: 'border-emerald-100 dark:border-emerald-500/20',
      text: 'text-emerald-600 dark:text-emerald-400',
      glow: 'hover:border-emerald-200 dark:hover:border-emerald-500/40'
    },
    amber: {
      bg: 'bg-amber-50 dark:bg-amber-500/10',
      border: 'border-amber-100 dark:border-amber-500/20',
      text: 'text-amber-600 dark:text-amber-400',
      glow: 'hover:border-amber-200 dark:hover:border-amber-500/40'
    },
    rose: {
      bg: 'bg-rose-50 dark:bg-rose-500/10',
      border: 'border-rose-100 dark:border-rose-500/20',
      text: 'text-rose-600 dark:text-rose-400',
      glow: 'hover:border-rose-200 dark:hover:border-rose-500/40'
    },
    cyan: {
      bg: 'bg-cyan-50 dark:bg-cyan-500/10',
      border: 'border-cyan-100 dark:border-cyan-500/20',
      text: 'text-cyan-600 dark:text-cyan-400',
      glow: 'hover:border-cyan-200 dark:hover:border-cyan-500/40'
    }
  };

  const scheme = colorMap[color] || colorMap.indigo;

  return (
    <div className={`glass-panel p-6 rounded-2xl border transition-all duration-300 ${scheme.glow} flex flex-col justify-between`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">{title}</p>
          <h3 className="text-3xl font-extrabold text-slate-800 dark:text-white tracking-tight">{value}</h3>
        </div>
        {Icon && (
          <div className={`w-12 h-12 rounded-xl ${scheme.bg} ${scheme.border} border flex items-center justify-center ${scheme.text}`}>
            <Icon className="w-6 h-6" />
          </div>
        )}
      </div>

      <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
        <span className="text-slate-500 dark:text-slate-400 truncate max-w-[70%]">{subtitle}</span>
        {link && (
          <Link
            to={link}
            className={`inline-flex items-center gap-1 font-semibold ${scheme.text} hover:underline`}
          >
            {linkText}
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>
    </div>
  );
};

export default DashboardCard;
