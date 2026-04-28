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
  'Confirmed': 'state-success',
  'Approved': 'state-success',
  'Delivered': 'state-success',
  'Fully Paid': 'state-success',
  'Packed': 'state-success',
  'Quality Checked': 'state-success',
  'Posted': 'state-success',
  'Pass': 'state-success',
  'Issued': 'state-success',
  'Processed': 'state-success',
  'Restocked': 'state-success',
  'Received': 'state-success',
  'Reserved': 'state-success',

  // Warning / In-progress states
  'Created': 'state-info',
  'Initiated': 'state-info',
  'Generated': 'state-info',
  'Submitted': 'state-info',
  'Drafted': 'state-info',
  'Pending': 'state-warn',
  'In Transit': 'state-warn',
  'Dispatched': 'state-warn',
  'Sent': 'state-warn',
  'Partial Payment': 'state-warn',
  'Partially Reserved': 'state-warn',
  'Picked': 'state-warn',
  'Pick List Generated': 'state-warn',
  'Partial Accept': 'state-warn',
  'Overpaid': 'state-warn',
  'Quarantined': 'state-warn',
  'Awaiting': 'state-warn',

  // Danger states
  'Cancelled': 'state-danger',
  'Rejected': 'state-danger',
  'Failed Delivery': 'state-danger',
  'Disputed': 'state-danger',
  'Written Off': 'state-danger',
  'Failed': 'state-danger',
  'Fail': 'state-danger',
  'Lost': 'state-danger',
  'Escalated': 'state-danger',
  'Reversed': 'state-danger',

  // Neutral
  'Modified': 'state-neutral',
  'Overridden': 'state-neutral',
  'Revised': 'state-neutral',
  'Adjusted': 'state-neutral',
  'Released': 'state-neutral',
  'Expired': 'state-neutral',
  'Reissued': 'state-retry',
  'Reprocessed': 'state-retry',
};

export function getStateColor(state: string): string {
  return STATE_COLORS[state] || 'state-neutral';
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
