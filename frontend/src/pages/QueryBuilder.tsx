import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { O2C_MODULES, R2C_MODULES, MODULE_STATES, getModuleLabel, getStateColor, formatDateTime } from '../lib/constants';
import { Filter, Download, X, ChevronLeft, ChevronRight } from 'lucide-react';
import type { ModuleType, ERPRecord } from '../types';

export default function QueryBuilder() {
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [submitted, setSubmitted] = useState(false);

  const selectedModule = filters.moduleType as ModuleType | undefined;
  const states = selectedModule ? MODULE_STATES[selectedModule] || [] : [];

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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Query Builder</h1>
        <p className="text-sm text-slate-400 mt-1">Build complex audit queries with visual filters</p>
      </div>

      {/* Filter Builder */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <Filter className="w-4 h-4" />
          <span>Filters</span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className="text-[10px] text-slate-500 uppercase">Module</label>
            <select
              value={filters.moduleType || ''}
              onChange={(e) => { updateFilter('moduleType', e.target.value); updateFilter('state', ''); }}
              className="w-full mt-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="">All Modules</option>
              <optgroup label="Order to Cash">
                {O2C_MODULES.map(m => <option key={m.type} value={m.type}>{m.label}</option>)}
              </optgroup>
              <optgroup label="Return to Cash">
                {R2C_MODULES.map(m => <option key={m.type} value={m.type}>{m.label}</option>)}
              </optgroup>
            </select>
          </div>

          <div>
            <label className="text-[10px] text-slate-500 uppercase">State</label>
            <select
              value={filters.state || ''}
              onChange={(e) => updateFilter('state', e.target.value)}
              className="w-full mt-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="">All States</option>
              {states.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div>
            <label className="text-[10px] text-slate-500 uppercase">Process</label>
            <select
              value={filters.process || ''}
              onChange={(e) => updateFilter('process', e.target.value)}
              className="w-full mt-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="">All</option>
              <option value="O2C">O2C</option>
              <option value="R2C">R2C</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] text-slate-500 uppercase">Organization</label>
            <select
              value={filters.org || ''}
              onChange={(e) => updateFilter('org', e.target.value)}
              className="w-full mt-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="">All Orgs</option>
              <option value="ORG_A">ORG_A</option>
              <option value="ORG_B">ORG_B</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] text-slate-500 uppercase">From Date</label>
            <input
              type="date"
              value={filters.from || ''}
              onChange={(e) => updateFilter('from', e.target.value)}
              className="w-full mt-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-[10px] text-slate-500 uppercase">To Date</label>
            <input
              type="date"
              value={filters.to || ''}
              onChange={(e) => updateFilter('to', e.target.value)}
              className="w-full mt-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-[10px] text-slate-500 uppercase">Customer</label>
            <input
              type="text"
              placeholder="Customer name..."
              value={filters.customer || ''}
              onChange={(e) => updateFilter('customer', e.target.value)}
              className="w-full mt-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-[10px] text-slate-500 uppercase">Actor ID</label>
            <input
              type="text"
              placeholder="USR-XXX"
              value={filters.actorId || ''}
              onChange={(e) => updateFilter('actorId', e.target.value)}
              className="w-full mt-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Active filter chips */}
        {Object.keys(filters).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {Object.entries(filters).map(([key, value]) => (
              <span key={key} className="flex items-center gap-1 px-2 py-1 bg-blue-500/15 text-blue-400 border border-blue-500/30 rounded-lg text-xs">
                {key}: {value}
                <button onClick={() => removeFilter(key)}>
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            <button onClick={() => setFilters({})} className="text-xs text-red-400 hover:text-red-300 px-2">
              Clear all
            </button>
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={handleSubmit}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-500 transition-colors"
          >
            Run Query
          </button>
          {data?.items?.length > 0 && (
            <button
              onClick={exportCSV}
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-sm hover:bg-slate-700 transition-colors"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      {submitted && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          {isLoading ? (
            <div className="p-12 text-center text-slate-500">Querying...</div>
          ) : (
            <>
              <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-400">{data?.total || 0} results</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-800 text-xs text-slate-500 uppercase tracking-wider">
                      <th className="text-left px-4 py-3">ID</th>
                      <th className="text-left px-4 py-3">Module</th>
                      <th className="text-left px-4 py-3">State</th>
                      <th className="text-left px-4 py-3">Actor</th>
                      <th className="text-left px-4 py-3">Org</th>
                      <th className="text-left px-4 py-3">Process</th>
                      <th className="text-left px-4 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {(data?.items || []).map((r: ERPRecord) => (
                      <tr key={r.recordId + r.version}>
                        <td className="px-4 py-2.5">
                          <Link to={`/records/${r.recordId}`} className="text-xs font-mono text-blue-400 hover:text-blue-300">
                            {r.recordId.slice(0, 10)}...
                          </Link>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-300">{getModuleLabel(r.moduleType)}</td>
                        <td className="px-4 py-2.5">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full border ${getStateColor(r.state)}`}>{r.state}</span>
                        </td>
                        <td className="px-4 py-2.5">
                          <Link to={`/actors/${r.actor.userId}`} className="text-xs text-blue-400 hover:text-blue-300">{r.actor.name}</Link>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-500">{r.organizationId}</td>
                        <td className="px-4 py-2.5 text-xs text-slate-500">{r.businessProcess}</td>
                        <td className="px-4 py-2.5 text-xs text-slate-500 whitespace-nowrap">{formatDateTime(r.timestamps.eventTime)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {data && data.totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-slate-800">
                  <span className="text-xs text-slate-500">Page {data.page} of {data.totalPages}</span>
                  <div className="flex gap-2">
                    <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                      className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white disabled:opacity-30">
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button onClick={() => setPage(p => Math.min(data.totalPages, p + 1))} disabled={page >= data.totalPages}
                      className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white disabled:opacity-30">
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
