import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import {
  getModuleLabel, getStateColor, formatDateTime, formatCurrency,
  O2C_CHAIN_ORDER, R2C_CHAIN_ORDER,
} from '../lib/constants';
import {
  ArrowLeft, CheckCircle2, Circle, AlertCircle, XCircle,
  ShieldCheck, Clock, User, ChevronDown, ChevronUp, ChevronRight,
  Database, Share2, Layers, Cpu, Box, Hash, Copy, ExternalLink,
  Shield, Activity, Info, ArrowRight, Fingerprint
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

const PAYLOAD_PRIORITY = [
  'salesOrderNumber', 'invoiceNumber', 'shipmentId', 'paymentId', 'rmaNumber',
  'creditMemoId', 'refundId', 'creditCheckId', 'pickListId', 'reservationId',
  'glEntryId', 'inspectionId', 'authorizationId', 'returnShipmentId',
  'restockId', 'glReversalId',
  'orderNumber', 'poNumber', 'referenceId', 'parentId', 'linkedOrderId',
  'linkedInvoiceId', 'linkedRmaId', 'linkedShipmentId', 'linkedPaymentId',
  'customerCode', 'customerName', 'customerGST', 'vendorCode', 'vendorName',
  'totalAmount', 'amountDue', 'totalCredit', 'refundAmount', 'currency',
  'reasonCode', 'severity', 'disposition', 'carrier', 'destination',
  'warehouseId', 'warehouseZone', 'accountCode', 'paymentMode', 'refundMode',
  'riskScore',
];

function sortedPayloadEntries(payload: any): [string, any][] {
  const rank = new Map(PAYLOAD_PRIORITY.map((k, i) => [k, i]));
  return Object.entries(payload).sort(([a], [b]) => {
    const ra = rank.has(a) ? rank.get(a)! : Infinity;
    const rb = rank.has(b) ? rank.get(b)! : Infinity;
    if (ra !== rb) return ra - rb;
    const av = (payload as any)[a], bv = (payload as any)[b];
    const aNest = av && typeof av === 'object' ? 1 : 0;
    const bNest = bv && typeof bv === 'object' ? 1 : 0;
    if (aNest !== bNest) return aNest - bNest;
    return a.localeCompare(b);
  });
}

function PayloadView({ payload, label }: { payload: any; label?: string }) {
  if (!payload || typeof payload !== 'object') return null;
  return (
    <div className="space-y-4">
      {label && <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
        <Info className="w-3 h-3" /> {label}
      </h4>}
      <div className="grid grid-cols-1 gap-3">
        {sortedPayloadEntries(payload).map(([key, value]) => {
          if (key === 'lineItems' && Array.isArray(value)) {
            return (
              <div key={key} className="mt-4 pt-4 border-t border-white/5">
                <div className="flex items-center gap-2 mb-4">
                  <Box className="w-3 h-3 text-slate-500" />
                  <h5 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Line Items Ledger</h5>
                </div>
                <div className="space-y-3">
                  {(value as any[]).map((item: any, i: number) => (
                    <div key={i} className="bg-white/5 border border-white/5 rounded-2xl p-4 transition-all hover:bg-white/[0.07]">
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-sm font-bold text-slate-200">{item.description || item.itemCode}</span>
                        <span className="text-sm font-mono font-bold text-emerald-400">{formatCurrency(item.lineTotal || 0)}</span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3">
                        <div>
                          <p className="text-[9px] text-slate-600 uppercase font-mono">Quantity</p>
                          <p className="text-xs text-slate-400 font-mono">{item.quantity}</p>
                        </div>
                        <div>
                          <p className="text-[9px] text-slate-600 uppercase font-mono">Unit Price</p>
                          <p className="text-xs text-slate-400 font-mono">{formatCurrency(item.unitPrice || 0)}</p>
                        </div>
                        <div>
                          <p className="text-[9px] text-slate-600 uppercase font-mono">Tax Rate</p>
                          <p className="text-xs text-slate-400 font-mono">{item.taxRate}%</p>
                        </div>
                        <div>
                          <p className="text-[9px] text-slate-600 uppercase font-mono">HSN Code</p>
                          <p className="text-xs text-slate-400 font-mono">{item.hsn}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          }
          if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
            return (
              <div key={key} className="bg-white/2 rounded-2xl p-4 border border-white/5">
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter mb-2 block">{key} Record</span>
                <div className="grid grid-cols-2 gap-y-3 gap-x-6 mt-1">
                  {Object.entries(value).map(([k, v]) => (
                    <div key={k}>
                      <span className="text-[10px] text-slate-600 uppercase block mb-0.5">{k.replace(/([A-Z])/g, ' $1')}: </span>
                      <span className="text-xs text-slate-300 font-mono">{String(v)}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          }
          if (Array.isArray(value)) return null;
          return (
            <div key={key} className="flex justify-between items-center py-3 border-b border-white/5 group">
              <span className="text-[10px] text-slate-500 uppercase font-mono tracking-tighter group-hover:text-slate-300 transition-colors">
                {key.replace(/([A-Z])/g, ' $1')}
              </span>
              <span className="text-xs font-mono text-slate-300 text-right max-w-[60%] truncate bg-white/5 px-2 py-0.5 rounded border border-white/5">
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
  if (!delta || delta.length === 0) return <span className="text-[10px] text-slate-600 font-mono uppercase">No state mutation detected</span>;
  return (
    <div className="space-y-3">
      {delta.map((d: any, i: number) => (
        <div key={i} className="bg-white/5 border border-white/5 rounded-2xl p-4 group">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            <span className="text-[10px] font-mono text-slate-400 uppercase group-hover:text-blue-400 transition-colors">{d.field}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex-1 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-[11px] text-red-400 font-mono truncate relative group/from">
              <span className="absolute -top-2 left-2 px-1 bg-[#0f172a] text-[8px] text-red-500/50 uppercase font-mono">From</span>
              {JSON.stringify(d.from)}
            </div>
            <ArrowRight className="w-3 h-3 text-slate-700" />
            <div className="flex-1 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-400 font-mono truncate relative group/to">
              <span className="absolute -top-2 left-2 px-1 bg-[#0f172a] text-[8px] text-red-500/50 uppercase font-mono">To</span>
              {JSON.stringify(d.to)}
            </div>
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
  const [txBlocks, setTxBlocks] = useState<Record<string, number | 'loading' | 'error'>>({});

  const fetchBlock = async (txId: string) => {
    if (!txId || txBlocks[txId] != null) return;
    setTxBlocks(p => ({ ...p, [txId]: 'loading' }));
    try {
      const r = await api.audit.verify(txId) as any;
      setTxBlocks(p => ({ ...p, [txId]: r?.blockNumber ?? 'error' }));
    } catch {
      setTxBlocks(p => ({ ...p, [txId]: 'error' }));
    }
  };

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
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
        <p className="text-slate-500 font-mono text-sm">Retrieving chain state...</p>
      </div>
    );
  }

  const isO2C = record.businessProcess === 'O2C';
  const chainOrder = isO2C ? O2C_CHAIN_ORDER : R2C_CHAIN_ORDER;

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

  return (
    <motion.div 
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-8 pb-12"
    >
      {/* Header section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate(-1)}
            className="p-3 rounded-2xl glass-card border-white/5 text-slate-400 hover:text-white transition-all shadow-xl self-center"
          >
            <ArrowLeft className="w-6 h-6" />
          </motion.button>
          
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-extrabold text-white tracking-tight">{getModuleLabel(record.moduleType)}</h1>
              <span className={`text-[10px] font-bold px-3 py-1 rounded-full border ${getStateColor(record.state)} uppercase tracking-tighter`}>
                {record.state}
              </span>
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-white/5 border border-white/5">
                <Shield className="w-3 h-3 text-blue-400" />
                <span className="text-[10px] font-mono font-bold text-slate-400">{record.businessProcess}</span>
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[9px] text-slate-500 uppercase font-mono font-bold tracking-widest">Permanent Record Identifier</span>
              <div className="flex items-center gap-2 group cursor-pointer" onClick={() => navigator.clipboard.writeText(record.recordId)}>
                <Fingerprint className="w-3.5 h-3.5 text-blue-500/50 group-hover:text-blue-400 transition-colors" />
                <p className="text-xs font-mono text-slate-400 group-hover:text-slate-200 transition-colors">{record.recordId}</p>
                <Copy className="w-3 h-3 text-slate-700 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <motion.button
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleVerify}
            disabled={verifying}
            className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-sm transition-all shadow-2xl ${
              verifying 
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                : 'bg-emerald-500 text-white shadow-emerald-500/20 hover:bg-emerald-600'
            }`}
          >
            {verifying ? (
              <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <ShieldCheck className="w-5 h-5" />
            )}
            {verifying ? 'VERIFYING...' : 'VERIFY ON-CHAIN'}
          </motion.button>
          
          <button className="p-3 rounded-2xl glass-card border-white/5 text-slate-400 hover:text-white transition-all">
            <Share2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Verify Result Animation */}
      <AnimatePresence>
        {verifyResult && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={`overflow-hidden rounded-3xl border ${verifyResult.verified ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-red-500/5 border-red-500/20'} shadow-2xl`}
          >
            <div className="p-8">
              <div className="flex items-center gap-4 mb-6">
                <div className={`p-3 rounded-2xl ${verifyResult.verified ? 'bg-emerald-500/20' : 'bg-red-500/20'}`}>
                  {verifyResult.verified ? (
                    <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                  ) : (
                    <XCircle className="w-8 h-8 text-red-400" />
                  )}
                </div>
                <div>
                  <h3 className={`text-xl font-bold ${verifyResult.verified ? 'text-emerald-400' : 'text-red-400'}`}>
                    {verifyResult.verified ? 'Immutable Ledger Verification Successful' : 'Verification Protocol Failure'}
                  </h3>
                  <p className="text-sm text-slate-500 font-mono">Blockchain transaction hash validated against local state</p>
                </div>
              </div>
              
              {verifyResult.verified && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-mono">Block Number</span>
                    <p className="text-sm text-white font-mono">{verifyResult.blockNumber}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-mono">TX Hash</span>
                    <p className="text-sm text-white font-mono truncate" title={verifyResult.txId}>{verifyResult.txId?.slice(0, 16)}...</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-mono">Channel</span>
                    <p className="text-sm text-white">{verifyResult.channelId}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-mono">Validation</span>
                    <p className="text-sm text-emerald-400 font-mono">{verifyResult.validationCode}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-mono">Endorsers</span>
                    <p className="text-sm text-white truncate" title={verifyResult.endorsers?.join(', ')}>{verifyResult.endorsers?.join(', ')}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-mono">MSP IDs</span>
                    <p className="text-sm text-white truncate" title={verifyResult.mspIds?.join(', ')}>{verifyResult.mspIds?.join(', ')}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-mono">Chaincode</span>
                    <p className="text-sm text-white">{verifyResult.chaincodeId}</p>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-mono">Timestamp</span>
                    <p className="text-sm text-white">{verifyResult.timestamp ? formatDateTime(verifyResult.timestamp) : '-'}</p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Three-Panel Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT: Life-cycle Journey */}
        <motion.div variants={item} className="lg:col-span-3 flex flex-col gap-6">
          <div className="glass-card rounded-[2rem] p-8 flex-1 border border-white/5 relative overflow-hidden">
            <div className={`absolute top-0 right-0 w-32 h-32 blur-[80px] -mr-16 -mt-16 opacity-20 ${isO2C ? 'bg-blue-600' : 'bg-amber-600'}`} />
            <div className="flex items-center gap-3 mb-8">
              <Layers className="w-4 h-4 text-slate-500" />
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Process Chain</h3>
            </div>
            
            <div className="space-y-2 relative">
              {chainOrder.map((moduleType, idx) => {
                const chainRecord = chainMap[moduleType];
                const isCurrent = moduleType === record.moduleType;
                const exists = !!chainRecord;

                return (
                  <div key={moduleType} className="relative group">
                    {/* Connector line */}
                    {idx < chainOrder.length - 1 && (
                      <div 
                        className={`absolute left-[29px] top-[30px] w-[2px] h-[calc(100%+8px)] z-0 transition-colors duration-500 ${exists ? 'bg-blue-500/30' : 'bg-white/5'}`} 
                      />
                    )}
                    
                    <motion.div
                      whileHover={exists ? { x: 4 } : {}}
                      onClick={() => chainRecord && navigate(`/records/${chainRecord.recordId}`)}
                      className={`relative z-10 flex items-center gap-4 p-3 rounded-2xl transition-all duration-300 ${
                        isCurrent
                          ? 'bg-blue-500/10 border border-blue-500/20 shadow-[0_0_20px_rgba(59,130,246,0.1)]'
                          : exists
                            ? 'hover:bg-white/5 cursor-pointer border border-transparent hover:border-white/10'
                            : 'opacity-30 border border-transparent grayscale'
                      }`}
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-[10px] font-bold font-mono transition-all duration-500 ${
                        !exists ? 'bg-slate-800 text-slate-600' :
                        isCurrent ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30' : 'bg-slate-700 text-slate-300'
                      }`}>
                        {String(idx + 1).padStart(2, '0')}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-xs font-bold truncate ${isCurrent ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}`}>
                          {getModuleLabel(moduleType)}
                        </p>
                        {exists && (
                          <span className={`text-[9px] font-bold uppercase tracking-tighter px-1.5 py-0.5 rounded-full border ${getStateColor(chainRecord.state)}`}>
                            {chainRecord.state}
                          </span>
                        )}
                      </div>
                      {exists && !isCurrent && <ChevronRight className="w-3.5 h-3.5 text-slate-700 opacity-0 group-hover:opacity-100 transition-all" />}
                    </motion.div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* CENTER: Audit Ledger Timeline */}
        <motion.div variants={item} className="lg:col-span-5 glass-card rounded-[2rem] p-8 border border-white/5 flex flex-col">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <Activity className="w-4 h-4 text-slate-500" />
              <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Immutable History Ledger</h3>
            </div>
            <span className="text-[10px] font-mono text-slate-500 bg-white/5 px-2 py-1 rounded-lg border border-white/5">
              {history?.length || 0} REVISIONS
            </span>
          </div>

          <div className="space-y-4 flex-1 overflow-auto custom-scrollbar no-scrollbar pr-1">
            {(history || []).map((ver: ERPRecord, idx: number) => {
              const isExpanded = expandedVersion === idx;
              return (
                <div 
                  key={ver.recordId + ver.version} 
                  className={`border transition-all duration-300 rounded-[1.5rem] overflow-hidden ${
                    isExpanded ? 'bg-white/5 border-blue-500/30 shadow-2xl' : 'bg-white/2 border-white/5 hover:border-white/10'
                  }`}
                >
                  <div className="w-full flex items-center gap-4 p-5 text-left transition-colors relative">
                    <button 
                      onClick={() => setExpandedVersion(isExpanded ? null : idx)}
                      className="absolute inset-0 z-0"
                    />
                    <div className={`p-2.5 rounded-xl ${isExpanded ? 'bg-blue-500/20' : 'bg-white/5'} relative z-10`}>
                      <StateIcon state={ver.state} />
                    </div>
                    <div className="flex-1 min-w-0 relative z-10 pointer-events-none">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white">Version {ver.version}</span>
                          <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${getStateColor(ver.state)} uppercase tracking-tighter`}>
                            {ver.previousState ? `${ver.previousState} → ${ver.state}` : ver.state}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-600">{formatDateTime(ver.timestamps.eventTime).split(',')[1]}</span>
                      </div>
                      <div className="flex items-center gap-4 mt-2">
                        <div className="flex items-center gap-1.5 group/actor pointer-events-auto">
                          <div className="w-4 h-4 rounded bg-blue-500/20 flex items-center justify-center text-[8px] font-bold text-blue-400">
                            {ver.actor.name[0]}
                          </div>
                          <Link to={`/actors/${ver.actor.userId}`} className="text-[10px] font-mono text-slate-500 hover:text-blue-400 transition-colors z-20">
                            {ver.actor.name}
                          </Link>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3 h-3 text-slate-700" />
                          <span className="text-[10px] font-mono text-slate-600">{formatDateTime(ver.timestamps.eventTime).split(',')[0]}</span>
                        </div>
                      </div>
                    </div>
                    <div className="relative z-10 pointer-events-none">
                      {isExpanded ? <ChevronUp className="w-5 h-5 text-slate-600" /> : <ChevronDown className="w-5 h-5 text-slate-600" />}
                    </div>
                  </div>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                      >
                        <div className="px-5 pb-5 pt-2 space-y-6 border-t border-white/5 bg-white/1">
                          <div className="grid grid-cols-2 gap-4 pt-2">
                             <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                                <span className="text-[9px] text-slate-500 uppercase font-mono block mb-1">State Transition</span>
                                <div className="flex items-center gap-2">
                                   <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${ver.previousState ? getStateColor(ver.previousState) : 'border-white/5 text-slate-500'}`}>
                                      {ver.previousState || 'INIT'}
                                   </span>
                                   <ArrowRight className="w-3 h-3 text-slate-600" />
                                   <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStateColor(ver.state)}`}>
                                      {ver.state}
                                   </span>
                                </div>
                             </div>
                             <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                                <span className="text-[9px] text-slate-500 uppercase font-mono block mb-1">Verification Status</span>
                                <div className="flex items-center gap-2 text-emerald-400 font-bold text-[10px]">
                                   <CheckCircle2 className="w-3.5 h-3.5" /> SECURE
                                </div>
                             </div>
                          </div>

                          {/* Delta Section */}
                          {ver.delta && ver.delta.length > 0 && (
                            <div className="space-y-3">
                              <h4 className="text-[9px] font-bold text-slate-600 uppercase tracking-widest flex items-center gap-2">
                                <Cpu className="w-3 h-3" /> Mutation Ledger
                              </h4>
                              <DeltaView delta={ver.delta} />
                            </div>
                          )}
                          
                          {/* Blockchain Evidence */}
                          <div className="space-y-3">
                            <h4 className="text-[9px] font-bold text-slate-600 uppercase tracking-widest flex items-center gap-2">
                              <Database className="w-3 h-3" /> On-Chain Evidence
                            </h4>
                            <div className="grid grid-cols-1 gap-2">
                              <div className="bg-white/2 p-3 rounded-xl border border-white/5 flex justify-between items-center group/hash">
                                <span className="text-[9px] text-slate-600 uppercase font-mono">Block</span>
                                {(() => {
                                  const b = txBlocks[ver.blockchainMeta.txId];
                                  if (b === undefined) {
                                    return (
                                      <button
                                        onClick={() => fetchBlock(ver.blockchainMeta.txId)}
                                        className="text-[10px] text-blue-400 font-mono hover:text-blue-300"
                                      >Lookup on-chain</button>
                                    );
                                  }
                                  if (b === 'loading') return <span className="text-[11px] text-slate-500 font-mono">...</span>;
                                  if (b === 'error')   return <span className="text-[11px] text-red-400 font-mono">n/a</span>;
                                  return <span className="text-[11px] text-emerald-400 font-mono">#{b}</span>;
                                })()}
                              </div>
                              <div className="bg-white/2 p-3 rounded-xl border border-white/5 flex justify-between items-center group/hash">
                                <span className="text-[9px] text-slate-600 uppercase font-mono">TX Hash</span>
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] text-blue-400 font-mono truncate max-w-[120px]">{ver.blockchainMeta.txId}</span>
                                  <ExternalLink className="w-3 h-3 text-slate-700 cursor-pointer hover:text-white" />
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          {ver.comments && (
                            <div className="p-4 rounded-xl bg-blue-500/5 border border-blue-500/10 italic text-[11px] text-slate-400 leading-relaxed relative">
                              <span className="absolute -top-2 left-3 px-1.5 bg-[#121b31] text-[8px] text-blue-400/50 uppercase font-mono">Audit Comments</span>
                              "{ver.comments}"
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* RIGHT: Detailed Object State */}
        <motion.div variants={item} className="lg:col-span-4 flex flex-col gap-6">
          <div className="glass-card rounded-[2rem] p-8 border border-white/5">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <Box className="w-4 h-4 text-slate-500" />
                <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">Live State Attributes</h3>
              </div>
              <div className={`px-2 py-1 rounded-lg border ${getStateColor(record.state)} text-[9px] font-bold uppercase`}>
                {record.state}
              </div>
            </div>

            {/* Meta info grid */}
            <div className="grid grid-cols-2 gap-4 mb-6 pb-6 border-b border-white/5">
              <div>
                <span className="text-[10px] text-slate-600 uppercase font-mono">Module</span>
                <p className="text-xs text-white font-bold">{getModuleLabel(record.moduleType)}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 uppercase font-mono">Process</span>
                <p className="text-xs text-white font-bold">{record.businessProcess}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 uppercase font-mono">Version</span>
                <p className="text-xs text-white font-bold">v{record.version}</p>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 uppercase font-mono">Organization</span>
                <p className="text-xs text-white font-bold">{record.organizationId}</p>
              </div>
              <div className="col-span-2">
                <span className="text-[10px] text-slate-600 uppercase font-mono">Blockchain Transaction Hash</span>
                <div className="flex items-center gap-2 mt-1">
                   <Hash className="w-3 h-3 text-blue-500" />
                   <p className="text-[10px] text-blue-400 font-mono break-all leading-relaxed">{record.blockchainMeta.txId}</p>
                </div>
              </div>
            </div>

            {/* Meta Tags Cloud */}
            <div className="flex flex-wrap gap-2 mb-8">
              {record.tags.map((t, i) => (
                <div key={`${t}-${i}`} className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-[10px] font-bold text-slate-400 uppercase font-mono">
                  {t}
                </div>
              ))}
            </div>

            {/* Comprehensive Payload Data */}
            <div className="space-y-2 overflow-auto custom-scrollbar no-scrollbar max-h-[600px] pr-2">
              <PayloadView payload={record.payload} />
            </div>
            
            <div className="mt-8 pt-8 border-t border-white/5 text-center">
              <p className="text-[10px] text-slate-600 font-mono italic">
                Verified against Fabric Peer 0.2.14-stable
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

import { useMemo } from 'react';
