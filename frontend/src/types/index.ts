export interface Actor {
  userId: string;
  name: string;
  role: string;
  orgId: string;
  ipAddress: string;
}

export interface Timestamps {
  eventTime: string;
  blockTime: string;
  erpSourceTime: string;
}

export interface BlockchainMeta {
  txId: string;
  blockNumber: number;
  channelId: string;
}

export interface DeltaEntry {
  field: string;
  from: unknown;
  to: unknown;
}

export interface ERPRecord {
  recordId: string;
  moduleType: ModuleType;
  businessProcess: 'O2C' | 'R2C';
  organizationId: string;
  parentId: string | null;
  rootId: string;
  version: number;
  state: string;
  previousState: string | null;
  payload: Record<string, unknown>;
  previousPayload: Record<string, unknown> | null;
  delta: DeltaEntry[] | null;
  actor: Actor;
  timestamps: Timestamps;
  blockchainMeta: BlockchainMeta;
  tags: string[];
  comments: string | null;
}

export type O2CModule =
  | 'SALES_ORDER'
  | 'CREDIT_CHECK'
  | 'INVENTORY_RESERVATION'
  | 'PICK_PACK'
  | 'SHIPMENT'
  | 'INVOICE'
  | 'PAYMENT_RECEIPT'
  | 'GL_ENTRY';

export type R2CModule =
  | 'RETURN_REQUEST'
  | 'RETURN_AUTHORIZATION'
  | 'RETURN_SHIPMENT'
  | 'QUALITY_INSPECTION'
  | 'CREDIT_MEMO'
  | 'REFUND_CREDIT_NOTE'
  | 'INVENTORY_RESTOCK'
  | 'GL_REVERSAL_ENTRY';

export type ModuleType = O2CModule | R2CModule;

export interface DashboardStats {
  totalTransactions: number;
  activeO2C: number;
  activeR2C: number;
  anomalies: number;
  avgSettlementDays: number;
  returnRate: number;
  disputeRate: number;
  totalActors: number;
}

export interface ModuleCount {
  moduleType: ModuleType;
  count: number;
  businessProcess: 'O2C' | 'R2C';
}

export interface ActivityItem {
  recordId: string;
  moduleType: ModuleType;
  state: string;
  previousState: string | null;
  actor: Actor;
  timestamps: Timestamps;
  businessProcess: 'O2C' | 'R2C';
}

export interface SearchResult {
  category: string;
  count: number;
  items: ERPRecord[];
}

export interface ChainNode {
  recordId: string;
  moduleType: ModuleType;
  state: string;
  actor: Actor;
  timestamps: Timestamps;
  version: number;
  isCurrent: boolean;
}

export interface ActorProfile {
  actor: Actor;
  totalActions: number;
  moduleBreakdown: ModuleCount[];
  recentActions: ERPRecord[];
}

export interface FunnelStage {
  stage: string;
  count: number;
  percentage: number;
}

export interface TimeSeriesPoint {
  date: string;
  count: number;
}

export interface TopActor {
  userId: string;
  name: string;
  role: string;
  actionCount: number;
}
