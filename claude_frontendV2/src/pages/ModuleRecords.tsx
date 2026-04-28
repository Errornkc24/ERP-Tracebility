import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { getModuleLabel, getStateColor, formatDateTime, formatCurrency, MODULE_STATES } from '../lib/constants';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronLeft, ChevronRight, Filter, ArrowLeft, Search, 
  Tag, X, Shield
} from 'lucide-react';
import type { ModuleType, ERPRecord } from '../types';

export default function ModuleRecords() {
  const { process, moduleType } = useParams<{ process: string; moduleType: string }>();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [stateFilter, setStateFilter] = useState('');
  const [orgFilter, setOrgFilter] = useState('');
  const [searchFilter, setSearchFilter] = useState('');

  const states = MODULE_STATES[moduleType as ModuleType] || [];

  const { data, isLoading, isError } = useQuery({
    queryKey: ['module-records', moduleType, page, stateFilter, orgFilter, searchFilter],
    queryFn: () => api.modules.list(moduleType!, {
      page: String(page),
      limit: '30',
      ...(stateFilter && { state: stateFilter }),
      ...(orgFilter && { org: orgFilter }),
      ...(searchFilter && { search: searchFilter }),
    }) as any,
  });

  const money = (v: any) => v != null ? formatCurrency(v) : '-';

  // Per-module dynamic columns (3 slots between Reference and State).
  type Col = { label: string; get: (p: any) => string };
  const MODULE_COLUMNS: Record<string, [Col, Col, Col]> = {
    SALES_ORDER: [
      { label: 'Customer', get: p => p.customerName || '-' },
      { label: 'Amount',   get: p => money(p.totalAmount) },
      { label: 'Priority', get: p => p.priority || '-' },
    ],
    CREDIT_CHECK: [
      { label: 'Customer',  get: p => p.customerName || '-' },
      { label: 'Requested', get: p => money(p.requestedAmount) },
      { label: 'Risk',      get: p => p.riskScore != null ? String(p.riskScore) : '-' },
    ],
    INVENTORY_RESERVATION: [
      { label: 'Warehouse', get: p => p.warehouseId || '-' },
      { label: 'SO Ref',    get: p => p.salesOrderRef || '-' },
      { label: 'Items',     get: p => p.items ? String(p.items.length) : '-' },
    ],
    PICK_PACK: [
      { label: 'Zone',   get: p => p.warehouseZone || '-' },
      { label: 'Items',  get: p => p.totalItems != null ? `${p.pickedItems || 0}/${p.totalItems}` : '-' },
      { label: 'Boxes',  get: p => p.packedBoxes != null ? String(p.packedBoxes) : '-' },
    ],
    SHIPMENT: [
      { label: 'Carrier',     get: p => p.carrier || '-' },
      { label: 'Destination', get: p => p.destination || '-' },
      { label: 'Tracking',    get: p => p.trackingNumber || '-' },
    ],
    INVOICE: [
      { label: 'Customer', get: p => p.customerName || '-' },
      { label: 'Amount',   get: p => money(p.totalAmount) },
      { label: 'Due',      get: p => p.dueDate || '-' },
    ],
    PAYMENT_RECEIPT: [
      { label: 'Customer', get: p => p.customerName || '-' },
      { label: 'Mode',     get: p => p.paymentMode || '-' },
      { label: 'Amount',   get: p => money(p.amountReceived ?? p.amountDue) },
    ],
    GL_ENTRY: [
      { label: 'Account', get: p => p.accountCode || '-' },
      { label: 'Amount',  get: p => money(p.debitAmount ?? p.creditAmount) },
      { label: 'Period',  get: p => p.period || '-' },
    ],
    RETURN_REQUEST: [
      { label: 'Customer', get: p => p.customerName || '-' },
      { label: 'Reason',   get: p => p.reasonCode || '-' },
      { label: 'Action',   get: p => p.requestedAction || '-' },
    ],
    RETURN_AUTHORIZATION: [
      { label: 'RMA Ref',  get: p => p.rmaRef || '-' },
      { label: 'Label',    get: p => p.shippingLabel || '-' },
      { label: 'Valid',    get: p => p.validUntil || '-' },
    ],
    RETURN_SHIPMENT: [
      { label: 'Carrier',  get: p => p.carrier || '-' },
      { label: 'Tracking', get: p => p.trackingNumber || '-' },
      { label: 'Packages', get: p => p.packageCount != null ? String(p.packageCount) : '-' },
    ],
    QUALITY_INSPECTION: [
      { label: 'RMA Ref',  get: p => p.rmaRef || '-' },
      { label: 'Defects',  get: p => p.defectsFound != null ? `${p.defectsFound}/${p.inspectedItems}` : '-' },
      { label: 'Severity', get: p => p.severity || '-' },
    ],
    CREDIT_MEMO: [
      { label: 'Customer', get: p => p.customerName || '-' },
      { label: 'Amount',   get: p => money(p.totalCredit ?? p.amount) },
      { label: 'RMA Ref',  get: p => p.rmaRef || '-' },
    ],
    REFUND_CREDIT_NOTE: [
      { label: 'CM Ref',   get: p => p.creditMemoRef || '-' },
      { label: 'Mode',     get: p => p.refundMode || '-' },
      { label: 'Amount',   get: p => money(p.refundAmount) },
    ],
    INVENTORY_RESTOCK: [
      { label: 'Warehouse',   get: p => p.warehouseId || '-' },
      { label: 'Items',       get: p => p.itemCount != null ? String(p.itemCount) : '-' },
      { label: 'Disposition', get: p => p.disposition || '-' },
    ],
    GL_REVERSAL_ENTRY: [
      { label: 'Account', get: p => p.accountCode || '-' },
      { label: 'Amount',  get: p => money(p.debitAmount ?? p.creditAmount) },
      { label: 'CM Ref',  get: p => p.creditMemoRef || '-' },
    ],
  };

  const cols: [Col, Col, Col] = MODULE_COLUMNS[moduleType as string] || [
    { label: 'Field 1', get: () => '-' },
    { label: 'Field 2', get: () => '-' },
    { label: 'Field 3', get: () => '-' },
  ];

  const getBusinessRef = (record: ERPRecord): string => {
    const p = record.payload as any;
    return p.salesOrderNumber || p.invoiceNumber || p.shipmentId || p.paymentId ||
      p.rmaNumber || p.creditMemoId || p.refundId || p.creditCheckId ||
      p.pickListId || p.reservationId || p.glEntryId || p.inspectionId ||
      p.authorizationId || p.returnShipmentId || p.restockId || p.glReversalId ||
      record.recordId.slice(0, 10);
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-center gap-6 justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(`/modules/${process}`)}
            className="p-3 rounded-2xl glass-card hover:bg-white/10 text-slate-400 border border-white/5"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              {getModuleLabel(moduleType as ModuleType)}
            </h1>
            <div className="flex items-center gap-2">
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded-md ${process === 'o2c' ? 'bg-blue-500/10 text-blue-400' : 'bg-amber-500/10 text-amber-400'}`}>
                {process?.toUpperCase()}
              </span>
              <span className="text-[10px] text-slate-500 font-mono">
                • {data?.total || 0} Records
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="glass-card rounded-3xl p-4 flex flex-wrap items-center gap-4 border border-white/5">
        <div className="flex items-center gap-3 flex-1 min-w-[240px] bg-white/5 px-4 py-2 rounded-xl border border-white/5 focus-within:border-blue-500/50">
          <Search className="w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Real-time search..."
            value={searchFilter}
            onChange={(e) => { setSearchFilter(e.target.value); setPage(1); }}
            className="flex-1 bg-transparent border-none text-sm text-slate-200 placeholder-slate-600 focus:outline-none"
          />
        </div>
        
        <div className="flex items-center gap-3">
          <select
            value={stateFilter}
            onChange={(e) => { setStateFilter(e.target.value); setPage(1); }}
            className="pl-4 pr-10 py-2 bg-slate-900 border border-white/10 rounded-xl text-xs text-slate-300 focus:outline-none cursor-pointer appearance-none"
          >
            <option value="" className="bg-slate-900">All States</option>
            {states.map(s => <option key={s} value={s} className="bg-slate-900">{s}</option>)}
          </select>

          <select
            value={orgFilter}
            onChange={(e) => { setOrgFilter(e.target.value); setPage(1); }}
            className="pl-4 pr-10 py-2 bg-slate-900 border border-white/10 rounded-xl text-xs text-slate-300 focus:outline-none cursor-pointer appearance-none"
          >
            <option value="" className="bg-slate-900">All Orgs</option>
            <option value="ORG_A" className="bg-slate-900">ORG_A</option>
            <option value="ORG_B" className="bg-slate-900">ORG_B</option>
          </select>

          {(stateFilter || orgFilter || searchFilter) && (
            <button
              onClick={() => { setStateFilter(''); setOrgFilter(''); setSearchFilter(''); setPage(1); }}
              className="p-2 text-red-400 hover:bg-red-500/10 rounded-xl"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="glass-card rounded-[2rem] overflow-hidden border border-white/5 shadow-2xl">
        {isLoading ? (
          <div className="py-32 text-center text-slate-500 font-mono text-xs animate-pulse">Querying ledger...</div>
        ) : isError ? (
          <div className="py-32 text-center text-red-400 font-mono text-xs">Connection error</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/5 bg-white/2 text-[10px] font-mono text-slate-500 uppercase tracking-widest text-left">
                    <th className="px-6 py-5">Reference</th>
                    <th className="px-6 py-5">{cols[0].label}</th>
                    <th className="px-6 py-5">{cols[1].label}</th>
                    <th className="px-6 py-5">{cols[2].label}</th>
                    <th className="px-6 py-5">State</th>
                    <th className="px-6 py-5">Version</th>
                    <th className="px-6 py-5">Actor</th>
                    <th className="px-6 py-5">Date</th>
                    <th className="px-6 py-5">Hash</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {(data?.items || []).map((record: ERPRecord) => (
                    <tr
                      key={record.recordId}
                      onClick={() => navigate(`/records/${record.recordId}`)}
                      className="hover:bg-blue-500/[0.03] cursor-pointer transition-all group"
                    >
                      <td className="px-6 py-4 text-xs font-bold text-white group-hover:text-blue-300 whitespace-nowrap">
                        {getBusinessRef(record)}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-300 max-w-[200px] truncate">
                        {cols[0].get(record.payload)}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-300 font-mono max-w-[180px] truncate">
                        {cols[1].get(record.payload)}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-400 max-w-[160px] truncate">
                        {cols[2].get(record.payload)}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${getStateColor(record.state)} uppercase`}>
                          {record.state}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-slate-800/50 w-fit">
                          <Tag className="w-3 h-3 text-slate-500" />
                          <span className="text-[10px] font-mono text-slate-400">v{record.version}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-400 group-hover:text-blue-400">
                        {record.actor.name}
                      </td>
                      <td className="px-6 py-4 text-[10px] text-slate-500 font-mono whitespace-nowrap">
                        {formatDateTime(record.timestamps.eventTime)}
                      </td>
                      <td className="px-6 py-4 font-mono text-[10px] text-slate-600" title={record.recordId}>
                        {record.recordId.slice(0, 8)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {data && data.totalPages > 1 && (
              <div className="flex items-center justify-between px-8 py-6 border-t border-white/5">
                <span className="text-xs text-slate-500 font-mono uppercase">
                  Page {data.page} of {data.totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={(e) => { e.stopPropagation(); setPage(p => Math.max(1, p - 1)); }}
                    disabled={page === 1}
                    className="p-2 rounded-xl bg-white/5 text-slate-400 hover:text-white disabled:opacity-20"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setPage(p => Math.min(data.totalPages, p + 1)); }}
                    disabled={page >= data.totalPages}
                    className="p-2 rounded-xl bg-white/5 text-slate-400 hover:text-white disabled:opacity-20"
                  >
                    <ChevronRight className="w-5 h-5" />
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
