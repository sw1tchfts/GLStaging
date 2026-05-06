import type { BillingPeriod, ColDef, Community, JournalEntry, Template } from './types';
import { RAW_ENTRIES } from './raw-data';

export const COMMUNITIES: Community[] = [
  { id: 'all', name: 'All communities' },
  { id: '15070', name: 'Community 15070' },
];

export const STATUSES = ['Pending', 'Exported'] as const;
export const RECON_STATUSES = ['Unreconciled', 'Matched', 'Variance', 'Disputed'] as const;
export const USERS = ['Jamie M.', 'Priya S.', 'Dana R.', 'Marcus T.', 'System'] as const;

export const BILLING_PERIODS: BillingPeriod[] = [
  { id: '2026-06', label: 'June 2026',     start: '2026-06-01', end: '2026-06-30', status: 'Open' },
  { id: '2026-05', label: 'May 2026',      start: '2026-05-01', end: '2026-05-31', status: 'Open' },
  { id: '2026-04', label: 'April 2026',    start: '2026-04-01', end: '2026-04-30', status: 'Soft close' },
  { id: '2026-03', label: 'March 2026',    start: '2026-03-01', end: '2026-03-31', status: 'Locked' },
  { id: '2026-02', label: 'February 2026', start: '2026-02-01', end: '2026-02-29', status: 'Locked' },
];

export const TEMPLATES: Template[] = [
  { id: 't1', name: 'NetSuite — Daily JE Export',       format: 'CSV',  schedule: 'Daily 6:00am',  last: '2026-04-27 06:00', owner: 'Jamie M.', runs: 412, columns: 13, grouping: 'leg' },
  { id: 't2', name: 'QuickBooks IIF — Weekly Revenue',  format: 'IIF',  schedule: 'Weekly Sun',     last: '2026-04-26 23:00', owner: 'Priya S.', runs: 87,  columns: 9,  grouping: 'grouped' },
  { id: 't3', name: 'Sage Intacct — Resident Receipts', format: 'XLSX', schedule: 'Daily 8:30am',  last: '2026-04-27 08:30', owner: 'Jamie M.', runs: 289, columns: 11, grouping: 'leg' },
  { id: 't4', name: 'Generic GL Export',                format: 'CSV',  schedule: 'On demand',     last: '2026-04-25 12:14', owner: 'Dana R.',  runs: 24,  columns: 8,  grouping: 'leg' },
  { id: 't5', name: 'Workday — Period Close',           format: 'JSON', schedule: 'Monthly EOM',   last: '2026-03-31 23:55', owner: 'Priya S.', runs: 12,  columns: 14, grouping: 'grouped' },
];

function pseudo(seed: number) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

function buildEntries(): JournalEntry[] {
  const rng = pseudo(7);
  return RAW_ENTRIES.map((r, i) => {
    const d = new Date(r.entryDate + 'T00:00:00');
    const period = r.entryDate.slice(0, 7);
    const isLocked = period <= '2026-03';
    const exportRoll = rng();
    const isExported = isLocked || exportRoll < 0.35;
    const status = isExported ? 'Exported' : 'Pending';

    const exportTimes = isExported ? 1 + Math.floor(rng() * 3) : 0;
    const lastExportDay = isExported
      ? new Date(d.getTime() + (1 + Math.floor(rng() * 4)) * 86400000)
      : null;
    const lastExportedAt = lastExportDay ? lastExportDay.toISOString().slice(0, 10) + ' 06:00' : null;
    const exportedBy = isExported ? USERS[Math.floor(rng() * (USERS.length - 1))] : null;

    const reconRoll = rng();
    const reconStatus = !isExported ? 'Unreconciled'
                      : reconRoll < 0.55 ? 'Matched'
                      : reconRoll < 0.75 ? 'Unreconciled'
                      : reconRoll < 0.90 ? 'Variance'
                      : 'Disputed';
    const matchAttempts = reconStatus === 'Unreconciled' ? Math.floor(rng() * 3) : 1 + Math.floor(rng() * 4);
    const reconciled = reconStatus === 'Matched' || reconStatus === 'Variance' || reconStatus === 'Disputed';
    const lastReconciled = reconciled
      ? new Date(d.getTime() + (5 + Math.floor(rng() * 6)) * 86400000).toISOString().slice(0, 10) + ' 09:30'
      : null;
    const reconciledBy = reconciled ? USERS[Math.floor(rng() * (USERS.length - 1))] : null;

    return {
      entryId:          r.id,
      guid:             r.guid,
      entryDate:        r.entryDate,
      date:             d,
      createdDate:      r.createdDate,
      updatedDate:      r.updatedDate,
      account:          r.accountId,
      action:           r.actionId,
      invoiceId:        r.invoiceId,
      paymentId:        r.paymentId,
      invoicePaymentId: r.invoicePaymentId,
      residentId:       r.residentId,
      lineDocumentId:   r.lineDocumentId,
      amount:           r.amount,
      community:        'Community 15070',
      communityId:      r.accountId,
      period,
      status:           status as 'Pending' | 'Exported',
      createdBy:        USERS[i % (USERS.length - 1)],
      exportTimes,
      lastExportedAt,
      exportedBy,
      template:         isExported ? 'NetSuite — Daily JE Export' : null,
      reconStatus:      reconStatus as JournalEntry['reconStatus'],
      matchAttempts,
      lastReconciled,
      reconciledBy,
      externalId:       null,
    };
  });
}

