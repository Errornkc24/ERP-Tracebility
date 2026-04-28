import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { AnimatePresence, motion } from 'framer-motion';
import { O2C_MODULES, R2C_MODULES, MODULE_STATES, getModuleLabel, getStateColor, formatDateTime } from '../lib/constants';
import {
  Download, X, ChevronLeft, ChevronRight, Search, Database,
  Calendar, Tag, User, Shield,
} from 'lucide-react';
import type { ModuleType, ERPRecord } from '../types';

const fade = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.25 } },
};

export default function QueryBuilder() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [submitted, setSubmitted] = useState(false);

  const selectedModule = filters.moduleType as ModuleType | undefined;
  const states = selectedModule ? MODULE_STATES[selectedModule] || [] : [];
  const derivedProcess = selectedModule
    ? (O2C_MODULES.some((m) => m.type === selectedModule) ? 'O2C'
      : R2C_MODULES.some((m) => m.type === selectedModule) ? 'R2C' : '')
    : '';
  const processLocked = !!derivedProcess;
  const effectiveProcess = derivedProcess || filters.process || '';

  const queryParams = { ...filters, page: String(page), limit: '30' };
  const { data, isLoading } = useQuery({
    queryKey: ['query', queryParams],
    queryFn: () => api.query(queryParams) as any,
    enabled: submitted,
  });

  const updateFilter = (key: string, value: string) => {
    setFilters((prev) => {
      if (!value) { const { [key]: _omit, ...rest } = prev; return rest; }
      return { ...prev, [key]: value };
    });
  };

  const removeFilter = (key: string) => {
    setFilters((prev) => { const { [key]: _omit, ...rest } = prev; return rest; });
  };

  const handleSubmit = () => { setPage(1); setSubmitted(true); };

  const exportCSV = () => {
    if (!data?.items?.length) return;
    const headers = ['Record ID', 'Module', 'State', 'Actor', 'Org', 'Date', 'Business Process'];
    const rows = data.items.map((r: ERPRecord) => [
      r.recordId, r.moduleType, r.state, r.actor.name, r.organizationId,
      r.timestamps.eventTime, r.businessProcess,
    ]);
    const csv = [headers.join(','), ...rows.map((r: string[]) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'audit_query_results.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const selectStyle: React.CSSProperties = {
    backgroundColor: 'var(--bg-input)',
    border: '1px solid var(--rule)',
    color: 'var(--text-primary)',
    borderRadius: '4px',
  };

  return (
    <div className="pb-12 max-w-[1600px] mx-auto">
      {/* MASTHEAD */}
      <motion.header initial="hidden" animate="show" variants={fade} className="mb-8 pt-2">
        <div className="flex items-baseline justify-between gap-4 mb-3">
          <div className="label-tag" style={{ color: 'var(--accent)' }}>Query / Builder</div>
          <div className="label-tag hidden md:block">{Object.keys(filters).length} parameters</div>
        </div>
        <div
          className="border-y"
          style={{ borderColor: 'var(--text-primary)', borderTopWidth: '3px', borderBottomWidth: '1px' }}
        >
          <div className="py-4">
            <h1 className="text-display text-[44px] md:text-[56px] leading-[0.95]" style={{ color: 'var(--text-primary)' }}>
              Build a <span className="italic" style={{ color: 'var(--accent)' }}>query</span>
            </h1>
            <p className="text-[13px] mt-1" style={{ color: 'var(--text-tertiary)' }}>
              Compose filters across modules, states, organizations, and time windows.
            </p>
          </div>
        </div>
      </motion.header>

      {/* PARAMETERS */}
      <motion.section initial="hidden" animate="show" variants={fade} className="mb-8">
        <div className="section-head">
          <h2 className="text-display text-2xl" style={{ color: 'var(--text-primary)' }}>
            Parameters
          </h2>
          <span className="label-tag ml-auto">8 fields</span>
        </div>

        <div
          className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5"
          style={{ border: '1px solid var(--rule)', borderRadius: '4px', backgroundColor: 'var(--bg-card)' }}
        >
          <Field icon={<Database className="w-3 h-3" />} label="Target Module">
            <select
              value={filters.moduleType || ''}
              onChange={(e) => {
                const m = e.target.value;
                updateFilter('moduleType', m);
                updateFilter('state', '');
                const auto = O2C_MODULES.some((x) => x.type === m) ? 'O2C'
                  : R2C_MODULES.some((x) => x.type === m) ? 'R2C' : '';
                updateFilter('process', auto);
              }}
              className="w-full px-3 py-2 text-[12px] focus:outline-none cursor-pointer appearance-none"
              style={selectStyle}
            >
              <option value="">All Modules</option>
              <optgroup label="Order to Cash">
                {O2C_MODULES.map((m) => <option key={m.type} value={m.type}>{m.label}</option>)}
              </optgroup>
              <optgroup label="Return to Cash">
                {R2C_MODULES.map((m) => <option key={m.type} value={m.type}>{m.label}</option>)}
              </optgroup>
            </select>
          </Field>

          <Field icon={<Shield className="w-3 h-3" />} label="Lifecycle State">
            <select
              value={filters.state || ''}
              onChange={(e) => updateFilter('state', e.target.value)}
              className="w-full px-3 py-2 text-[12px] focus:outline-none cursor-pointer appearance-none"
              style={selectStyle}
            >
              <option value="">All States</option>
              {states.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>

          <Field
            icon={<Tag className="w-3 h-3" />}
            label="Process Type"
            hint={processLocked ? '(auto)' : undefined}
          >
            <select
              value={effectiveProcess}
              onChange={(e) => updateFilter('process', e.target.value)}
              disabled={processLocked}
              title={processLocked ? `Locked to ${derivedProcess}` : ''}
              className="w-full px-3 py-2 text-[12px] focus:outline-none appearance-none"
              style={{ ...selectStyle, opacity: processLocked ? 0.5 : 1, cursor: processLocked ? 'not-allowed' : 'pointer' }}
            >
              <option value="">All Processes</option>
              <option value="O2C">Order-to-Cash (O2C)</option>
              <option value="R2C">Return-to-Cash (R2C)</option>
            </select>
          </Field>

          <Field icon={<Shield className="w-3 h-3" />} label="Organization">
            <select
              value={filters.org || ''}
              onChange={(e) => updateFilter('org', e.target.value)}
              className="w-full px-3 py-2 text-[12px] focus:outline-none cursor-pointer appearance-none"
              style={selectStyle}
            >
              <option value="">All Entities</option>
              <option value="ORG_A">Finance/Audit (ORG_A)</option>
              <option value="ORG_B">Operations (ORG_B)</option>
            </select>
          </Field>

          <Field icon={<Calendar className="w-3 h-3" />} label="From">
            <input
              type="date"
              value={filters.from || ''}
              onChange={(e) => updateFilter('from', e.target.value)}
              className="w-full px-3 py-2 text-[12px] focus:outline-none"
              style={selectStyle}
            />
          </Field>

          <Field icon={<Calendar className="w-3 h-3" />} label="To">
            <input
              type="date"
              value={filters.to || ''}
              onChange={(e) => updateFilter('to', e.target.value)}
              className="w-full px-3 py-2 text-[12px] focus:outline-none"
              style={selectStyle}
            />
          </Field>

          <Field icon={<Search className="w-3 h-3" />} label="Customer">
            <input
              type="text"
              placeholder="Customer name..."
              value={filters.customer || ''}
              onChange={(e) => updateFilter('customer', e.target.value)}
              className="w-full px-3 py-2 text-[12px] focus:outline-none"
              style={selectStyle}
            />
          </Field>

          <Field icon={<User className="w-3 h-3" />} label="Actor ID">
            <input
              type="text"
              placeholder="USR-XXXX-XXXX"
              value={filters.actorId || ''}
              onChange={(e) => updateFilter('actorId', e.target.value)}
              className="w-full px-3 py-2 text-[12px] focus:outline-none"
              style={selectStyle}
            />
          </Field>
        </div>

        {/* Filter chips + actions */}
        <div className="mt-4 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between flex-wrap">
          <AnimatePresence>
            {Object.keys(filters).length > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-wrap gap-2"
              >
                {Object.entries(filters).map(([key, value]) => (
                  <span
                    key={key}
                    className="inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-mono"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent)',
                      border: '1px solid var(--rule)',
                      borderRadius: '3px',
                    }}
                  >
                    <span className="opacity-60 uppercase">{key}:</span> {value}
                    <button
                      onClick={() => removeFilter(key)}
                      className="hover:opacity-70 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <button
                  onClick={() => setFilters({})}
                  className="px-2 py-1 label-tag transition-colors"
                  style={{ color: 'var(--neg)' }}
                >
                  Clear all
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex flex-wrap gap-2 ml-auto">
            {data?.items?.length > 0 && (
              <button
                onClick={exportCSV}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-[12px] font-medium transition-colors"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-default)',
                  color: 'var(--text-primary)',
                  borderRadius: '3px',
                }}
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            )}
            <button
              onClick={handleSubmit}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-[12px] font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--text-primary)',
                color: 'var(--bg-base)',
                borderRadius: '3px',
              }}
            >
              Run Query →
            </button>
          </div>
        </div>
      </motion.section>

      {/* RESULTS */}
      <AnimatePresence mode="wait">
        {submitted && (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
          >
            <div className="section-head">
              <h2 className="text-display text-2xl" style={{ color: 'var(--text-primary)' }}>
                Results
              </h2>
              {!isLoading && (
                <span className="label-tag ml-auto">
                  {(data?.total || 0).toLocaleString('en-IN')} records identified
                </span>
              )}
            </div>

            <div style={{ border: '1px solid var(--rule)', borderRadius: '4px', overflow: 'hidden' }}>
              {isLoading ? (
                <div className="py-32 flex flex-col items-center justify-center gap-3">
                  <div
                    className="w-9 h-9 border-2 rounded-full animate-spin"
                    style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
                  />
                  <p className="label-tag">Running ledger computation</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-[13px]">
                      <thead>
                        <tr style={{ backgroundColor: 'var(--bg-base-2)', borderBottom: '1px solid var(--rule)' }}>
                          {['Record ID', 'Module', 'State', 'Actor', 'Org', 'Process', 'Timestamp'].map((h) => (
                            <th key={h} className="px-4 py-2.5 label-tag text-left whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(data?.items || []).map((r: ERPRecord, i: number) => (
                          <tr
                            key={r.recordId + r.version}
                            onClick={() => navigate(`/records/${r.recordId}`)}
                            className="cursor-pointer transition-colors"
                            style={{ borderTop: i > 0 ? '1px solid var(--rule)' : 'none' }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                          >
                            <td className="px-4 py-3 num-feature text-[11px]" style={{ color: 'var(--accent)' }}>
                              {r.recordId.slice(0, 12)}…
                            </td>
                            <td className="px-4 py-3 text-[12px] font-medium" style={{ color: 'var(--text-primary)' }}>
                              {getModuleLabel(r.moduleType)}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 ${getStateColor(r.state)}`}
                                style={{ borderRadius: '2px' }}
                              >
                                {r.state}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <Link
                                to={`/actors/${r.actor.userId}`}
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-2 text-[12px] transition-colors"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                <span
                                  className="w-5 h-5 flex items-center justify-center font-display italic font-bold text-[11px]"
                                  style={{
                                    backgroundColor: 'var(--text-primary)',
                                    color: 'var(--bg-base)',
                                    borderRadius: '3px',
                                  }}
                                >
                                  {r.actor.name[0]}
                                </span>
                                {r.actor.name}
                              </Link>
                            </td>
                            <td className="px-4 py-3 num-feature text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                              {r.organizationId}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className="text-[10px] font-mono font-bold px-1.5 py-0.5"
                                style={{
                                  color: r.businessProcess === 'O2C' ? 'var(--accent)' : 'var(--accent-2)',
                                  backgroundColor: r.businessProcess === 'O2C' ? 'var(--accent-soft)' : 'var(--accent-2-soft)',
                                  borderRadius: '2px',
                                }}
                              >
                                {r.businessProcess}
                              </span>
                            </td>
                            <td className="px-4 py-3 num-feature text-[11px] whitespace-nowrap" style={{ color: 'var(--text-tertiary)' }}>
                              {formatDateTime(r.timestamps.eventTime)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {data && data.totalPages > 1 && (
                    <div
                      className="flex items-center justify-between px-4 py-3"
                      style={{ borderTop: '1px solid var(--rule)', backgroundColor: 'var(--bg-base-2)' }}
                    >
                      <span className="label-tag">Page {data.page} / {data.totalPages}</span>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          disabled={page === 1}
                          className="w-7 h-7 flex items-center justify-center"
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
                          onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                          disabled={page >= data.totalPages}
                          className="w-7 h-7 flex items-center justify-center"
                          style={{
                            backgroundColor: 'var(--bg-card)',
                            border: '1px solid var(--rule)',
                            color: 'var(--text-tertiary)',
                            borderRadius: '3px',
                            opacity: page >= data.totalPages ? 0.4 : 1,
                          }}
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}

function Field({ icon, label, hint, children }: { icon: React.ReactNode; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="label-tag flex items-center gap-1.5">
        <span style={{ color: 'var(--text-muted)' }}>{icon}</span>
        <span>{label}</span>
        {hint && (
          <span className="ml-1 text-[9px] font-mono normal-case tracking-normal" style={{ color: 'var(--accent)' }}>
            {hint}
          </span>
        )}
      </label>
      {children}
    </div>
  );
}
