export interface RawEntry {
  id: string;
  amount: number;
  entryDate: string;
  invoiceId: number | null;
  paymentId: number | null;
  invoicePaymentId: number | null;
  residentId: number | null;
  createdDate: string;
  updatedDate: string;
  actionId: number;
  accountId: string;
  guid: string;
  lineDocumentId: string | null;
}

export interface JournalEntry {
  entryId: string;
  guid: string;
  entryDate: string;
  date: Date;
  createdDate: string;
  updatedDate: string;
  account: string;
  action: number;
  invoiceId: number | null;
  paymentId: number | null;
  invoicePaymentId: number | null;
  residentId: number | null;
  lineDocumentId: string | null;
  amount: number;
  community: string;
  communityId: string;
  period: string;
  status: 'Pending' | 'Exported';
  createdBy: string;
  exportTimes: number;
  lastExportedAt: string | null;
  exportedBy: string | null;
  template: string | null;
  reconStatus: 'Unreconciled' | 'Matched' | 'Variance' | 'Disputed';
  matchAttempts: number;
  lastReconciled: string | null;
  reconciledBy: string | null;
  externalId?: string | null;
}

export interface Community {
  id: string;
  name: string;
}

export interface BillingPeriod {
  id: string;
  label: string;
  start: string;
  end: string;
  status: 'Open' | 'Soft close' | 'Locked';
}

export interface Template {
  id: string;
  name: string;
  format: string;
  schedule: string;
  last: string;
  owner: string;
  runs: number;
  columns: number;
  grouping: 'leg' | 'grouped';
  onlyUnexported?: boolean;
  includedCols?: string[];
  tplFilters?: Record<string, ColFilterValue | null>;
}

export interface ColDef {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select';
  width: number;
  mono?: boolean;
  num?: boolean;
  options?: () => string[];
}

export interface ColFilterValue {
  text?: string;
  min?: string | number;
  max?: string | number;
  from?: string;
  to?: string;
  picks?: string[];
}

export interface ExternalRow {
  extId: string;
  extDate: string;
  extAmount: number;
  extMemo: string;
  extDebit: string;
  extCredit: string;
  jeId: string | null;
  variance: boolean;
}

export type MatchKind = 'matched' | 'variance' | 'unmatched' | 'orphan';

export interface MatchRow {
  kind: MatchKind;
  je: JournalEntry | null;
  ext: ExternalRow | null;
}
