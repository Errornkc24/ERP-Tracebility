import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { getModuleLabel, getStateColor, formatDateTime, formatCurrency, MODULE_STATES } from '../lib/constants';
import { ChevronLeft, ChevronRight, Filter, ArrowLeft } from 'lucide-react';
import type { ModuleType, ERPRecord } from '../types';

export default function ModuleRecords() {
  const { process, moduleType } = useParams<{ process: string; moduleType: string }>();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [stateFilter, setStateFilter] = useState('');
  const [orgFilter, setOrgFilter] = useState('');
  const [searchFilter, setSearchFilter] = useState('');

  const states = MODULE_STATES[moduleType as ModuleType] || [];

  const { data, isLoading } = useQuery({
    queryKey: ['module-records', moduleType, page, stateFilter, orgFilter, searchFilter],
    queryFn: () => api.modules.list(moduleType!, {
      page: String(page),
      limit: '30',
      ...(stateFilter && { state: stateFilter }),
      ...(orgFilter && { org: orgFilter }),
      ...(searchFilter && { search: searchFilter }),
    }) as any,
  });

  const getBusinessRef = (record: ERPRecord): string => {
    const p = record.payload as any;
    return p.salesOrderNumber || p.invoiceNumber || p.shipmentId || p.paymentId ||
      p.rmaNumber || p.creditMemoId || p.refundId || p.creditCheckId ||
      p.pickListId || p.reservationId || p.glEntryId || p.inspectionId ||
      p.authorizationId || p.returnShipmentId || p.restockId || p.glReversalId ||
      record.recordId.slice(0, 10);
  };

  const getParty = (record: ERPRecord): string => {
    const p = record.payload as any;
    return p.customerName || p.vendorName || p.carrier || p.warehouseId || '-';
  };

  const getAmount = (record: ERPRecord): string => {
    const p = record.payload as any;
    const amt = p.totalAmount ?? p.amountDue ?? p.totalCredit ?? p.refundAmount;
    return amt != null ? formatCurrency(amt) : '-';
  };

  const getExtra = (record: ERPRecord): string => {
    const p = record.payload as any;
    if (p.reasonCode) return p.reasonCode;
    if (p.severity) return `Sev: ${p.severity}`;
    if (p.riskScore != null) return `Risk: ${p.riskScore}`;
    if (p.paymentMode) return p.paymentMode;
    if (p.refundMode) return p.refundMode;
    if (p.disposition) return p.disposition;
    if (p.destination) return `→ ${p.destination}`;
    if (p.warehouseZone) return p.warehouseZone;
    if (p.accountCode) return p.accountCode;
    return '';
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(`/modules/${process}`)}
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-white">{getModuleLabel(moduleType as ModuleType)}</h1>
          <p className="text-xs text-slate-500">
            {process?.toUpperCase()} — {data?.total || 0} records
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 bg-slate-900 border border-slate-800 rounded-xl p-4">
        <Filter className="w-4 h-4 text-slate-500" />
        <input
          type="text"
          placeholder="Search ID, actor, status..."
          value={searchFilter}
          onChange={(e) => { setSearchFilter(e.target.value); setPage(1); }}
          className="px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 w-56"
        />
        <select
          value={stateFilter}
          onChange={(e) => { setStateFilter(e.target.value); setPage(1); }}
          className="px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-blue-500"
        >
          <option value="">All States</option>
          {states.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          value={orgFilter}
          onChange={(e) => { setOrgFilter(e.target.value); setPage(1); }}
          className="px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-blue-500"
        >
          <option value="">All Orgs</option>
          <option value="ORG_A">ORG_A (Finance/AR)</option>
          <option value="ORG_B">ORG_B (Warehouse)</option>
        </select>
        {(stateFilter || orgFilter || searchFilter) && (
          <button
            onClick={() => { setStateFilter(''); setOrgFilter(''); setSearchFilter(''); setPage(1); }}
            className="text-xs text-red-400 hover:text-red-300"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500">Loading...</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-500 uppercase tracking-wider">
                    <th className="text-left px-4 py-3">Reference</th>
                    <th className="text-left px-4 py-3">Party</th>
                    <th className="text-left px-4 py-3">Amount</th>
                    <th className="text-left px-4 py-3">Detail</th>
                    <th className="text-left px-4 py-3">State</th>
                    <th className="text-left px-4 py-3">Ver</th>
                    <th className="text-left px-4 py-3">Actor</th>
                    <th className="text-left px-4 py-3">Org</th>
                    <th className="text-left px-4 py-3">Date</th>
                    <th className="text-left px-4 py-3">Hash</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {(data?.items || []).map((record: ERPRecord) => (
                    <tr
                      key={record.recordId}
                      onClick={() => navigate(`/records/${record.recordId}`)}
                      className="hover:bg-slate-800/30 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 text-xs font-semibold text-white whitespace-nowrap">
                        {getBusinessRef(record)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-300 max-w-[200px] truncate">
                        {getParty(record)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-300 font-mono whitespace-nowrap">
                        {getAmount(record)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-400 max-w-[160px] truncate">
                        {getExtra(record)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border ${getStateColor(record.state)}`}>
                          {record.state}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">v{record.version}</td>
                      <td className="px-4 py-3">
                        <Link
                          to={`/actors/${record.actor.userId}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-xs text-blue-400 hover:text-blue-300"
                        >
                          {record.actor.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{record.organizationId}</td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTime(record.timestamps.eventTime)}
                      </td>
                      <td className="px-4 py-3 font-mono text-[10px] text-slate-600" title={record.recordId}>
                        {record.recordId.slice(0, 8)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {data && data.totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-slate-800">
                <span className="text-xs text-slate-500">
                  Page {data.page} of {data.totalPages} ({data.total} records)
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white disabled:opacity-30"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setPage(p => Math.min(data.totalPages, p + 1))}
                    disabled={page >= data.totalPages}
                    className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white disabled:opacity-30"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
