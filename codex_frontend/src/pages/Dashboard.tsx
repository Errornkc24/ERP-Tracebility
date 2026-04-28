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
  Clock, Percent, Database, Activity, Zap, ShoppingCart, RotateCcw
} from 'lucide-react';
import { getModuleLabel, formatDateTime, getStateColor } from '../lib/constants';

const CHART_COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#ef4444', '#84cc16'];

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
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <motion.h1 variants={item} className="theme-heading text-4xl font-extrabold tracking-tight mb-2">
            Network <span className="bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">Overview</span>
          </motion.h1>
          <motion.p variants={item} className="theme-muted flex items-center gap-2 font-mono text-sm">
            <Zap className="w-4 h-4 text-amber-400" />
            Live blockchain metrics — {stats?.totalTransactions?.toLocaleString('en-IN')} blocks validated
          </motion.p>
        </div>
      </div>

      {/* Stats Grid - 8 Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <motion.div
            key={card.label}
            variants={item}
            whileHover={{ y: -5, transition: { duration: 0.2 } }}
            className="glass-card display-card rounded-3xl p-6 relative overflow-hidden group"
          >
            <div className={`absolute top-0 right-0 w-24 h-24 blur-3xl -mr-8 -mt-8 transition-opacity duration-500 opacity-20 group-hover:opacity-40 ${card.bg}`} />
            <div className="flex items-start justify-between mb-4">
              <div className={`p-3 rounded-2xl ${card.bg} border border-white/5`}>
                <card.icon className={`w-6 h-6 ${card.color}`} />
              </div>
              <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest text-right">{card.label}</span>
            </div>
            <div className="space-y-1">
              <h3 className={`text-2xl font-bold ${card.color} tracking-tight`}>{card.value}</h3>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Main Bento Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Transaction Volume */}
        <motion.div 
          variants={item}
          className="lg:col-span-8 glass-card display-card rounded-3xl p-8 relative"
        >
          <h3 className="text-lg font-bold text-white mb-8">Transaction Throughput (90 days)</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={volume || []}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'Fira Code' }} 
                  tickFormatter={(v: string) => v.split('-').slice(1).join('/')} 
                />
                <YAxis 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'Fira Code' }} 
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(15, 23, 42, 0.9)', 
                    border: '1px solid rgba(255,255,255,0.1)', 
                    borderRadius: '12px',
                    backdropFilter: 'blur(10px)',
                    fontSize: '12px'
                  }} 
                />
                <Area 
                  type="monotone" 
                  dataKey="count" 
                  stroke="#3b82f6" 
                  fill="url(#colorCount)" 
                  strokeWidth={3} 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Module Distribution */}
        <motion.div 
          variants={item}
          className="lg:col-span-4 glass-card display-card rounded-3xl p-8 flex flex-col"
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
                  <Tooltip />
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
          className="lg:col-span-6 glass-card display-card rounded-3xl p-8"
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
          className="lg:col-span-6 glass-card display-card rounded-3xl p-8"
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
          className="lg:col-span-4 glass-card display-card rounded-3xl p-8"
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
          className="lg:col-span-4 glass-card display-card rounded-3xl p-8"
        >
          <h3 className="text-lg font-bold text-white mb-6">Anomaly Trend</h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={disputeTrend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 10 }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b' }} />
                <Line type="monotone" dataKey="count" stroke="#ef4444" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Org Comparison */}
        <motion.div 
          variants={item}
          className="lg:col-span-4 glass-card display-card rounded-3xl p-8"
        >
          <h3 className="text-lg font-bold text-white mb-6">Organization Comparison</h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={Object.values(orgData).slice(0, 8)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#64748b', fontSize: 10 }} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#64748b', fontSize: 9 }} width={80} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b' }} />
                <Bar dataKey="ORG_A" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                <Bar dataKey="ORG_B" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
                <Legend iconType="circle" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div 
          variants={item}
          className="lg:col-span-12 glass-card display-card rounded-3xl p-8"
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
