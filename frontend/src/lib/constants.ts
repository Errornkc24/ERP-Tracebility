import type { O2CModule, R2CModule, ModuleType } from '../types';

export const O2C_MODULES: { type: O2CModule; label: string; icon: string }[] = [
  { type: 'SALES_ORDER', label: 'Sales Order', icon: 'ShoppingCart' },
  { type: 'CREDIT_CHECK', label: 'Credit Check', icon: 'ShieldCheck' },
  { type: 'INVENTORY_RESERVATION', label: 'Inventory Reservation', icon: 'Package' },
  { type: 'PICK_PACK', label: 'Pick & Pack', icon: 'PackageCheck' },
  { type: 'SHIPMENT', label: 'Shipment / Delivery', icon: 'Truck' },
  { type: 'INVOICE', label: 'Invoice', icon: 'FileText' },
  { type: 'PAYMENT_RECEIPT', label: 'Payment Receipt', icon: 'CreditCard' },
  { type: 'GL_ENTRY', label: 'GL Entry', icon: 'BookOpen' },
];

export const R2C_MODULES: { type: R2CModule; label: string; icon: string }[] = [
  { type: 'RETURN_REQUEST', label: 'Return Request (RMA)', icon: 'RotateCcw' },
  { type: 'RETURN_AUTHORIZATION', label: 'Return Authorization', icon: 'ClipboardCheck' },
  { type: 'RETURN_SHIPMENT', label: 'Return Shipment', icon: 'TruckIcon' },
  { type: 'QUALITY_INSPECTION', label: 'Quality Inspection', icon: 'Search' },
  { type: 'CREDIT_MEMO', label: 'Credit Memo', icon: 'Receipt' },
  { type: 'REFUND_CREDIT_NOTE', label: 'Refund / Credit Note', icon: 'Banknote' },
  { type: 'INVENTORY_RESTOCK', label: 'Inventory Restock / Write-off', icon: 'Warehouse' },
  { type: 'GL_REVERSAL_ENTRY', label: 'GL Reversal Entry', icon: 'BookMarked' },
];

export const O2C_CHAIN_ORDER: O2CModule[] = [
  'SALES_ORDER', 'CREDIT_CHECK', 'INVENTORY_RESERVATION', 'PICK_PACK',
  'SHIPMENT', 'INVOICE', 'PAYMENT_RECEIPT', 'GL_ENTRY',
];

export const R2C_CHAIN_ORDER: R2CModule[] = [
  'RETURN_REQUEST', 'RETURN_AUTHORIZATION', 'RETURN_SHIPMENT', 'QUALITY_INSPECTION',
  'CREDIT_MEMO', 'REFUND_CREDIT_NOTE', 'INVENTORY_RESTOCK', 'GL_REVERSAL_ENTRY',
];

export const MODULE_STATES: Record<ModuleType, string[]> = {
  SALES_ORDER: ['Created', 'Confirmed', 'Modified', 'Cancelled'],
  CREDIT_CHECK: ['Initiated', 'Approved', 'Rejected', 'Overridden'],
  INVENTORY_RESERVATION: ['Reserved', 'Partially Reserved', 'Released'],
  PICK_PACK: ['Pick List Generated', 'Picked', 'Packed', 'Quality Checked'],
  SHIPMENT: ['Dispatched', 'In Transit', 'Delivered', 'Failed Delivery'],
  INVOICE: ['Generated', 'Sent', 'Disputed', 'Revised', 'Cancelled'],
  PAYMENT_RECEIPT: ['Pending', 'Partial Payment', 'Fully Paid', 'Overpaid', 'Written Off'],
  GL_ENTRY: ['Posted', 'Adjusted', 'Reversed'],
  RETURN_REQUEST: ['Submitted', 'Approved', 'Rejected', 'Escalated'],
  RETURN_AUTHORIZATION: ['Issued', 'Expired', 'Reissued'],
  RETURN_SHIPMENT: ['Awaiting', 'In Transit', 'Received', 'Lost'],
  QUALITY_INSPECTION: ['Pending', 'Pass', 'Fail', 'Partial Accept'],
  CREDIT_MEMO: ['Drafted', 'Approved', 'Issued', 'Cancelled'],
  REFUND_CREDIT_NOTE: ['Pending', 'Processed', 'Failed', 'Reprocessed'],
  INVENTORY_RESTOCK: ['Restocked', 'Quarantined', 'Written Off'],
  GL_REVERSAL_ENTRY: ['Posted', 'Adjusted'],
};

export const STATE_COLORS: Record<string, string> = {
  // Success states
  'Confirmed': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'Approved': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'Delivered': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'Fully Paid': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'Packed': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'Quality Checked': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'Posted': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'Pass': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'Issued': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'Processed': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'Restocked': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'Received': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'Reserved': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',

  // Warning / In-progress states
  'Created': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'Initiated': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'Generated': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'Submitted': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'Drafted': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'Pending': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'In Transit': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Dispatched': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Sent': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Partial Payment': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Partially Reserved': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Picked': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Pick List Generated': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Partial Accept': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Overpaid': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Quarantined': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Awaiting': 'bg-amber-500/20 text-amber-400 border-amber-500/30',

  // Danger states
  'Cancelled': 'bg-red-500/20 text-red-400 border-red-500/30',
  'Rejected': 'bg-red-500/20 text-red-400 border-red-500/30',
  'Failed Delivery': 'bg-red-500/20 text-red-400 border-red-500/30',
  'Disputed': 'bg-red-500/20 text-red-400 border-red-500/30',
  'Written Off': 'bg-red-500/20 text-red-400 border-red-500/30',
  'Failed': 'bg-red-500/20 text-red-400 border-red-500/30',
  'Fail': 'bg-red-500/20 text-red-400 border-red-500/30',
  'Lost': 'bg-red-500/20 text-red-400 border-red-500/30',
  'Escalated': 'bg-red-500/20 text-red-400 border-red-500/30',
  'Reversed': 'bg-red-500/20 text-red-400 border-red-500/30',

  // Neutral
  'Modified': 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  'Overridden': 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  'Revised': 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  'Adjusted': 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  'Released': 'bg-slate-500/20 text-slate-400 border-slate-500/30',
  'Expired': 'bg-slate-500/20 text-slate-400 border-slate-500/30',
  'Reissued': 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  'Reprocessed': 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
};

export function getStateColor(state: string): string {
  return STATE_COLORS[state] || 'bg-slate-500/20 text-slate-400 border-slate-500/30';
}

export function getModuleLabel(moduleType: ModuleType): string {
  const all = [...O2C_MODULES, ...R2C_MODULES];
  return all.find(m => m.type === moduleType)?.label || moduleType;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return `${Math.floor(days / 30)}mo ago`;
}
