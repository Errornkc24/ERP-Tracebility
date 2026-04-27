import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Link } from 'react-router-dom';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar, Legend, LineChart, Line,
} from 'recharts';
import {
  TrendingUp, AlertTriangle, Users, ArrowDownRight, ArrowUpRight,
  Clock, Percent, Database
} from 'lucide-react';
import { getModuleLabel, formatDateTime, getStateColor } from '../lib/constants';

const CHART_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16',
  '#f97316', '#14b8a6', '#a855f7', '#6366f1', '#e11d48', '#0ea5e9', '#22c55e', '#eab308'];

export default function Dashboard() {
  const { data: stats } = useQuery({ queryKey: ['stats'], queryFn: () => api.dashboard.stats() as any });
  const { data: activity } = useQuery({ queryKey: ['activity'], queryFn: () => api.dashboard.activity(30) as any });
  const { data: volume } = useQuery({ queryKey: ['volume'], queryFn: () => api.dashboard.volume(90) as any });
  const { data: o2cFunnel } = useQuery({ queryKey: ['o2c-funnel'], queryFn: () => api.dashboard.o2cFunnel() as any });
  const { data: r2cFunnel } = useQuery({ queryKey: ['r2c-funnel'], queryFn: () => api.dashboard.r2cFunnel() as any });
  const { data: topActors } = useQuery({ queryKey: ['top-actors'], queryFn: () => api.dashboard.topActors(10) as any });
  const { data: moduleCounts } = useQuery({ queryKey: ['module-counts'], queryFn: () => api.dashboard.moduleCounts() as any });
  const { data: disputeTrend } = useQuery({ queryKey: ['dispute-trend'], queryFn: () => api.dashboard.disputeTrend() as any });
  const { data: orgComparison } = useQuery({ queryKey: ['org-comparison'], queryFn: () => api.dashboard.orgComparison() as any });

  const statCards = stats ? [
    { label: 'Total Transactions', value: stats.totalTransactions?.toLocaleString('en-IN'), icon: Database, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { label: 'Active O2C Cycles', value: stats.activeO2C?.toLocaleString('en-IN'), icon: TrendingUp, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { label: 'Active R2C Cycles', value: stats.activeR2C?.toLocaleString('en-IN'), icon: ArrowDownRight, color: 'text-amber-400', bg: 'bg-amber-500/10' },
    { label: 'Anomalies Detected', value: stats.anomalies, icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-500/10' },
    { label: 'Dispute Rate', value: `${stats.disputeRate}%`, icon: Percent, color: 'text-purple-400', bg: 'bg-purple-500/10' },
    { label: 'Return Rate', value: `${stats.returnRate}%`, icon: ArrowUpRight, color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
    { label: 'Avg Settlement', value: `${stats.avgSettlementDays}d`, icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/10' },
    { label: 'Active Actors', value: stats.totalActors, icon: Users, color: 'text-pink-400', bg: 'bg-pink-500/10' },
  ] : [];

  // Module distribution pie data
  const pieData = (moduleCounts || []).map((m: any) => ({
    name: getModuleLabel(m.moduleType),
    value: m.count,
    type: m.businessProcess,
  }));

  // Org comparison data
  const orgData: Record<string, any> = {};
  (orgComparison || []).forEach((r: any) => {
    const label = getModuleLabel(r.module_type);
    if (!orgData[label]) orgData[label] = { name: label };
    orgData[label][r.organization_id] = r.count;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-sm text-slate-400 mt-1">Blockchain ERP audit overview — {stats?.totalTransactions?.toLocaleString('en-IN')} transactions on-chain</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-slate-500 uppercase tracking-wide">{card.label}</span>
              <div className={`p-2 rounded-lg ${card.bg}`}>
                <card.icon className={`w-4 h-4 ${card.color}`} />
              </div>
            </div>
            <p className={`text-2xl font-bold ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Funnel Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* O2C Funnel */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">O2C Pipeline Funnel</h3>
          <div className="space-y-2">
            {(o2cFunnel || []).map((stage: any) => (
              <div key={stage.stage} className="flex items-center gap-3">
                <span className="text-xs text-slate-500 w-24 truncate">{stage.stage}</span>
                <div className="flex-1 bg-slate-800 rounded-full h-6 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-600 to-blue-400 flex items-center px-2 transition-all duration-500"
                    style={{ width: `${Math.max(stage.percentage, 5)}%` }}
                  >
                    <span className="text-[10px] text-white font-medium">{stage.count}</span>
                  </div>
                </div>
                <span className="text-xs text-slate-400 w-10 text-right">{stage.percentage}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* R2C Funnel */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">R2C Return Funnel</h3>
          <div className="space-y-2">
            {(r2cFunnel || []).map((stage: any) => (
              <div key={stage.stage} className="flex items-center gap-3">
                <span className="text-xs text-slate-500 w-24 truncate">{stage.stage}</span>
                <div className="flex-1 bg-slate-800 rounded-full h-6 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-600 to-amber-400 flex items-center px-2 transition-all duration-500"
                    style={{ width: `${Math.max(stage.percentage, 5)}%` }}
                  >
                    <span className="text-[10px] text-white font-medium">{stage.count}</span>
                  </div>
                </div>
                <span className="text-xs text-slate-400 w-10 text-right">{stage.percentage}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Transaction Volume */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Transaction Volume (90 days)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={volume || []}>
              <defs>
                <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 10 }} tickFormatter={(v: string) => v.slice(5)} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
              <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }} />
              <Area type="monotone" dataKey="count" stroke="#3b82f6" fill="url(#colorCount)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Module Distribution */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Module Distribution</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
              >
                {pieData.map((_: any, i: number) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8, fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-1 mt-2">
            {pieData.slice(0, 8).map((d: any, i: number) => (
              <div key={d.name} className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: CHART_COLORS[i] }} />
                <span className="text-[10px] text-slate-400 truncate">{d.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Second Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Actors */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Top Actors by Activity</h3>
          <div className="space-y-2">
            {(topActors || []).map((actor: any, i: number) => (
              <Link
                key={actor.userId}
                to={`/actors/${actor.userId}`}
                className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <span className="text-xs text-slate-600 w-4">{i + 1}</span>
                <div className="w-7 h-7 rounded-full bg-blue-500/20 flex items-center justify-center text-xs font-medium text-blue-400">
                  {actor.name.split(' ').map((n: string) => n[0]).join('')}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-white truncate">{actor.name}</p>
                  <p className="text-[10px] text-slate-500">{actor.role.replace(/_/g, ' ')}</p>
                </div>
                <span className="text-xs font-mono text-slate-400">{actor.actionCount}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Dispute Trend */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Anomaly Trend</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={disputeTrend || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 10 }} tickFormatter={(v: string) => v.slice(5)} />
              <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
              <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }} />
              <Line type="monotone" dataKey="count" stroke="#ef4444" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Org Comparison */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white mb-4">Organization Comparison</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={Object.values(orgData).slice(0, 8)} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis type="number" tick={{ fill: '#64748b', fontSize: 10 }} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#64748b', fontSize: 9 }} width={80} />
              <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="ORG_A" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              <Bar dataKey="ORG_B" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-white mb-4">Recent Blockchain Activity</h3>
        <div className="space-y-1 max-h-80 overflow-auto">
          {(activity || []).map((item: any) => (
            <Link
              key={item.recordId + item.timestamps.eventTime}
              to={`/records/${item.recordId}`}
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800 transition-colors group"
            >
              <div className="w-2 h-2 rounded-full bg-blue-400" />
              <span className={`text-[10px] px-2 py-0.5 rounded-full border ${getStateColor(item.state)}`}>
                {item.state}
              </span>
              <span className="text-xs text-slate-400">{getModuleLabel(item.moduleType)}</span>
              <span className="text-[10px] text-slate-600 font-mono">{item.recordId.slice(0, 8)}...</span>
              <span className="text-xs text-slate-500 ml-auto">{item.actor.name}</span>
              <span className="text-[10px] text-slate-600">{formatDateTime(item.timestamps.eventTime)}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
