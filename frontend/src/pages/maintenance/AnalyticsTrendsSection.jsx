import React from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  CalendarPlus,
  Repeat,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { MaintenanceBadge } from './MaintenanceBadges';

const CONDITION_COLORS = {
  EXCELLENT: '#10b981',
  GOOD: '#6366f1',
  FAIR: '#f59e0b',
  NEEDS_REPAIR: '#f97316',
  CRITICAL: '#f43f5e',
};

const AnalyticsTrendsSection = ({ analytics, canManage, onScheduleRecommended }) => {
  if (!analytics) {
    return (
      <div className="glass-panel p-10 rounded-2xl text-center text-xs text-slate-400">
        Loading AI analytics and predictive maintenance insights...
      </div>
    );
  }

  const {
    health_score = 0,
    total_assets = 0,
    total_complaints = 0,
    frequently_damaged_assets = [],
    repeated_complaints = [],
    department_stats = [],
    priority_trends = [],
    condition_analysis = [],
    preventive_recommendations = [],
  } = analytics;

  const nonZeroCond = condition_analysis.filter((c) => c.count > 0);

  return (
    <div className="space-y-6">
      {/* Top AI Health Banner */}
      <div className="glass-panel p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-indigo-50/70 via-white to-purple-50/70 dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900 border border-indigo-100 dark:border-indigo-500/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            AI Predictive Maintenance Intelligence
          </div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Campus Equipment Health & Risk Trends
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real-time pattern recognition across {total_assets} campus assets and {total_complaints} maintenance records.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Health Index
            </span>
            <span className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
              {health_score}%
            </span>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              AI Action Alerts
            </span>
            <span className="text-2xl font-extrabold text-rose-600 dark:text-rose-400">
              {preventive_recommendations.length}
            </span>
          </div>
        </div>
      </div>

      {/* Charts Row 1: High-Priority Complaint Trends + Department-wise Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* High-Priority Complaint Trends */}
        <div className="glass-panel p-5 sm:p-6 rounded-2xl space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-rose-500" />
              High-Priority Complaint Trends
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Monthly volume of total, high-priority, and resolved maintenance tickets
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={priority_trends}>
                <XAxis dataKey="period" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#fff',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Area type="monotone" dataKey="total" name="Total" stroke="#6366f1" fill="#6366f1" fillOpacity={0.18} />
                <Area type="monotone" dataKey="high_priority" name="High Priority" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.22} />
                <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#10b981" fill="#10b981" fillOpacity={0.14} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Department-wise Complaint Statistics */}
        <div className="glass-panel p-5 sm:p-6 rounded-2xl space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-indigo-500" />
              Department-wise Complaint Statistics
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Open, in-progress, resolved, and high-priority distribution by department
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={department_stats}>
                <XAxis dataKey="department" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#fff',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="open" name="Open" stackId="a" fill="#f59e0b" radius={[0, 0, 0, 0]} />
                <Bar dataKey="in_progress" name="In Progress" stackId="a" fill="#6366f1" />
                <Bar dataKey="resolved" name="Resolved" stackId="a" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Asset Condition Analysis + Frequently Damaged Assets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Asset Condition Analysis */}
        <div className="lg:col-span-5 glass-panel p-5 sm:p-6 rounded-2xl space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-500" />
              Asset Condition Analysis
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Health classification across registered equipment inventory
            </p>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={nonZeroCond.length ? nonZeroCond : [{ condition: 'GOOD', count: 1 }]}
                  dataKey="count"
                  nameKey="condition"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={78}
                  paddingAngle={4}
                >
                  {(nonZeroCond.length ? nonZeroCond : [{ condition: 'GOOD' }]).map((entry, idx) => (
                    <Cell key={idx} fill={CONDITION_COLORS[entry.condition] || '#6366f1'} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#fff',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Frequently Damaged Assets */}
        <div className="lg:col-span-7 glass-panel p-5 sm:p-6 rounded-2xl space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Frequently Damaged Assets
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Assets ranked by cumulative breakdowns, high-priority faults, and current condition
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase text-[11px]">
                  <th className="py-2 pr-3">Asset</th>
                  <th className="py-2 px-3">Department</th>
                  <th className="py-2 px-3">Faults</th>
                  <th className="py-2 px-3">Condition</th>
                  <th className="py-2 pl-3 text-right">Risk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {frequently_damaged_assets.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-400">
                      No frequently damaged assets identified.
                    </td>
                  </tr>
                ) : (
                  frequently_damaged_assets.map((item) => (
                    <tr key={item.asset_id}>
                      <td className="py-2.5 pr-3">
                        <div className="font-semibold text-slate-800 dark:text-slate-100">{item.name}</div>
                        <div className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400">
                          {item.asset_code}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{item.department}</td>
                      <td className="py-2.5 px-3 font-bold text-slate-800 dark:text-white">
                        {item.total_complaints} ({item.open_complaints} open)
                      </td>
                      <td className="py-2.5 px-3">
                        <MaintenanceBadge value={item.condition} kind="condition" />
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <MaintenanceBadge value={item.risk_level} kind="priority" />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Row 3: Repeated Maintenance Complaints & Preventive Maintenance Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Repeated Maintenance Complaints */}
        <div className="glass-panel p-5 sm:p-6 rounded-2xl space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Repeat className="w-4 h-4 text-rose-500" />
              Repeated Maintenance Complaints
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Recurring fault clusters detected across historical maintenance logs
            </p>
          </div>

          <div className="space-y-3">
            {repeated_complaints.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                No repeated complaint clusters detected.
              </p>
            ) : (
              repeated_complaints.map((rep) => (
                <div
                  key={rep.pattern_key}
                  className="p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs text-slate-900 dark:text-white">
                        {rep.asset_name}
                      </span>
                      {rep.asset_code && (
                        <span className="text-[10px] font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {rep.asset_code}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Latest: {rep.latest_issue}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {rep.department} • {rep.category}
                      {rep.avg_resolution_hours ? ` • Avg fix: ${rep.avg_resolution_hours}h` : ''}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 text-[11px] font-bold shrink-0">
                    {rep.occurrences}x faults
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Preventive Maintenance Recommendations */}
        <div className="glass-panel p-5 sm:p-6 rounded-2xl space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-500" />
              AI Preventive Maintenance Recommendations
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Proactive servicing interventions generated from fault velocity & asset wear
            </p>
          </div>

          <div className="space-y-3">
            {preventive_recommendations.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                All campus equipment is operating within healthy preventive intervals.
              </p>
            ) : (
              preventive_recommendations.map((rec) => (
                <div
                  key={rec.asset_id}
                  className="p-3.5 rounded-2xl bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-500/20 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                          {rec.asset_code}
                        </span>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                          {rec.asset_name}
                        </h4>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {rec.reason}
                      </p>
                    </div>
                    <MaintenanceBadge value={rec.urgency} kind="priority" />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                    <p className="text-[11px] font-medium text-slate-700 dark:text-slate-200">
                      {rec.recommended_action}
                    </p>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => onScheduleRecommended(rec)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold shrink-0 self-start sm:self-auto"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        Schedule Check
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsTrendsSection;
