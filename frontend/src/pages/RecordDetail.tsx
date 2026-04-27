import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import {
  getModuleLabel, getStateColor, formatDateTime, formatCurrency,
  O2C_CHAIN_ORDER, R2C_CHAIN_ORDER,
} from '../lib/constants';
import {
  ArrowLeft, CheckCircle2, Circle, AlertCircle, XCircle,
  ShieldCheck, Clock, User, ChevronDown, ChevronUp,
} from 'lucide-react';
import type { ERPRecord } from '../types';

function StateIcon({ state }: { state: string }) {
  if (['Confirmed', 'Approved', 'Delivered', 'Fully Paid', 'Packed', 'Quality Checked', 'Posted', 'Pass', 'Issued', 'Processed', 'Restocked', 'Received', 'Reserved'].includes(state))
    return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
  if (['Cancelled', 'Rejected', 'Failed Delivery', 'Failed', 'Fail', 'Lost', 'Written Off', 'Reversed'].includes(state))
    return <XCircle className="w-4 h-4 text-red-400" />;
  if (['Disputed', 'Escalated'].includes(state))
    return <AlertCircle className="w-4 h-4 text-red-400" />;
  return <Circle className="w-4 h-4 text-amber-400" />;
}

// Priority order for audit: primary record IDs → linked refs → party → amounts → rest.
const PAYLOAD_PRIORITY = [
  // Primary identifiers
  'salesOrderNumber', 'invoiceNumber', 'shipmentId', 'paymentId', 'rmaNumber',
  'creditMemoId', 'refundId', 'creditCheckId', 'pickListId', 'reservationId',
  'glEntryId', 'inspectionId', 'authorizationId', 'returnShipmentId',
  'restockId', 'glReversalId',
  // Linked references
  'orderNumber', 'poNumber', 'referenceId', 'parentId', 'linkedOrderId',
  'linkedInvoiceId', 'linkedRmaId', 'linkedShipmentId', 'linkedPaymentId',
  // Party
  'customerCode', 'customerName', 'customerGST', 'vendorCode', 'vendorName',
  // Amounts
  'totalAmount', 'amountDue', 'totalCredit', 'refundAmount', 'currency',
  // Operational meta
  'reasonCode', 'severity', 'disposition', 'carrier', 'destination',
  'warehouseId', 'warehouseZone', 'accountCode', 'paymentMode', 'refundMode',
  'riskScore',
];

function sortedPayloadEntries(payload: any): [string, any][] {
  const entries = Object.entries(payload);
  const rank = new Map(PAYLOAD_PRIORITY.map((k, i) => [k, i]));
  return entries.sort(([a], [b]) => {
    const ra = rank.has(a) ? rank.get(a)! : Infinity;
    const rb = rank.has(b) ? rank.get(b)! : Infinity;
    if (ra !== rb) return ra - rb;
    // Push lineItems / arrays / nested objects to bottom within "other"
    const av = payload[a], bv = payload[b];
    const aNest = av && typeof av === 'object' ? 1 : 0;
    const bNest = bv && typeof bv === 'object' ? 1 : 0;
    if (aNest !== bNest) return aNest - bNest;
    return a.localeCompare(b);
  });
}

