import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar, Legend, LineChart, Line,
} from 'recharts';
import {
  TrendingUp, AlertTriangle, Users, ArrowDownRight, ArrowUpRight,
  Clock, Percent, Database, Activity, Shield, Zap, ShoppingCart, RotateCcw
} from 'lucide-react';
import { getModuleLabel, formatDateTime, getStateColor } from '../lib/constants';

const CHART_COLORS = ['#5b7a99', '#7d688a', '#9b6f7c', '#a48457', '#6a8e7b', '#608690', '#a25a52', '#87955f'];

const TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: 'var(--bg-card-solid)',
  border: '1px solid var(--border-default)',
  borderRadius: '12px',
  backdropFilter: 'blur(10px)',
  fontSize: '12px',
  color: 'var(--text-primary)',
  boxShadow: 'var(--shadow-card)',
};
const AXIS_TICK = { fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'Fira Code' };
const GRID_STROKE = 'var(--border-subtle)';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05
    }
  }
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 }
};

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

  const pieData = (moduleCounts || []).map((m: any) => ({
    name: getModuleLabel(m.moduleType),
    value: m.count,
  }));

  const orgData: Record<string, any> = {};
  (orgComparison || []).forEach((r: any) => {
    const label = getModuleLabel(r.module_type);
    if (!orgData[label]) orgData[label] = { name: label };
    orgData[label][r.organization_id] = r.count;
  });

  return (
    <motion.div 
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-8 pb-12"
    >
      {/* Hero card */}
      <motion.div
        variants={item}
        className="relative overflow-hidden rounded-3xl p-8 md:p-10"
        style={{
          background: 'var(--gradient-hero)',
          border: '1px solid var(--border-default)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <div className="absolute inset-0 grid-pattern opacity-30 pointer-events-none" />
        <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full blur-3xl opacity-30 pointer-events-none"
             style={{ background: 'radial-gradient(circle, var(--accent) 0%, transparent 70%)' }} />
        <div className="absolute -bottom-32 -left-10 w-72 h-72 rounded-full blur-3xl opacity-20 pointer-events-none"
             style={{ background: 'radial-gradient(circle, var(--accent-2) 0%, transparent 70%)' }} />

        <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 mb-3">
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold uppercase tracking-widest"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-default)',
                  color: 'var(--accent)',
                }}
              >
                <Zap className="w-3 h-3" /> Live
              </span>
              <span className="text-[11px] font-mono" style={{ color: 'var(--text-tertiary)' }}>
                {stats?.totalTransactions?.toLocaleString('en-IN')} blocks validated
              </span>
            </div>
            <motion.h1
              variants={item}
              className="font-display text-[40px] md:text-5xl font-bold tracking-tight leading-[1.05] mb-3"
              style={{ color: 'var(--text-primary)' }}
            >
              Network{' '}
              <span className="text-gradient">Overview</span>
            </motion.h1>
            <motion.p
              variants={item}
              className="text-[15px] leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              Real-time blockchain traceability across the supply chain.
              Monitor every order, return, and ledger entry as it happens.
            </motion.p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/search"
              className="px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all"
              style={{
                background: 'linear-gradient(135deg, var(--accent), var(--accent-3))',
                color: '#fff',
                boxShadow: '0 4px 14px rgba(0,0,0,0.2)',
              }}
            >
              <Activity className="w-4 h-4" /> Live Search
            </Link>
            <Link
              to="/query"
              className="px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                color: 'var(--text-primary)',
              }}
            >
              <Shield className="w-4 h-4" /> Query Builder
            </Link>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid - 8 Cards (redesigned: rail + big number + label below) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <motion.div
            key={card.label}
            variants={item}
            className="card-hover relative overflow-hidden rounded-2xl p-5 group"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div
              className="absolute left-0 top-4 bottom-4 w-[3px] rounded-r-full transition-all duration-300 group-hover:w-1"
              style={{ backgroundColor: 'currentColor' }}
            >
              <span className={`block w-full h-full ${card.color}`} style={{ backgroundColor: 'currentColor' }} />
            </div>
            <div className={`absolute top-0 right-0 w-32 h-32 blur-3xl -mr-10 -mt-10 transition-opacity duration-500 opacity-20 group-hover:opacity-50 ${card.bg}`} />
            <div className="flex items-start justify-between mb-5 relative">
              <div className={`p-2.5 rounded-xl ${card.bg}`} style={{ border: '1px solid var(--border-subtle)' }}>
                <card.icon className={`w-[18px] h-[18px] ${card.color}`} strokeWidth={2.2} />
              </div>
            </div>
            <div className="space-y-1 relative">
              <h3 className={`font-display text-3xl font-bold tracking-tight ${card.color}`}>{card.value}</h3>
              <p className="text-[11px] font-mono uppercase tracking-wider" style={{ color: 'var(--text-tertiary)' }}>
                {card.label}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Main Bento Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Transaction Volume */}
        <motion.div 
          variants={item}
          className="lg:col-span-8 glass-card rounded-3xl p-8 relative"
        >
          <h3 className="text-lg font-bold text-white mb-8">Transaction Throughput (90 days)</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={volume || []}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#5b7a99" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#5b7a99" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={AXIS_TICK}
                  tickFormatter={(v: string) => v.split('-').slice(1).join('/')}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={AXIS_TICK}
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="#5b7a99"
                  fill="url(#colorCount)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Module Distribution */}
        <motion.div 
          variants={item}
          className="lg:col-span-4 glass-card rounded-3xl p-8 flex flex-col"
        >
          <h3 className="text-lg font-bold text-white mb-2">Module Composition</h3>
          <p className="text-xs text-slate-500 mb-8">Workload distribution</p>
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="h-[220px] w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={8}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieData.map((_: any, i: number) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-bold text-white">{(moduleCounts || []).length}</span>
                <span className="text-[10px] text-slate-500 uppercase tracking-tighter">Modules</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-4 w-full">
               {pieData.slice(0, 6).map((d: any, i: number) => (
                 <div key={d.name} className="flex items-center gap-1.5">
                   <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: CHART_COLORS[i] }} />
                   <span className="text-[9px] text-slate-500 truncate font-mono uppercase">{d.name}</span>
                 </div>
               ))}
            </div>
          </div>
        </motion.div>

        {/* O2C Funnel */}
        <motion.div 
          variants={item}
          className="lg:col-span-6 glass-card rounded-3xl p-8"
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20">
              <ShoppingCart className="w-4 h-4 text-blue-400" />
            </div>
            <h3 className="text-lg font-bold text-white">O2C Pipeline Funnel</h3>
          </div>
          <div className="space-y-4">
            {(o2cFunnel || []).map((stage: any) => (
              <div key={stage.stage} className="flex items-center gap-4">
                <span className="text-[10px] font-mono text-slate-400 w-24 truncate">{stage.stage}</span>
                <div className="flex-1 h-6 bg-white/5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(stage.percentage, 5)}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-blue-600 to-blue-400 flex items-center px-2"
                  >
                    <span className="text-[9px] text-white font-bold">{stage.count}</span>
                  </motion.div>
                </div>
                <span className="text-[10px] font-mono text-slate-500 w-8 text-right">{stage.percentage}%</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* R2C Funnel */}
        <motion.div 
          variants={item}
          className="lg:col-span-6 glass-card rounded-3xl p-8"
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <RotateCcw className="w-4 h-4 text-amber-400" />
            </div>
            <h3 className="text-lg font-bold text-white">R2C Return Funnel</h3>
          </div>
          <div className="space-y-4">
            {(r2cFunnel || []).map((stage: any) => (
              <div key={stage.stage} className="flex items-center gap-4">
                <span className="text-[10px] font-mono text-slate-400 w-24 truncate">{stage.stage}</span>
                <div className="flex-1 h-6 bg-white/5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(stage.percentage, 5)}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-amber-600 to-orange-400 flex items-center px-2"
                  >
                    <span className="text-[9px] text-white font-bold">{stage.count}</span>
                  </motion.div>
                </div>
                <span className="text-[10px] font-mono text-slate-500 w-8 text-right">{stage.percentage}%</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Top Actors */}
        <motion.div 
          variants={item}
          className="lg:col-span-4 glass-card rounded-3xl p-8"
        >
          <h3 className="text-lg font-bold text-white mb-6">Top Actors by Activity</h3>
          <div className="space-y-3">
            {(topActors || []).map((actor: any) => (
              <Link
                key={actor.userId}
                to={`/actors/${actor.userId}`}
                className="flex items-center gap-3 p-3 rounded-2xl hover:bg-white/5 transition-all border border-transparent hover:border-white/5"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-xs font-bold text-blue-400">
                  {actor.name ? actor.name.split(' ').map((n: string) => n[0]).join('') : 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white truncate">{actor.name}</p>
                  <p className="text-[10px] text-slate-500 uppercase">{actor.role?.replace(/_/g, ' ')}</p>
                </div>
                <span className="text-xs font-mono text-slate-400">{actor.actionCount}</span>
              </Link>
            ))}
          </div>
        </motion.div>

        {/* Anomaly Trend */}
        <motion.div 
          variants={item}
          className="lg:col-span-4 glass-card rounded-3xl p-8"
        >
          <h3 className="text-lg font-bold text-white mb-6">Anomaly Trend</h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={disputeTrend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="date" tick={AXIS_TICK} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={AXIS_TICK} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Line type="monotone" dataKey="count" stroke="#a25a52" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Org Comparison */}
        <motion.div 
          variants={item}
          className="lg:col-span-4 glass-card rounded-3xl p-8"
        >
          <h3 className="text-lg font-bold text-white mb-6">Organization Comparison</h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={Object.values(orgData).slice(0, 8)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
                <XAxis type="number" tick={AXIS_TICK} />
                <YAxis type="category" dataKey="name" tick={{ ...AXIS_TICK, fontSize: 9 }} width={80} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="ORG_A" fill="#5b7a99" radius={[0, 4, 4, 0]} />
                <Bar dataKey="ORG_B" fill="#a48457" radius={[0, 4, 4, 0]} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11, color: 'var(--text-secondary)' }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div 
          variants={item}
          className="lg:col-span-12 glass-card rounded-3xl p-8"
        >
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <Activity className="w-5 h-5 text-blue-500 animate-pulse" />
              <h3 className="text-lg font-bold text-white">Recent Blockchain Activity</h3>
            </div>
            <Link to="/search" className="text-xs text-blue-400 hover:underline font-mono">VIEW ALL HISTORY</Link>
          </div>
          <div className="space-y-2">
            {(activity || []).map((item: any) => (
              <Link
                key={item.recordId + item.timestamps?.eventTime}
                to={`/records/${item.recordId}`}
                className="flex items-center gap-4 p-4 hover:bg-white/5 rounded-2xl border border-white/5 transition-all"
              >
                <div className="w-2 h-2 rounded-full bg-blue-500" />
                <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStateColor(item.state)} uppercase tracking-tighter w-fit`}>
                    {item.state}
                  </span>
                  <span className="text-xs text-slate-300 font-bold truncate">{getModuleLabel(item.moduleType)}</span>
                  <span className="text-[10px] text-slate-500 font-mono truncate">{item.recordId}</span>
                  <div className="text-right">
                    <span className="text-xs text-slate-400 font-bold">{item.actor?.name}</span>
                    <p className="text-[10px] text-slate-600 font-mono">{item.timestamps ? formatDateTime(item.timestamps.eventTime) : 'N/A'}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </motion.div>

      </div>
    </motion.div>
  );
}
