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
  Clock, Percent, Database, Activity, ShoppingCart, RotateCcw,
  ArrowRight,
} from 'lucide-react';
import { getModuleLabel, formatDateTime, getStateColor } from '../lib/constants';

const CHART_PALETTE = ['#e8a04a', '#4ec9c4', '#c87dd8', '#7c80d8', '#3fbc88', '#3eb4ca', '#d96565', '#b8c050'];

const TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: 'var(--bg-card-solid)',
  border: '1px solid var(--border-default)',
  borderRadius: '4px',
  fontSize: '11px',
  fontFamily: 'JetBrains Mono, monospace',
  color: 'var(--text-primary)',
  boxShadow: 'var(--shadow-elevated)',
  padding: '8px 10px',
};
const AXIS_TICK = { fill: 'var(--text-muted)', fontSize: 10, fontFamily: 'JetBrains Mono' };
const GRID_STROKE = 'var(--rule)';

const fade = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.25 } },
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

  const kpis = stats ? [
    { label: 'Transactions', value: stats.totalTransactions?.toLocaleString('en-IN'), icon: Database, accent: 'var(--accent)' },
    { label: 'Active O2C', value: stats.activeO2C?.toLocaleString('en-IN'), icon: TrendingUp, accent: 'var(--pos)' },
    { label: 'Active R2C', value: stats.activeR2C?.toLocaleString('en-IN'), icon: ArrowDownRight, accent: 'var(--accent-2)' },
    { label: 'Anomalies', value: stats.anomalies, icon: AlertTriangle, accent: 'var(--neg)' },
    { label: 'Dispute %', value: `${stats.disputeRate}%`, icon: Percent, accent: 'var(--accent-3)' },
    { label: 'Return %', value: `${stats.returnRate}%`, icon: ArrowUpRight, accent: 'var(--accent-2)' },
    { label: 'Avg Settle', value: `${stats.avgSettlementDays}d`, icon: Clock, accent: 'var(--accent)' },
    { label: 'Actors', value: stats.totalActors, icon: Users, accent: 'var(--accent-3)' },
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
    <motion.div initial="hidden" animate="show" className="pb-12 max-w-[1600px] mx-auto">

      {/* MASTHEAD */}
      <motion.header variants={fade} className="mb-8 pt-2">
        <div className="flex items-baseline justify-between gap-4 mb-3">
          <div className="label-tag" style={{ color: 'var(--accent)' }}>Issue No. {new Date().toISOString().slice(0, 10)}</div>
          <div className="label-tag hidden md:block">Real-time edition</div>
        </div>
        <div className="border-y" style={{ borderColor: 'var(--text-primary)', borderTopWidth: '3px', borderBottomWidth: '1px' }}>
          <div className="py-4 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <h1 className="text-display text-[56px] md:text-[72px] leading-[0.92]" style={{ color: 'var(--text-primary)' }}>
              The <span className="italic" style={{ color: 'var(--accent)' }}>Network</span><br className="md:hidden" />
              <span className="text-[40px] md:text-[56px] block md:inline ml-0 md:ml-4" style={{ color: 'var(--text-secondary)' }}>
                — at a glance.
              </span>
            </h1>
            <div className="flex flex-col items-start md:items-end gap-1 shrink-0">
              <div className="num-feature text-[13px]" style={{ color: 'var(--text-tertiary)' }}>
                {stats?.totalTransactions?.toLocaleString('en-IN')} blocks validated
              </div>
              <div className="flex items-center gap-2">
                <Link
                  to="/search"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium transition-colors"
                  style={{
                    backgroundColor: 'var(--text-primary)',
                    color: 'var(--bg-base)',
                    borderRadius: '3px',
                  }}
                >
                  Inspect Records <ArrowRight className="w-3 h-3" />
                </Link>
                <Link
                  to="/query"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium transition-colors"
                  style={{
                    backgroundColor: 'transparent',
                    border: '1px solid var(--border-default)',
                    color: 'var(--text-primary)',
                    borderRadius: '3px',
                  }}
                >
                  Build Query
                </Link>
              </div>
            </div>
          </div>
        </div>
      </motion.header>

      {/* KPI RIBBON — flat row, gap-px reveals divider lines */}
      <motion.section
        variants={fade}
        className="mb-10 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-px"
        style={{
          backgroundColor: 'var(--rule)',
          border: '1px solid var(--rule)',
          borderRadius: '4px',
          overflow: 'hidden',
        }}
      >
        {kpis.map((k) => (
          <div
            key={k.label}
            className="px-4 py-4 relative"
            style={{ backgroundColor: 'var(--bg-card)' }}
          >
            <div className="flex items-start justify-between mb-2">
              <span className="label-tag">{k.label}</span>
              <k.icon className="w-3.5 h-3.5" style={{ color: k.accent }} strokeWidth={2} />
            </div>
            <div
              className="num-feature text-[28px] font-bold leading-none"
              style={{ color: 'var(--text-primary)' }}
            >
              {k.value}
            </div>
            <div
              className="mt-2 h-[2px]"
              style={{ backgroundColor: k.accent, width: '24px' }}
            />
          </div>
        ))}
      </motion.section>

      {/* THROUGHPUT — full-width chart with side caption */}
      <motion.section variants={fade} className="mb-10">
        <div className="section-head">
          <h2 className="text-display text-2xl" style={{ color: 'var(--text-primary)' }}>
            Transaction <span className="italic" style={{ color: 'var(--accent)' }}>Throughput</span>
          </h2>
          <span className="label-tag ml-auto">90-Day Window</span>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-3 space-y-3">
            <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Daily block-validation volume across the entire ledger. Spikes correlate with order-cycle peaks.
            </p>
            <div className="pt-3" style={{ borderTop: '1px solid var(--rule)' }}>
              <div className="label-tag mb-1">Peak</div>
              <div className="num-feature text-2xl" style={{ color: 'var(--text-primary)' }}>
                {Math.max(...((volume || []).map((v: any) => v.count) as number[]), 0).toLocaleString('en-IN')}
              </div>
            </div>
          </div>
          <div className="lg:col-span-9">
            <div
              className="h-[280px] w-full p-4"
              style={{ border: '1px solid var(--rule)', borderRadius: '4px', backgroundColor: 'var(--bg-card)' }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={volume || []}>
                  <defs>
                    <linearGradient id="vol" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={GRID_STROKE} vertical={false} />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={AXIS_TICK} tickFormatter={(v: string) => v.split('-').slice(1).join('/')} />
                  <YAxis axisLine={false} tickLine={false} tick={AXIS_TICK} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Area type="monotone" dataKey="count" stroke="var(--accent)" fill="url(#vol)" strokeWidth={1.75} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </motion.section>

      {/* FUNNELS + COMPOSITION — three columns split */}
      <motion.section variants={fade} className="mb-10">
        <div className="section-head">
          <h2 className="text-display text-2xl" style={{ color: 'var(--text-primary)' }}>
            Pipelines & <span className="italic" style={{ color: 'var(--accent-2)' }}>Composition</span>
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px" style={{ backgroundColor: 'var(--rule)', border: '1px solid var(--rule)', borderRadius: '4px', overflow: 'hidden' }}>
          {/* O2C funnel */}
          <div className="p-5" style={{ backgroundColor: 'var(--bg-card)' }}>
            <div className="flex items-center gap-2 mb-4">
              <ShoppingCart className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              <span className="label-tag" style={{ color: 'var(--text-secondary)' }}>O2C Pipeline</span>
            </div>
            <div className="space-y-2.5">
              {(o2cFunnel || []).map((stage: any) => (
                <FunnelRow key={stage.stage} {...stage} accent="var(--accent)" />
              ))}
            </div>
          </div>
          {/* R2C funnel */}
          <div className="p-5" style={{ backgroundColor: 'var(--bg-card)' }}>
            <div className="flex items-center gap-2 mb-4">
              <RotateCcw className="w-3.5 h-3.5" style={{ color: 'var(--accent-2)' }} />
              <span className="label-tag" style={{ color: 'var(--text-secondary)' }}>R2C Pipeline</span>
            </div>
            <div className="space-y-2.5">
              {(r2cFunnel || []).map((stage: any) => (
                <FunnelRow key={stage.stage} {...stage} accent="var(--accent-2)" />
              ))}
            </div>
          </div>
          {/* Module donut */}
          <div className="p-5 flex flex-col" style={{ backgroundColor: 'var(--bg-card)' }}>
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-3.5 h-3.5" style={{ color: 'var(--accent-3)' }} />
              <span className="label-tag" style={{ color: 'var(--text-secondary)' }}>Module Mix</span>
            </div>
            <div className="relative h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={2} dataKey="value" stroke="var(--bg-card)" strokeWidth={2}>
                    {pieData.map((_: any, i: number) => (
                      <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="num-feature text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  {(moduleCounts || []).length}
                </span>
                <span className="label-tag mt-0.5">Modules</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5 mt-3">
              {pieData.slice(0, 6).map((d: any, i: number) => (
                <div key={d.name} className="flex items-center gap-1.5">
                  <div className="w-2 h-2" style={{ backgroundColor: CHART_PALETTE[i] }} />
                  <span className="text-[10px] font-mono truncate" style={{ color: 'var(--text-tertiary)' }}>
                    {d.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.section>

      {/* THREE-COL: Top Actors / Anomaly / Org Compare */}
      <motion.section variants={fade} className="mb-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Actors data list */}
        <div>
          <div className="section-head">
            <h3 className="text-display text-xl" style={{ color: 'var(--text-primary)' }}>Top Actors</h3>
            <span className="label-tag ml-auto">By volume</span>
          </div>
          <div style={{ border: '1px solid var(--rule)', borderRadius: '4px' }}>
            {(topActors || []).map((actor: any, i: number) => (
              <Link
                key={actor.userId}
                to={`/actors/${actor.userId}`}
                className="flex items-center gap-3 px-4 py-2.5 transition-colors"
                style={{
                  borderTop: i > 0 ? '1px solid var(--rule)' : 'none',
                  backgroundColor: 'var(--bg-card)',
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-hover)'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-card)'}
              >
                <span className="num-feature text-[10px] w-6 shrink-0" style={{ color: 'var(--text-muted)' }}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                    {actor.name}
                  </div>
                  <div className="label-tag truncate">{actor.role?.replace(/_/g, ' ')}</div>
                </div>
                <span className="num-feature text-[12px]" style={{ color: 'var(--accent)' }}>
                  {actor.actionCount}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Anomaly trend */}
        <div>
          <div className="section-head">
            <h3 className="text-display text-xl" style={{ color: 'var(--text-primary)' }}>Anomalies</h3>
            <span className="label-tag ml-auto" style={{ color: 'var(--neg)' }}>30-Day</span>
          </div>
          <div className="h-[260px] p-3" style={{ border: '1px solid var(--rule)', borderRadius: '4px', backgroundColor: 'var(--bg-card)' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={disputeTrend || []}>
                <CartesianGrid stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={AXIS_TICK} tickFormatter={(v) => v.slice(5)} />
                <YAxis axisLine={false} tickLine={false} tick={AXIS_TICK} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Line type="monotone" dataKey="count" stroke="var(--neg)" strokeWidth={1.75} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Org comparison */}
        <div>
          <div className="section-head">
            <h3 className="text-display text-xl" style={{ color: 'var(--text-primary)' }}>Org Compare</h3>
            <span className="label-tag ml-auto">A vs B</span>
          </div>
          <div className="h-[260px] p-3" style={{ border: '1px solid var(--rule)', borderRadius: '4px', backgroundColor: 'var(--bg-card)' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={Object.values(orgData).slice(0, 8)} layout="vertical">
                <CartesianGrid stroke={GRID_STROKE} horizontal={false} />
                <XAxis type="number" axisLine={false} tickLine={false} tick={AXIS_TICK} />
                <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} tick={{ ...AXIS_TICK, fontSize: 9 }} width={80} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="ORG_A" fill="var(--accent)" />
                <Bar dataKey="ORG_B" fill="var(--accent-3)" />
                <Legend iconType="square" wrapperStyle={{ fontSize: 10, fontFamily: 'JetBrains Mono', color: 'var(--text-secondary)' }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </motion.section>

      {/* RECENT ACTIVITY — newspaper-style data table */}
      <motion.section variants={fade}>
        <div className="section-head">
          <h2 className="text-display text-2xl" style={{ color: 'var(--text-primary)' }}>
            Recent <span className="italic" style={{ color: 'var(--accent-2)' }}>Activity</span>
          </h2>
          <Link to="/search" className="label-tag ml-auto" style={{ color: 'var(--accent)' }}>
            View all →
          </Link>
        </div>
        <div style={{ border: '1px solid var(--rule)', borderRadius: '4px', overflow: 'hidden' }}>
          {/* Table header */}
          <div
            className="grid grid-cols-12 gap-3 px-4 py-2.5 label-tag"
            style={{
              backgroundColor: 'var(--bg-base-2)',
              borderBottom: '1px solid var(--rule)',
            }}
          >
            <span className="col-span-2">State</span>
            <span className="col-span-3">Module</span>
            <span className="col-span-3">Record ID</span>
            <span className="col-span-2">Actor</span>
            <span className="col-span-2 text-right">Time</span>
          </div>
          {(activity || []).slice(0, 10).map((it: any, i: number) => (
            <Link
              key={it.recordId + (it.timestamps?.eventTime || i)}
              to={`/records/${it.recordId}`}
              className="grid grid-cols-12 gap-3 px-4 py-3 items-center transition-colors"
              style={{
                borderTop: i > 0 ? '1px solid var(--rule)' : 'none',
                backgroundColor: 'var(--bg-card)',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-card)')}
            >
              <span className={`col-span-2 text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 w-fit ${getStateColor(it.state)}`} style={{ borderRadius: '2px' }}>
                {it.state}
              </span>
              <span className="col-span-3 text-[12px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                {getModuleLabel(it.moduleType)}
              </span>
              <span className="col-span-3 text-[11px] font-mono truncate" style={{ color: 'var(--text-tertiary)' }}>
                {it.recordId}
              </span>
              <span className="col-span-2 text-[12px] truncate" style={{ color: 'var(--text-secondary)' }}>
                {it.actor?.name}
              </span>
              <span className="col-span-2 text-[10px] font-mono text-right" style={{ color: 'var(--text-muted)' }}>
                {it.timestamps ? formatDateTime(it.timestamps.eventTime) : 'N/A'}
              </span>
            </Link>
          ))}
        </div>
      </motion.section>
    </motion.div>
  );
}

function FunnelRow({ stage, count, percentage, accent }: { stage: string; count: number; percentage: number; accent: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <span className="text-[11px] font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
          {stage}
        </span>
        <span className="num-feature text-[11px] shrink-0 ml-2" style={{ color: 'var(--text-tertiary)' }}>
          {count} <span style={{ color: 'var(--text-muted)' }}>· {percentage}%</span>
        </span>
      </div>
      <div className="h-[3px] w-full" style={{ backgroundColor: 'var(--rule)' }}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.max(percentage, 2)}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="h-full"
          style={{ backgroundColor: accent }}
        />
      </div>
    </div>
  );
}
