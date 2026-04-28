import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { getModuleLabel, getStateColor, formatDateTime, formatCurrency, MODULE_STATES } from '../lib/constants';
import {
  ChevronLeft, ChevronRight, ArrowLeft, Search, X,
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
  const isO2C = process === 'o2c';
  const accent = isO2C ? 'var(--accent)' : 'var(--accent-2)';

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

  type Col = { label: string; get: (p: any) => string };
  const MODULE_COLUMNS: Record<string, [Col, Col, Col]> = {
    SALES_ORDER: [
      { label: 'Customer', get: (p) => p.customerName || '-' },
      { label: 'Amount', get: (p) => money(p.totalAmount) },
      { label: 'Priority', get: (p) => p.priority || '-' },
    ],
    CREDIT_CHECK: [
      { label: 'Customer', get: (p) => p.customerName || '-' },
      { label: 'Requested', get: (p) => money(p.requestedAmount) },
      { label: 'Risk', get: (p) => (p.riskScore != null ? String(p.riskScore) : '-') },
    ],
    INVENTORY_RESERVATION: [
      { label: 'Warehouse', get: (p) => p.warehouseId || '-' },
      { label: 'SO Ref', get: (p) => p.salesOrderRef || '-' },
      { label: 'Items', get: (p) => (p.items ? String(p.items.length) : '-') },
    ],
    PICK_PACK: [
      { label: 'Zone', get: (p) => p.warehouseZone || '-' },
      { label: 'Items', get: (p) => (p.totalItems != null ? `${p.pickedItems || 0}/${p.totalItems}` : '-') },
      { label: 'Boxes', get: (p) => (p.packedBoxes != null ? String(p.packedBoxes) : '-') },
    ],
    SHIPMENT: [
      { label: 'Carrier', get: (p) => p.carrier || '-' },
      { label: 'Destination', get: (p) => p.destination || '-' },
      { label: 'Tracking', get: (p) => p.trackingNumber || '-' },
    ],
    INVOICE: [
      { label: 'Customer', get: (p) => p.customerName || '-' },
      { label: 'Amount', get: (p) => money(p.totalAmount) },
      { label: 'Due', get: (p) => p.dueDate || '-' },
    ],
    PAYMENT_RECEIPT: [
      { label: 'Customer', get: (p) => p.customerName || '-' },
      { label: 'Mode', get: (p) => p.paymentMode || '-' },
      { label: 'Amount', get: (p) => money(p.amountReceived ?? p.amountDue) },
    ],
    GL_ENTRY: [
      { label: 'Account', get: (p) => p.accountCode || '-' },
      { label: 'Amount', get: (p) => money(p.debitAmount ?? p.creditAmount) },
      { label: 'Period', get: (p) => p.period || '-' },
    ],
    RETURN_REQUEST: [
      { label: 'Customer', get: (p) => p.customerName || '-' },
      { label: 'Reason', get: (p) => p.reasonCode || '-' },
      { label: 'Action', get: (p) => p.requestedAction || '-' },
    ],
    RETURN_AUTHORIZATION: [
      { label: 'RMA Ref', get: (p) => p.rmaRef || '-' },
      { label: 'Label', get: (p) => p.shippingLabel || '-' },
      { label: 'Valid', get: (p) => p.validUntil || '-' },
    ],
    RETURN_SHIPMENT: [
      { label: 'Carrier', get: (p) => p.carrier || '-' },
      { label: 'Tracking', get: (p) => p.trackingNumber || '-' },
      { label: 'Packages', get: (p) => (p.packageCount != null ? String(p.packageCount) : '-') },
    ],
    QUALITY_INSPECTION: [
      { label: 'RMA Ref', get: (p) => p.rmaRef || '-' },
      { label: 'Defects', get: (p) => (p.defectsFound != null ? `${p.defectsFound}/${p.inspectedItems}` : '-') },
      { label: 'Severity', get: (p) => p.severity || '-' },
    ],
    CREDIT_MEMO: [
      { label: 'Customer', get: (p) => p.customerName || '-' },
      { label: 'Amount', get: (p) => money(p.totalCredit ?? p.amount) },
      { label: 'RMA Ref', get: (p) => p.rmaRef || '-' },
    ],
    REFUND_CREDIT_NOTE: [
      { label: 'CM Ref', get: (p) => p.creditMemoRef || '-' },
      { label: 'Mode', get: (p) => p.refundMode || '-' },
      { label: 'Amount', get: (p) => money(p.refundAmount) },
    ],
    INVENTORY_RESTOCK: [
      { label: 'Warehouse', get: (p) => p.warehouseId || '-' },
      { label: 'Items', get: (p) => (p.itemCount != null ? String(p.itemCount) : '-') },
      { label: 'Disposition', get: (p) => p.disposition || '-' },
    ],
    GL_REVERSAL_ENTRY: [
      { label: 'Account', get: (p) => p.accountCode || '-' },
      { label: 'Amount', get: (p) => money(p.debitAmount ?? p.creditAmount) },
      { label: 'CM Ref', get: (p) => p.creditMemoRef || '-' },
    ],
  };

  const cols: [Col, Col, Col] = MODULE_COLUMNS[moduleType as string] || [
    { label: 'Field 1', get: () => '-' },
    { label: 'Field 2', get: () => '-' },
    { label: 'Field 3', get: () => '-' },
  ];

  const getBusinessRef = (record: ERPRecord): string => {
    const p = record.payload as any;
    return (
      p.salesOrderNumber || p.invoiceNumber || p.shipmentId || p.paymentId ||
      p.rmaNumber || p.creditMemoId || p.refundId || p.creditCheckId ||
      p.pickListId || p.reservationId || p.glEntryId || p.inspectionId ||
      p.authorizationId || p.returnShipmentId || p.restockId || p.glReversalId ||
      record.recordId.slice(0, 10)
    );
  };

  const hasFilter = !!(stateFilter || orgFilter || searchFilter);

  return (
    <div className="pb-12 max-w-[1600px] mx-auto">
      {/* MASTHEAD */}
      <header className="mb-8 pt-2">
        <div className="flex items-center justify-between gap-4 mb-3">
          <button
            onClick={() => navigate(`/modules/${process}`)}
            className="inline-flex items-center gap-1.5 label-tag transition-colors"
            style={{ color: 'var(--text-muted)' }}
            onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--text-primary)')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
          >
            <ArrowLeft className="w-3 h-3" /> Back to {isO2C ? 'O2C' : 'R2C'}
          </button>
          <div className="label-tag" style={{ color: accent }}>
            {process?.toUpperCase()} / Module
          </div>
        </div>
        <div
          className="border-y"
          style={{ borderColor: 'var(--text-primary)', borderTopWidth: '3px', borderBottomWidth: '1px' }}
        >
          <div className="py-4 flex flex-col md:flex-row md:items-end justify-between gap-3">
            <h1 className="text-display text-[40px] md:text-[52px] leading-[0.95]" style={{ color: 'var(--text-primary)' }}>
              {getModuleLabel(moduleType as ModuleType)}
            </h1>
            <div className="num-feature text-[13px]" style={{ color: 'var(--text-tertiary)' }}>
              {(data?.total || 0).toLocaleString('en-IN')} records
            </div>
          </div>
        </div>
      </header>

      {/* FILTER RAIL */}
      <div
        className="mb-6 flex flex-wrap items-center gap-3 p-3"
        style={{ border: '1px solid var(--rule)', borderRadius: '4px', backgroundColor: 'var(--bg-card)' }}
      >
        <div className="flex items-center gap-2 flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Real-time search..."
            value={searchFilter}
            onChange={(e) => { setSearchFilter(e.target.value); setPage(1); }}
            className="flex-1 bg-transparent border-none text-[13px] focus:outline-none"
            style={{ color: 'var(--text-primary)' }}
          />
        </div>

        <div className="h-5 w-px" style={{ backgroundColor: 'var(--rule)' }} />

        <select
          value={stateFilter}
          onChange={(e) => { setStateFilter(e.target.value); setPage(1); }}
          className="px-3 py-1.5 text-[12px] focus:outline-none cursor-pointer appearance-none"
          style={{
            backgroundColor: 'var(--bg-input)',
            border: '1px solid var(--rule)',
            color: 'var(--text-primary)',
            borderRadius: '3px',
          }}
        >
          <option value="">All States</option>
          {states.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>

        <select
          value={orgFilter}
          onChange={(e) => { setOrgFilter(e.target.value); setPage(1); }}
          className="px-3 py-1.5 text-[12px] focus:outline-none cursor-pointer appearance-none"
          style={{
            backgroundColor: 'var(--bg-input)',
            border: '1px solid var(--rule)',
            color: 'var(--text-primary)',
            borderRadius: '3px',
          }}
        >
          <option value="">All Orgs</option>
          <option value="ORG_A">ORG_A</option>
          <option value="ORG_B">ORG_B</option>
        </select>

        {hasFilter && (
          <button
            onClick={() => { setStateFilter(''); setOrgFilter(''); setSearchFilter(''); setPage(1); }}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] transition-colors"
            style={{
              color: 'var(--neg)',
              backgroundColor: 'transparent',
              border: '1px solid var(--rule)',
              borderRadius: '3px',
            }}
          >
            <X className="w-3 h-3" /> Clear
          </button>
        )}
      </div>

      {/* TABLE */}
      <div style={{ border: '1px solid var(--rule)', borderRadius: '4px', overflow: 'hidden' }}>
        {isLoading ? (
          <div className="py-32 text-center label-tag">Querying ledger...</div>
        ) : isError ? (
          <div className="py-32 text-center label-tag" style={{ color: 'var(--neg)' }}>Connection error</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr style={{ backgroundColor: 'var(--bg-base-2)', borderBottom: '1px solid var(--rule)' }}>
                    {['Reference', cols[0].label, cols[1].label, cols[2].label, 'State', 'Rev', 'Actor', 'Date', 'Hash'].map((h) => (
                      <th key={h} className="px-4 py-2.5 label-tag text-left whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(data?.items || []).map((record: ERPRecord, i: number) => (
                    <tr
                      key={record.recordId}
                      onClick={() => navigate(`/records/${record.recordId}`)}
                      className="cursor-pointer transition-colors"
                      style={{
                        borderTop: i > 0 ? '1px solid var(--rule)' : 'none',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <td className="px-4 py-3 num-feature text-[12px] font-semibold whitespace-nowrap" style={{ color: 'var(--text-primary)' }}>
                        {getBusinessRef(record)}
                      </td>
                      <td className="px-4 py-3 text-[12px] max-w-[200px] truncate" style={{ color: 'var(--text-secondary)' }}>
                        {cols[0].get(record.payload)}
                      </td>
                      <td className="px-4 py-3 num-feature text-[12px] max-w-[180px] truncate" style={{ color: 'var(--text-secondary)' }}>
                        {cols[1].get(record.payload)}
                      </td>
                      <td className="px-4 py-3 text-[12px] max-w-[160px] truncate" style={{ color: 'var(--text-tertiary)' }}>
                        {cols[2].get(record.payload)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 ${getStateColor(record.state)}`} style={{ borderRadius: '2px' }}>
                          {record.state}
                        </span>
                      </td>
                      <td className="px-4 py-3 num-feature text-[11px]" style={{ color: 'var(--accent)' }}>
                        v{record.version}
                      </td>
                      <td className="px-4 py-3 text-[12px] truncate" style={{ color: 'var(--text-secondary)' }}>
                        {record.actor.name}
                      </td>
                      <td className="px-4 py-3 num-feature text-[11px] whitespace-nowrap" style={{ color: 'var(--text-tertiary)' }}>
                        {formatDateTime(record.timestamps.eventTime)}
                      </td>
                      <td className="px-4 py-3 num-feature text-[11px]" style={{ color: 'var(--text-muted)' }} title={record.recordId}>
                        {record.recordId.slice(0, 8)}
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
                <span className="label-tag">
                  Page {data.page} / {data.totalPages}
                </span>
                <div className="flex gap-1.5">
                  <button
                    onClick={(e) => { e.stopPropagation(); setPage((p) => Math.max(1, p - 1)); }}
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
                    onClick={(e) => { e.stopPropagation(); setPage((p) => Math.min(data.totalPages, p + 1)); }}
                    disabled={page >= data.totalPages}
                    className="w-7 h-7 flex items-center justify-center transition-colors"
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
    </div>
  );
}
