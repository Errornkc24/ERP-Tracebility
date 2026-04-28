import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { O2C_MODULES, R2C_MODULES, MODULE_STATES, getModuleLabel, getStateColor, formatDateTime } from '../lib/constants';
import { Filter, Download, X, ChevronLeft, ChevronRight, Search, Database, Calendar, Tag, User, Shield, ArrowRight, Table } from 'lucide-react';
import type { ModuleType, ERPRecord } from '../types';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const item = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0 }
};

export default function QueryBuilder() {
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [submitted, setSubmitted] = useState(false);

  const selectedModule = filters.moduleType as ModuleType | undefined;
  const states = selectedModule ? MODULE_STATES[selectedModule] || [] : [];
  const derivedProcess = selectedModule
    ? (O2C_MODULES.some(m => m.type === selectedModule) ? 'O2C'
      : R2C_MODULES.some(m => m.type === selectedModule) ? 'R2C' : '')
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
    setFilters(prev => {
      if (!value) { const { [key]: _, ...rest } = prev; return rest; }
      return { ...prev, [key]: value };
    });
  };

  const removeFilter = (key: string) => {
    setFilters(prev => { const { [key]: _, ...rest } = prev; return rest; });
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

  return (
    <motion.div 
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-10 pb-20"
    >
      {/* Header */}
      <div className="space-y-2">
        <motion.h1 variants={item} className="text-4xl font-extrabold text-white tracking-tight">
          Query <span className="bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">Builder</span>
        </motion.h1>
        <motion.p variants={item} className="text-slate-400 font-mono text-xs uppercase tracking-widest max-w-2xl">
          Construct complex cryptographic audit queries across the distributed ledger network
        </motion.p>
      </div>

      {/* Advanced Filter Console */}
      <motion.div variants={item} className="glass-card rounded-[2.5rem] p-8 border-white/5 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 blur-[100px] -mr-32 -mt-32 pointer-events-none" />
        
        <div className="flex items-center gap-3 mb-8">
          <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
            <Filter className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Query Parameters</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter flex items-center gap-2">
              <Database className="w-3 h-3" /> Target Module
            </label>
            <select
              value={filters.moduleType || ''}
              onChange={(e) => {
                const m = e.target.value;
                updateFilter('moduleType', m);
                updateFilter('state', '');
                const auto = O2C_MODULES.some(x => x.type === m) ? 'O2C'
                  : R2C_MODULES.some(x => x.type === m) ? 'R2C' : '';
                updateFilter('process', auto);
              }}
              className="w-full px-4 py-3 bg-slate-900 border border-white/5 rounded-2xl text-xs text-slate-200 focus:outline-none focus:border-blue-500/50 hover:bg-slate-800 transition-all appearance-none cursor-pointer"
            >
              <option value="" className="bg-slate-900">All Modules</option>
              <optgroup label="Order to Cash" className="bg-slate-900">
                {O2C_MODULES.map(m => <option key={m.type} value={m.type} className="bg-slate-900">{m.label}</option>)}
              </optgroup>
              <optgroup label="Return to Cash" className="bg-slate-900">
                {R2C_MODULES.map(m => <option key={m.type} value={m.type} className="bg-slate-900">{m.label}</option>)}
              </optgroup>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter flex items-center gap-2">
              <Shield className="w-3 h-3" /> Lifecycle State
            </label>
            <select
              value={filters.state || ''}
              onChange={(e) => updateFilter('state', e.target.value)}
              className="w-full px-4 py-3 bg-slate-900 border border-white/5 rounded-2xl text-xs text-slate-200 focus:outline-none focus:border-blue-500/50 hover:bg-slate-800 transition-all appearance-none cursor-pointer"
            >
              <option value="" className="bg-slate-900">All States</option>
              {states.map(s => <option key={s} value={s} className="bg-slate-900">{s}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter flex items-center gap-2">
              <Tag className="w-3 h-3" /> Process Type
              {processLocked && <span className="text-[9px] text-blue-400 font-mono normal-case tracking-normal">(auto)</span>}
            </label>
            <select
              value={effectiveProcess}
              onChange={(e) => updateFilter('process', e.target.value)}
              disabled={processLocked}
              title={processLocked ? `Locked to ${derivedProcess} because module is selected` : ''}
              className={`w-full px-4 py-3 bg-slate-900 border border-white/5 rounded-2xl text-xs text-slate-200 focus:outline-none focus:border-blue-500/50 transition-all appearance-none ${processLocked ? 'opacity-60 cursor-not-allowed' : 'hover:bg-slate-800 cursor-pointer'}`}
            >
              <option value="" className="bg-slate-900">All Processes</option>
              <option value="O2C" className="bg-slate-900">Order-to-Cash (O2C)</option>
              <option value="R2C" className="bg-slate-900">Return-to-Cash (R2C)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter flex items-center gap-2">
              <Shield className="w-3 h-3" /> Organization
            </label>
            <select
              value={filters.org || ''}
              onChange={(e) => updateFilter('org', e.target.value)}
              className="w-full px-4 py-3 bg-slate-900 border border-white/5 rounded-2xl text-xs text-slate-200 focus:outline-none focus:border-blue-500/50 hover:bg-slate-800 transition-all appearance-none cursor-pointer"
            >
              <option value="" className="bg-slate-900">All Entities</option>
              <option value="ORG_A" className="bg-slate-900">Finance/Audit (ORG_A)</option>
              <option value="ORG_B" className="bg-slate-900">Operations (ORG_B)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter flex items-center gap-2">
              <Calendar className="w-3 h-3" /> Initial Vector (From)
            </label>
            <input
              type="date"
              value={filters.from || ''}
              onChange={(e) => updateFilter('from', e.target.value)}
              className="w-full px-4 py-3 bg-white/5 border border-white/5 rounded-2xl text-xs text-slate-200 focus:outline-none focus:border-blue-500/50 hover:bg-white/10 transition-all"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter flex items-center gap-2">
              <Calendar className="w-3 h-3" /> Final Vector (To)
            </label>
            <input
              type="date"
              value={filters.to || ''}
              onChange={(e) => updateFilter('to', e.target.value)}
              className="w-full px-4 py-3 bg-white/5 border border-white/5 rounded-2xl text-xs text-slate-200 focus:outline-none focus:border-blue-500/50 hover:bg-white/10 transition-all"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter flex items-center gap-2">
              <Search className="w-3 h-3" /> External Entity (Customer)
            </label>
            <input
              type="text"
              placeholder="Query by customer name..."
              value={filters.customer || ''}
              onChange={(e) => updateFilter('customer', e.target.value)}
              className="w-full px-4 py-3 bg-white/5 border border-white/5 rounded-2xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-blue-500/50 hover:bg-white/10 transition-all"
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter flex items-center gap-2">
              <User className="w-3 h-3" /> Network Actor (ID)
            </label>
            <input
              type="text"
              placeholder="USR-XXXX-XXXX"
              value={filters.actorId || ''}
              onChange={(e) => updateFilter('actorId', e.target.value)}
              className="w-full px-4 py-3 bg-white/5 border border-white/5 rounded-2xl text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-blue-500/50 hover:bg-white/10 transition-all"
            />
          </div>
        </div>

        {/* Active Filter Chips */}
        <AnimatePresence>
          {Object.keys(filters).length > 0 && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex flex-wrap gap-2 pt-6 border-t border-white/5 mt-6"
            >
              {Object.entries(filters).map(([key, value]) => (
                <motion.span 
                  key={key} 
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-xl text-[10px] font-mono font-bold"
                >
                  <span className="opacity-50 uppercase">{key}:</span> {value}
                  <button onClick={() => removeFilter(key)} className="hover:text-white transition-colors">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.span>
              ))}
              <button 
                onClick={() => setFilters({})} 
                className="text-[10px] font-bold text-red-400 hover:text-red-300 px-3 py-1.5 transition-all uppercase tracking-widest"
              >
                Clear all parameters
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex flex-col sm:flex-row gap-4 mt-8">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleSubmit}
            className="flex-1 px-8 py-4 bg-blue-500 hover:bg-blue-600 text-white rounded-2xl text-sm font-bold transition-all shadow-xl shadow-blue-500/20"
          >
            EXECUTE LEDGER QUERY
          </motion.button>
          {data?.items?.length > 0 && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={exportCSV}
              className="flex items-center justify-center gap-3 px-8 py-4 bg-white/5 text-slate-300 rounded-2xl text-sm font-bold hover:bg-white/10 transition-all border border-white/5"
            >
              <Download className="w-5 h-5" />
              EXPORT TO AUDIT CSV
            </motion.button>
          )}
        </div>
      </motion.div>

      {/* Query Results */}
      <AnimatePresence mode="wait">
        {submitted && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="glass-card rounded-[2.5rem] overflow-hidden border-white/5 shadow-2xl"
          >
            {isLoading ? (
              <div className="py-32 flex flex-col items-center justify-center gap-4">
                <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
                <p className="text-slate-500 font-mono text-xs animate-pulse">Running complex ledger computation...</p>
              </div>
            ) : (
              <>
                <div className="px-8 py-6 border-b border-white/5 bg-white/2 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Table className="w-4 h-4 text-blue-400" />
                    <span className="text-xs font-mono font-bold text-slate-400">
                      Query Results: <span className="text-white ml-2">{data?.total || 0} IDENTIFIED RECORDS</span>
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto custom-scrollbar">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-white/5 bg-white/1 text-[10px] font-mono text-slate-500 uppercase tracking-widest">
                        <th className="text-left px-8 py-5 font-bold">Record ID</th>
                        <th className="text-left px-8 py-5 font-bold">Module Path</th>
                        <th className="text-left px-8 py-5 font-bold">Current State</th>
                        <th className="text-left px-8 py-5 font-bold">Validated By</th>
                        <th className="text-left px-8 py-5 font-bold">Entity</th>
                        <th className="text-left px-8 py-5 font-bold">Process</th>
                        <th className="text-left px-8 py-5 font-bold">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {(data?.items || []).map((r: ERPRecord) => (
                        <tr key={r.recordId + r.version} className="hover:bg-blue-500/[0.03] transition-colors group cursor-pointer" onClick={() => navigate(`/records/${r.recordId}`)}>
                          <td className="px-8 py-4">
                            <span className="text-xs font-mono text-blue-400 group-hover:text-blue-300 transition-colors">
                              {r.recordId.slice(0, 12)}...
                            </span>
                          </td>
                          <td className="px-8 py-4 text-xs font-bold text-slate-300">{getModuleLabel(r.moduleType)}</td>
                          <td className="px-8 py-4">
                            <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${getStateColor(r.state)} uppercase tracking-tighter`}>{r.state}</span>
                          </td>
                          <td className="px-8 py-4">
                            <Link to={`/actors/${r.actor.userId}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-2 group/actor">
                              <div className="w-6 h-6 rounded-lg bg-blue-500/10 flex items-center justify-center text-[10px] font-bold text-blue-400 border border-blue-500/20 group-hover/actor:bg-blue-500 group-hover/actor:text-white transition-all">
                                {r.actor.name[0]}
                              </div>
                              <span className="text-xs text-slate-400 group-hover/actor:text-blue-400 transition-colors">{r.actor.name}</span>
                            </Link>
                          </td>
                          <td className="px-8 py-4 text-[10px] font-mono text-slate-500 uppercase">{r.organizationId}</td>
                          <td className="px-8 py-4">
                            <span className={`text-[9px] font-bold px-2 py-0.5 rounded-lg ${r.businessProcess === 'O2C' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'} border`}>
                              {r.businessProcess}
                            </span>
                          </td>
                          <td className="px-8 py-4">
                            <div className="flex flex-col text-right md:text-left">
                              <span className="text-[10px] text-slate-400 font-mono">{formatDateTime(r.timestamps.eventTime).split(',')[0]}</span>
                              <span className="text-[10px] text-slate-600 font-mono">{formatDateTime(r.timestamps.eventTime).split(',')[1]}</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {data && data.totalPages > 1 && (
                  <div className="flex items-center justify-between px-8 py-6 border-t border-white/5 bg-white/2">
                    <span className="text-xs text-slate-500 font-mono uppercase tracking-tighter">
                      PAGE {data.page} OF {data.totalPages}
                    </span>
                    <div className="flex gap-2">
                      <motion.button 
                        whileHover={{ x: -2 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => setPage(p => Math.max(1, p - 1))} 
                        disabled={page === 1}
                        className="p-2 rounded-xl glass-card text-slate-400 hover:text-white disabled:opacity-20 transition-all border border-white/5"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </motion.button>
                      <motion.button 
                        whileHover={{ x: 2 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => setPage(p => Math.min(data.totalPages, p + 1))} 
                        disabled={page >= data.totalPages}
                        className="p-2 rounded-xl glass-card text-slate-400 hover:text-white disabled:opacity-20 transition-all border border-white/5"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </motion.button>
                    </div>
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