export const JOURNAL_ENTRIES: JournalEntry[] = buildEntries();

export const COLUMNS: ColDef[] = [
  { key: 'entryId',          label: 'Entry #',          type: 'text',   width: 80,  mono: true },
  { key: 'entryDate',        label: 'Entry date',       type: 'date',   width: 110 },
  { key: 'period',           label: 'Period',           type: 'select', width: 100, options: () => BILLING_PERIODS.map(p => p.id) },
  { key: 'account',          label: 'Account',          type: 'text',   width: 100, mono: true },
  { key: 'action',           label: 'Action',           type: 'number', width: 90,  num: true },
  { key: 'invoiceId',        label: 'Invoice #',        type: 'number', width: 100, num: true },
  { key: 'paymentId',        label: 'Payment #',        type: 'number', width: 100, num: true },
  { key: 'invoicePaymentId', label: 'Inv–Pay link #',   type: 'number', width: 110, num: true },
  { key: 'residentId',       label: 'Resident #',       type: 'number', width: 100, num: true },
  { key: 'lineDocumentId',   label: 'Document ref',     type: 'text',   width: 220, mono: true },
  { key: 'createdDate',      label: 'Created',          type: 'date',   width: 150 },
  { key: 'updatedDate',      label: 'Updated',          type: 'date',   width: 150 },
  { key: 'amount',           label: 'Amount',           type: 'number', width: 120, num: true },
  { key: 'guid',             label: 'GUID',             type: 'text',   width: 280, mono: true },
  { key: 'status',           label: 'Status',           type: 'select', width: 110, options: () => [...STATUSES] },
  { key: 'createdBy',        label: 'Created by',       type: 'select', width: 130, options: () => [...USERS] },
  { key: 'exportTimes',      label: 'Times exported',   type: 'number', width: 110, num: true },
  { key: 'lastExportedAt',   label: 'Last exported',    type: 'date',   width: 140 },
  { key: 'exportedBy',       label: 'Exported by',      type: 'select', width: 130, options: () => [...USERS] },
  { key: 'reconStatus',      label: 'Recon status',     type: 'select', width: 130, options: () => [...RECON_STATUSES] },
  { key: 'matchAttempts',    label: 'Match attempts',   type: 'number', width: 120, num: true },
  { key: 'lastReconciled',   label: 'Last reconciled',  type: 'date',   width: 140 },
  { key: 'reconciledBy',     label: 'Reconciled by',    type: 'select', width: 130, options: () => [...USERS] },
  { key: 'externalId',       label: 'External ID',      type: 'text',   width: 130, mono: true },
];

export function fmtMoney(n: number): string {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function groupEntries(legs: JournalEntry[]): JournalEntry[] {
  const buckets = new Map<string, { legs: JournalEntry[]; first: JournalEntry }>();
  const out: JournalEntry[] = [];
  legs.forEach(l => {
    if (l.lineDocumentId) {
      if (!buckets.has(l.lineDocumentId)) {
        buckets.set(l.lineDocumentId, { legs: [], first: l });
      }
      buckets.get(l.lineDocumentId)!.legs.push(l);
    } else {
      out.push(l);
    }
  });
  buckets.forEach(({ legs: grpLegs, first }) => {
    const totalAmount = grpLegs.reduce((s, x) => s + x.amount, 0);
    out.push({ ...first, amount: totalAmount });
  });
  return out;
}
