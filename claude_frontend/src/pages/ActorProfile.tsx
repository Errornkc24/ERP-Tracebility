import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { getModuleLabel, getStateColor, formatDateTime } from '../lib/constants';
import {
  ArrowLeft, Building2, Shield, Calendar, ExternalLink,
  ChevronLeft, ChevronRight, ArrowRight,
} from 'lucide-react';
import type { ActorProfile as ActorProfileType } from '../types';

const fade = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.25 } },
};

export default function ActorProfile() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  const { data: profile, isLoading } = useQuery({
    queryKey: ['actor', userId],
    queryFn: () => api.actors.get(userId!) as Promise<ActorProfileType>,
    enabled: !!userId,
  });

  if (isLoading || !profile) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <div className="w-10 h-10 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
        <p className="label-tag">Loading entity profile</p>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(profile.recentActions.length / itemsPerPage));
  const paginatedActions = profile.recentActions.slice((page - 1) * itemsPerPage, page * itemsPerPage);
  const initials = profile.actor.name.split(' ').map((n) => n[0]).join('').slice(0, 2);

  const o2cCount = profile.moduleBreakdown.filter((m: any) => m.businessProcess === 'O2C').reduce((s: number, m: any) => s + m.count, 0);
  const r2cCount = profile.moduleBreakdown.filter((m: any) => m.businessProcess === 'R2C').reduce((s: number, m: any) => s + m.count, 0);

  return (
    <motion.div initial="hidden" animate="show" className="pb-12 max-w-[1600px] mx-auto">
      {/* MASTHEAD */}
      <motion.header variants={fade} className="mb-8 pt-2">
        <div className="flex items-center justify-between gap-4 mb-3">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 label-tag transition-colors"
            style={{ color: 'var(--text-muted)' }}
            onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-primary)')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
          >
            <ArrowLeft className="w-3 h-3" /> Back
          </button>
          <div className="label-tag" style={{ color: 'var(--accent)' }}>Actor Profile</div>
        </div>

        <div
          className="border-y"
          style={{ borderColor: 'var(--text-primary)', borderTopWidth: '3px', borderBottomWidth: '1px' }}
        >
          <div className="py-5 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="flex items-end gap-5">
              <div
                className="w-20 h-20 flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--text-primary)',
                  color: 'var(--bg-base)',
                  borderRadius: '4px',
                }}
              >
                <span className="font-display text-[36px] font-bold leading-none italic">{initials}</span>
              </div>
              <div>
                <h1 className="text-display text-[44px] md:text-[56px] leading-[0.95]" style={{ color: 'var(--text-primary)' }}>
                  {profile.actor.name}
                </h1>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 label-tag" style={{ color: 'var(--accent)' }}>
                    <Shield className="w-3 h-3" />
                    {profile.actor.role.replace(/_/g, ' ')}
                  </span>
                  <span style={{ color: 'var(--text-faint)' }}>·</span>
                  <span className="inline-flex items-center gap-1.5 label-tag">
                    <Building2 className="w-3 h-3" />
                    {profile.actor.orgId}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex flex-col items-start md:items-end gap-1 shrink-0">
              <div className="num-feature text-[12px]" style={{ color: 'var(--text-tertiary)' }}>
                On-chain identity
              </div>
              <div className="num-feature text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                {profile.actor.userId}
              </div>
            </div>
          </div>
        </div>
      </motion.header>

      {/* KPI RIBBON */}
      <motion.section
        variants={fade}
        className="mb-10 grid grid-cols-2 md:grid-cols-4 gap-px"
        style={{
          backgroundColor: 'var(--rule)',
          border: '1px solid var(--rule)',
          borderRadius: '4px',
          overflow: 'hidden',
        }}
      >
        <KpiCell label="Total Actions" value={profile.totalActions} accent="var(--accent)" />
        <KpiCell label="O2C Volume" value={o2cCount} accent="var(--accent-2)" />
        <KpiCell label="R2C Volume" value={r2cCount} accent="var(--accent-3)" />
        <KpiCell label="Modules Touched" value={profile.moduleBreakdown.length} accent="var(--pos)" />
      </motion.section>

      {/* MODULE BREAKDOWN */}
      <motion.section variants={fade} className="mb-10">
        <div className="section-head">
          <h2 className="text-display text-2xl" style={{ color: 'var(--text-primary)' }}>
            Module <span className="italic" style={{ color: 'var(--accent)' }}>engagement</span>
          </h2>
          <span className="label-tag ml-auto">{profile.moduleBreakdown.length} modules</span>
        </div>
        <div
          className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-px"
          style={{
            backgroundColor: 'var(--rule)',
            border: '1px solid var(--rule)',
            borderRadius: '4px',
            overflow: 'hidden',
          }}
        >
          {profile.moduleBreakdown.map((mod: any) => {
            const isO2C = mod.businessProcess === 'O2C';
            const accent = isO2C ? 'var(--accent)' : 'var(--accent-2)';
            return (
              <Link
                key={mod.moduleType}
                to={`/modules/${mod.businessProcess.toLowerCase()}/${mod.moduleType}`}
                className="group p-4 flex flex-col gap-3 transition-colors"
                style={{ backgroundColor: 'var(--bg-card)', minHeight: 140 }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-card-2)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-card)')}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="num-feature text-[10px] px-1.5 py-0.5"
                    style={{
                      color: accent,
                      backgroundColor: 'var(--bg-base-2)',
                      border: '1px solid var(--rule)',
                      borderRadius: '3px',
                    }}
                  >
                    {mod.businessProcess}
                  </span>
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1"
                    style={{ color: accent }}
                  />
                </div>
                <p className="text-[12px] font-medium leading-tight" style={{ color: 'var(--text-secondary)' }}>
                  {getModuleLabel(mod.moduleType)}
                </p>
                <div className="mt-auto">
                  <div className="num-feature text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                    {mod.count}
                  </div>
                  <div className="label-tag mt-0.5">transactions</div>
                </div>
              </Link>
            );
          })}
        </div>
      </motion.section>

      {/* ACTIVITY LEDGER */}
      <motion.section variants={fade}>
        <div className="section-head">
          <h2 className="text-display text-2xl" style={{ color: 'var(--text-primary)' }}>
            Activity <span className="italic" style={{ color: 'var(--accent-2)' }}>ledger</span>
          </h2>
          <div className="ml-auto flex items-center gap-2">
            <span className="label-tag">
              Page {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="w-7 h-7 flex items-center justify-center transition-colors"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--rule)',
                color: 'var(--text-tertiary)',
                borderRadius: '3px',
                opacity: page === 1 ? 0.4 : 1,
              }}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="w-7 h-7 flex items-center justify-center transition-colors"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--rule)',
                color: 'var(--text-tertiary)',
                borderRadius: '3px',
                opacity: page === totalPages ? 0.4 : 1,
              }}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div style={{ border: '1px solid var(--rule)', borderRadius: '4px', overflow: 'hidden' }}>
          <div
            className="grid grid-cols-12 gap-3 px-4 py-2.5 label-tag"
            style={{ backgroundColor: 'var(--bg-base-2)', borderBottom: '1px solid var(--rule)' }}
          >
            <span className="col-span-3">Module</span>
            <span className="col-span-3">Record ID</span>
            <span className="col-span-3">State</span>
            <span className="col-span-2">Timestamp</span>
            <span className="col-span-1 text-right">Rev</span>
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={page}
              initial={{ opacity: 0, x: 6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -6 }}
              transition={{ duration: 0.18 }}
            >
              {paginatedActions.map((record: any, i: number) => (
                <Link
                  key={record.recordId + record.version}
                  to={`/records/${record.recordId}`}
                  className="grid grid-cols-12 gap-3 px-4 py-3 items-center transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderTop: i > 0 ? '1px solid var(--rule)' : 'none',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-card)')}
                >
                  <div className="col-span-3 flex items-center gap-2 min-w-0">
                    <ExternalLink className="w-3 h-3 shrink-0" style={{ color: 'var(--text-muted)' }} />
                    <span className="text-[12px] font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                      {getModuleLabel(record.moduleType)}
                    </span>
                  </div>
                  <span className="col-span-3 text-[11px] font-mono truncate" style={{ color: 'var(--text-tertiary)' }}>
                    {record.recordId}
                  </span>
                  <div className="col-span-3 flex items-center gap-2">
                    <span
                      className={`text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 ${getStateColor(record.state)}`}
                      style={{ borderRadius: '2px' }}
                    >
                      {record.state}
                    </span>
                    {record.previousState && (
                      <span className="text-[9px] font-mono" style={{ color: 'var(--text-muted)' }}>
                        ← {record.previousState}
                      </span>
                    )}
                  </div>
                  <div className="col-span-2 flex items-center gap-1.5 text-[10px] font-mono" style={{ color: 'var(--text-tertiary)' }}>
                    <Calendar className="w-3 h-3" style={{ color: 'var(--text-muted)' }} />
                    {formatDateTime(record.timestamps.eventTime).split(',')[0]}
                  </div>
                  <span className="col-span-1 text-[10px] font-mono text-right" style={{ color: 'var(--accent)' }}>
                    v{record.version}
                  </span>
                </Link>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.section>
    </motion.div>
  );
}

function KpiCell({ label, value, accent }: { label: string; value: number; accent: string }) {
  return (
    <div className="px-4 py-4 relative" style={{ backgroundColor: 'var(--bg-card)' }}>
      <div className="label-tag mb-2">{label}</div>
      <div className="num-feature text-[28px] font-bold leading-none" style={{ color: 'var(--text-primary)' }}>
        {value.toLocaleString('en-IN')}
      </div>
      <div className="mt-2 h-[2px]" style={{ backgroundColor: accent, width: '24px' }} />
    </div>
  );
}
