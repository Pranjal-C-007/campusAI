import React from 'react';
import {
  Boxes,
  AlertCircle,
  Wrench,
  CheckCircle2,
  Flame,
  CalendarClock,
  ArrowRight,
  Clock,
  Check,
  MapPin,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import { MaintenanceBadge } from './MaintenanceBadges';

const OverviewSection = ({
  dashboard,
  canManage,
  onOpenComplaint,
  onCompletePreventive,
  onNavigateTab,
}) => {
  const summary = dashboard?.summary || {
    total_assets: 0,
    open_complaints: 0,
    in_progress: 0,
    resolved_tickets: 0,
    high_priority: 0,
    preventive_due: 0,
  };

  const recentIncidents = dashboard?.recent_incidents || [];
  const assetCondition = dashboard?.asset_condition || [];
  const upcomingMaintenance = dashboard?.upcoming_maintenance || [];

  const summaryCards = [
    {
      title: 'Total Assets',
      value: summary.total_assets,
      subtitle: 'Registered campus equipment',
      icon: Boxes,
      bg: 'bg-indigo-50 dark:bg-indigo-500/10',
      border: 'border-indigo-100 dark:border-indigo-500/20',
      text: 'text-indigo-600 dark:text-indigo-400',
      targetTab: 'assets',
    },
    {
      title: 'Open Complaints',
      value: summary.open_complaints,
      subtitle: 'Awaiting technician review',
      icon: AlertCircle,
      bg: 'bg-amber-50 dark:bg-amber-500/10',
      border: 'border-amber-100 dark:border-amber-500/20',
      text: 'text-amber-600 dark:text-amber-400',
      targetTab: 'tracker',
    },
    {
      title: 'In Progress',
      value: summary.in_progress,
      subtitle: 'Assigned & active repairs',
      icon: Wrench,
      bg: 'bg-blue-50 dark:bg-blue-500/10',
      border: 'border-blue-100 dark:border-blue-500/20',
      text: 'text-blue-600 dark:text-blue-400',
      targetTab: 'tracker',
    },
    {
      title: 'Resolved Tickets',
      value: summary.resolved_tickets,
      subtitle: 'Verified & closed cases',
      icon: CheckCircle2,
      bg: 'bg-emerald-50 dark:bg-emerald-500/10',
      border: 'border-emerald-100 dark:border-emerald-500/20',
      text: 'text-emerald-600 dark:text-emerald-400',
      targetTab: 'tracker',
    },
    {
      title: 'High Priority',
      value: summary.high_priority,
      subtitle: 'Active urgent escalations',
      icon: Flame,
      bg: 'bg-rose-50 dark:bg-rose-500/10',
      border: 'border-rose-100 dark:border-rose-500/20',
      text: 'text-rose-600 dark:text-rose-400',
      targetTab: 'tracker',
    },
    {
      title: 'Preventive Due',
      value: summary.preventive_due,
      subtitle: 'Checks due within 7 days',
      icon: CalendarClock,
      bg: 'bg-purple-50 dark:bg-purple-500/10',
      border: 'border-purple-100 dark:border-purple-500/20',
      text: 'text-purple-600 dark:text-purple-400',
      targetTab: 'analytics',
    },
  ];

  const totalCondAssets = assetCondition.reduce((acc, item) => acc + item.value, 0) || 1;
  const nonZeroConditions = assetCondition.filter((c) => c.value > 0);

  return (
    <div className="space-y-6">
      {/* 6 Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.title}
              type="button"
              onClick={() => onNavigateTab(card.targetTab)}
              className="glass-panel glass-panel-hover p-4 sm:p-5 rounded-2xl text-left flex flex-col justify-between cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2 w-full">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {card.title}
                  </p>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {card.value}
                  </h3>
                </div>
                <div
                  className={`w-10 h-10 rounded-xl ${card.bg} ${card.border} border flex items-center justify-center ${card.text} shrink-0`}
                >
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 w-full truncate">
                {card.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Middle Section: Recent Incidents + Campus Asset Condition */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Recent Maintenance Incidents */}
        <div className="lg:col-span-7 glass-panel p-5 sm:p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Recent Maintenance Incidents
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Latest equipment and facility complaints reported across campus
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('tracker')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              View Tracker <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase text-[11px]">
                  <th className="py-2.5 pr-3 font-semibold">Ticket / Issue</th>
                  <th className="py-2.5 px-3 font-semibold">Asset</th>
                  <th className="py-2.5 px-3 font-semibold">Priority</th>
                  <th className="py-2.5 pl-3 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {recentIncidents.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400">
                      No maintenance incidents logged yet.
                    </td>
                  </tr>
                ) : (
                  recentIncidents.map((inc) => (
                    <tr
                      key={inc.id}
                      onClick={() => onOpenComplaint(inc)}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-slate-800 dark:text-slate-100 line-clamp-1">
                          {inc.title}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                          <span className="font-mono text-indigo-600 dark:text-indigo-400">
                            {inc.ticket_code}
                          </span>
                          <span>• {new Date(inc.created_at).toLocaleDateString()}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                        <div className="font-medium line-clamp-1">
                          {inc.asset?.name || inc.category}
                        </div>
                        <div className="text-[11px] text-slate-400 line-clamp-1">
                          {inc.asset?.asset_code || inc.location_snapshot}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <MaintenanceBadge value={inc.priority} kind="priority" />
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <MaintenanceBadge value={inc.status} kind="status" />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Campus Asset Condition */}
        <div className="lg:col-span-5 glass-panel p-5 sm:p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Campus Asset Condition
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Live equipment health distribution across {summary.total_assets} assets
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('assets')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              Assets <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={nonZeroConditions.length ? nonZeroConditions : [{ name: 'No Data', value: 1, color: '#cbd5e1' }]}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={42}
                    outerRadius={70}
                    paddingAngle={4}
                  >
                    {(nonZeroConditions.length ? nonZeroConditions : [{ color: '#cbd5e1' }]).map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#fff',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-3">
              {assetCondition.map((cond) => {
                const pct = Math.round((cond.value / totalCondAssets) * 100);
                return (
                  <div key={cond.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: cond.color }}
                        />
                        {cond.name}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 font-medium">
                        {cond.value} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, backgroundColor: cond.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Upcoming Maintenance */}
      <div className="glass-panel p-5 sm:p-6 rounded-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Upcoming Maintenance
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Scheduled inspections, calibrations, and overdue preventive checks
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('analytics')}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 self-start sm:self-auto"
          >
            View AI Preventive Plan <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {upcomingMaintenance.length === 0 ? (
            <div className="col-span-full py-8 text-center text-xs text-slate-400">
              All preventive maintenance schedules are up to date.
            </div>
          ) : (
            upcomingMaintenance.map((pm) => (
              <div
                key={pm.id}
                className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 rounded-md">
                      {pm.asset_code || `AST-${pm.asset_id}`}
                    </span>
                    <MaintenanceBadge value={pm.status} kind="preventive" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                    {pm.title}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                    {pm.asset_name}
                  </p>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{pm.asset_location || 'Campus Facility'}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(pm.scheduled_date).toLocaleDateString()}
                  </span>
                  {canManage && pm.status !== 'COMPLETED' ? (
                    <button
                      type="button"
                      onClick={() => onCompletePreventive(pm.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-colors"
                    >
                      <Check className="w-3 h-3" />
                      Mark Done
                    </button>
                  ) : (
                    <span className="text-slate-400 font-medium">
                      {pm.assignee?.full_name || 'Unassigned'}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default OverviewSection;