function PayloadView({ payload, label }: { payload: any; label?: string }) {
  if (!payload || typeof payload !== 'object') return null;
  return (
    <div className="space-y-2">
      {label && <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{label}</h4>}
      <div className="grid grid-cols-1 gap-1.5">
        {sortedPayloadEntries(payload).map(([key, value]) => {
          if (key === 'lineItems' && Array.isArray(value)) {
            return (
              <div key={key} className="mt-2">
                <h5 className="text-xs text-slate-500 mb-2">Line Items</h5>
                <div className="space-y-1">
                  {(value as any[]).map((item: any, i: number) => (
                    <div key={i} className="bg-slate-800/50 rounded-lg p-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-300">{item.description || item.itemCode}</span>
                        <span className="text-slate-400 font-mono">{formatCurrency(item.lineTotal || 0)}</span>
                      </div>
                      <div className="flex gap-4 mt-1 text-slate-500">
                        <span>Qty: {item.quantity}</span>
                        <span>@{formatCurrency(item.unitPrice || 0)}</span>
                        <span>Tax: {item.taxRate}%</span>
                        <span>HSN: {item.hsn}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          }
          if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
            return (
              <div key={key} className="bg-slate-800/30 rounded p-2">
                <span className="text-[10px] text-slate-500 uppercase">{key}</span>
                <div className="grid grid-cols-2 gap-1 mt-1">
                  {Object.entries(value).map(([k, v]) => (
                    <div key={k}>
                      <span className="text-[10px] text-slate-600">{k}: </span>
                      <span className="text-xs text-slate-300">{String(v)}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          }
          if (Array.isArray(value)) return null;
          return (
            <div key={key} className="flex justify-between items-center py-1 border-b border-slate-800/30">
              <span className="text-[10px] text-slate-500 uppercase">{key.replace(/([A-Z])/g, ' $1')}</span>
              <span className="text-xs text-slate-300 text-right max-w-[60%] truncate">
                {typeof value === 'number' && key.toLowerCase().includes('amount') ? formatCurrency(value) : String(value ?? '-')}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DeltaView({ delta }: { delta: any[] }) {
  if (!delta || delta.length === 0) return <span className="text-[10px] text-slate-600">No changes</span>;
  return (
    <div className="space-y-1">
      {delta.map((d: any, i: number) => (
        <div key={i} className="bg-slate-800/50 rounded p-2 text-xs">
          <span className="text-slate-500 font-mono">{d.field}</span>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-red-400 line-through">{JSON.stringify(d.from)}</span>
            <span className="text-slate-600">→</span>
            <span className="text-emerald-400">{JSON.stringify(d.to)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function RecordDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [expandedVersion, setExpandedVersion] = useState<number | null>(null);
  const [verifyResult, setVerifyResult] = useState<any>(null);
  const [verifying, setVerifying] = useState(false);

  const { data: record, isLoading } = useQuery({
    queryKey: ['record', id],
    queryFn: () => api.records.get(id!) as Promise<ERPRecord>,
    enabled: !!id,
  });

  const { data: history } = useQuery({
    queryKey: ['record-history', id],
    queryFn: () => api.records.history(id!) as Promise<ERPRecord[]>,
    enabled: !!id,
  });

  const { data: chain } = useQuery({
    queryKey: ['record-chain', id],
    queryFn: () => api.records.chain(id!) as Promise<ERPRecord[]>,
    enabled: !!id,
  });

  if (isLoading || !record) {
    return <div className="flex items-center justify-center h-64 text-slate-500">Loading...</div>;
  }

  const isO2C = record.businessProcess === 'O2C';
  const chainOrder = isO2C ? O2C_CHAIN_ORDER : R2C_CHAIN_ORDER;

  // Map chain records to their modules
  const chainMap: Record<string, ERPRecord> = {};
  (chain || []).forEach(r => { chainMap[r.moduleType] = r; });

  const handleVerify = async () => {
    setVerifying(true);
    try {
      const result = await api.audit.verify(record.blockchainMeta.txId) as any;
      setVerifyResult(result);
    } catch (e) {
      setVerifyResult({ verified: false, error: 'Verification failed' });
    }
    setVerifying(false);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold text-white">{getModuleLabel(record.moduleType)}</h1>
            <span className={`text-xs px-2.5 py-1 rounded-full border ${getStateColor(record.state)}`}>
              {record.state}
            </span>
            <span className="text-xs text-slate-500 bg-slate-800 px-2 py-0.5 rounded">{record.businessProcess}</span>
          </div>
          <p className="text-xs font-mono text-slate-500 mt-0.5">{record.recordId}</p>
        </div>
        <button
          onClick={handleVerify}
          disabled={verifying}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-lg text-xs hover:bg-emerald-500/20 transition-colors disabled:opacity-50"
        >
          <ShieldCheck className="w-4 h-4" />
          {verifying ? 'Verifying...' : 'Verify On-Chain'}
        </button>
      </div>

      {/* Verify Result */}
      {verifyResult && (
        <div className={`p-4 rounded-xl border ${verifyResult.verified ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-red-500/5 border-red-500/20'}`}>
          <div className="flex items-center gap-2 mb-2">
            {verifyResult.verified ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <XCircle className="w-4 h-4 text-red-400" />
            )}
            <span className={`text-sm font-medium ${verifyResult.verified ? 'text-emerald-400' : 'text-red-400'}`}>
              {verifyResult.verified ? 'Transaction Verified on Blockchain' : 'Verification Failed'}
            </span>
          </div>
          {verifyResult.verified && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
              <div>
                <span className="text-[10px] text-slate-500 uppercase">Block #</span>
                <p className="text-xs text-white font-mono">{verifyResult.blockNumber}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase">TX Hash</span>
                <p className="text-xs text-white font-mono truncate">{verifyResult.txId?.slice(0, 20)}...</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase">Channel</span>
                <p className="text-xs text-white">{verifyResult.channelId}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase">Validation</span>
                <p className="text-xs text-emerald-400 font-mono">{verifyResult.validationCode}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase">Endorsers</span>
                <p className="text-xs text-white">{verifyResult.endorsers?.join(', ')}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase">MSP IDs</span>
                <p className="text-xs text-white">{verifyResult.mspIds?.join(', ')}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase">Chaincode</span>
                <p className="text-xs text-white">{verifyResult.chaincodeId}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 uppercase">Timestamp</span>
                <p className="text-xs text-white">{verifyResult.timestamp ? formatDateTime(verifyResult.timestamp) : '-'}</p>
              </div>
            </div>
          )}
          {!verifyResult.verified && verifyResult.error && (
            <p className="text-xs text-red-400 mt-2">{verifyResult.error}</p>
          )}
        </div>
      )}

      {/* Three Panel Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* LEFT: Chain Navigator */}
        <div className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-xl p-4">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
            {isO2C ? 'O2C' : 'R2C'} Chain
          </h3>
          <div className="space-y-1">
            {chainOrder.map((moduleType, idx) => {
              const chainRecord = chainMap[moduleType];
              const isCurrent = moduleType === record.moduleType;
              const exists = !!chainRecord;

              return (
                <div key={moduleType} className="relative">
                  {/* Connector line */}
                  {idx < chainOrder.length - 1 && (
                    <div className={`absolute left-[14px] top-8 w-0.5 h-4 ${exists ? 'bg-slate-700' : 'bg-slate-800'}`} />
                  )}
                  <div
                    onClick={() => chainRecord && navigate(`/records/${chainRecord.recordId}`)}
                    className={`flex items-center gap-3 p-2 rounded-lg transition-colors ${
                      isCurrent
                        ? 'bg-blue-500/15 border border-blue-500/30'
                        : exists
                          ? 'hover:bg-slate-800 cursor-pointer'
                          : 'opacity-40'
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs ${
                      !exists ? 'bg-slate-800 text-slate-600' :
                      isCurrent ? 'bg-blue-500 text-white' : 'bg-slate-700 text-slate-300'
                    }`}>
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs ${isCurrent ? 'text-white font-medium' : 'text-slate-400'}`}>
                        {getModuleLabel(moduleType)}
                      </p>
                      {exists && (
                        <span className={`text-[9px] px-1.5 py-0.5 rounded-full border ${getStateColor(chainRecord.state)}`}>
                          {chainRecord.state}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CENTER: Audit Timeline */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-4">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
            Audit Timeline — {history?.length || 0} versions
          </h3>
          <div className="space-y-2 max-h-[600px] overflow-auto">
            {(history || []).map((ver: ERPRecord, idx: number) => {
              const isExpanded = expandedVersion === idx;
              return (
                <div key={ver.recordId + ver.version} className="border border-slate-800 rounded-lg overflow-hidden">
                  <button
                    onClick={() => setExpandedVersion(isExpanded ? null : idx)}
                    className="w-full flex items-center gap-3 p-3 hover:bg-slate-800/30 transition-colors text-left"
                  >
                    <StateIcon state={ver.state} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-white">v{ver.version}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full border ${getStateColor(ver.state)}`}>
                          {ver.previousState && `${ver.previousState} → `}{ver.state}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <User className="w-3 h-3 text-slate-600" />
                        <Link
                          to={`/actors/${ver.actor.userId}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-[10px] text-blue-400 hover:text-blue-300"
                        >
                          {ver.actor.name}
                        </Link>
                        <span className="text-[10px] text-slate-600">{ver.actor.role.replace(/_/g, ' ')}</span>
                        <Clock className="w-3 h-3 text-slate-600 ml-2" />
                        <span className="text-[10px] text-slate-500">{formatDateTime(ver.timestamps.eventTime)}</span>
                      </div>
                    </div>
                    {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
                  </button>

                  {isExpanded && (
                    <div className="px-3 pb-3 border-t border-slate-800 pt-3 space-y-3">
                      {/* Delta */}
                      {ver.delta && ver.delta.length > 0 && (
                        <div>
                          <h4 className="text-[10px] text-slate-500 uppercase mb-2">Changes (Delta)</h4>
                          <DeltaView delta={ver.delta} />
                        </div>
                      )}
                      {/* Blockchain Meta */}
                      <div>
                        <h4 className="text-[10px] text-slate-500 uppercase mb-1">Blockchain</h4>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-[10px] text-slate-600">Block</span>
                            <p className="text-slate-400 font-mono">{ver.blockchainMeta.blockNumber}</p>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-600">TX</span>
                            <p className="text-slate-400 font-mono truncate">{ver.blockchainMeta.txId.slice(0, 16)}...</p>
                          </div>
                        </div>
                      </div>
                      {ver.comments && (
                        <p className="text-xs text-slate-400 italic">"{ver.comments}"</p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT: Record Details */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-4">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
            Current Record Details
          </h3>

          {/* Meta info */}
          <div className="space-y-2 mb-4 pb-4 border-b border-slate-800">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[10px] text-slate-600">Module</span>
                <p className="text-xs text-white">{getModuleLabel(record.moduleType)}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-600">Process</span>
                <p className="text-xs text-white">{record.businessProcess}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-600">Version</span>
                <p className="text-xs text-white">v{record.version}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-600">Current Status</span>
                <div className="mt-1">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full border ${getStateColor(record.state)}`}>
                    {record.state}
                  </span>
                </div>
              </div>
              <div>
                <span className="text-[10px] text-slate-600">Organization</span>
                <p className="text-xs text-white">{record.organizationId}</p>
              </div>
              <div className="col-span-2">
                <span className="text-[10px] text-slate-600">Transaction Hash</span>
                <p className="text-xs text-white font-mono break-all">{record.blockchainMeta.txId}</p>
              </div>
            </div>

            {/* Actor */}
            <div className="bg-slate-800/50 rounded-lg p-2.5">
              <span className="text-[10px] text-slate-500 uppercase">Last Modified By</span>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center text-[10px] font-medium text-blue-400">
                  {record.actor.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <Link to={`/actors/${record.actor.userId}`} className="text-xs text-blue-400 hover:text-blue-300">
                    {record.actor.name}
                  </Link>
                  <p className="text-[10px] text-slate-500">{record.actor.role.replace(/_/g, ' ')} — {record.actor.orgId}</p>
                </div>
              </div>
            </div>

            {/* Tags */}
            {record.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {record.tags.map((t, i) => (
                  <span key={`${t}-${i}`} className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                    {t}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Payload */}
          <div className="max-h-[400px] overflow-auto">
            <PayloadView payload={record.payload} />
          </div>
        </div>
      </div>
    </div>
  );
}
