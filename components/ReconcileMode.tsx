'use client';

import { useMemo, useState } from 'react';
import type { BillingPeriod, ExternalRow, JournalEntry, MatchRow } from '@/lib/types';
import { fmtMoney } from '@/lib/data';
import { StatusBadge } from './ui/Badge';
import Checkbox from './ui/Checkbox';
import Icon from './ui/Icon';
import { useToast } from './ui/Toast';

interface ReconcileModeProps {
  entries: JournalEntry[];
  setEntries: (fn: (prev: JournalEntry[]) => JournalEntry[]) => void;
  period: string;
  periodObj: BillingPeriod;
  community: string;
}

export default function ReconcileMode({ entries, setEntries, period, periodObj, community }: ReconcileModeProps) {
  const toast = useToast();
  const [importedRows, setImportedRows] = useState<ExternalRow[] | null>(null);
  const [importing, setImporting] = useState(false);
  const [filterStatus, setFilterStatus] = useState<'all' | 'matched' | 'variance' | 'unmatched'>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const targetEntries = useMemo(() =>
    entries.filter(e =>
      e.period === period &&
      (community === 'all' || e.communityId === community) &&
      e.status === 'Exported'
    ),
  [entries, period, community]);

  const simulateImport = () => {
    setImporting(true);
    setTimeout(() => {
      const rows: ExternalRow[] = targetEntries.map((e, i) => {
        const roll = (i * 37 + 13) % 100;
        if (roll < 12) return null;
        const varianceRoll = roll % 17;
        const hasVariance = varianceRoll < 3;
        return {
          extId: 'EXT-' + (5000 + i),
          extDate: e.entryDate,
          extAmount: hasVariance
            ? +(e.amount + (varianceRoll === 0 ? 12.50 : varianceRoll === 1 ? -8.25 : 25.00)).toFixed(2)
            : e.amount,
          extMemo: `Resident #${e.residentId || '—'}`,
          extDebit: e.account,
          extCredit: e.account,
          jeId: e.entryId,
          variance: hasVariance,
        };
      }).filter(Boolean) as ExternalRow[];
      rows.push({ extId: 'EXT-9001', extDate: periodObj.end, extAmount: 1450.00, extMemo: 'Unknown adjustment', extDebit: '4000', extCredit: '1100', jeId: null, variance: false });
      rows.push({ extId: 'EXT-9002', extDate: periodObj.end, extAmount: 320.00, extMemo: 'External-only entry', extDebit: '6200', extCredit: '1100', jeId: null, variance: false });
      setImportedRows(rows);
      setImporting(false);
      toast.push(`Imported ${rows.length} rows from external GL`);
    }, 900);
  };

  const matchList = useMemo((): MatchRow[] => {
    if (!importedRows) return [];
    const byJeId = new Map(importedRows.filter(r => r.jeId).map(r => [r.jeId!, r]));
    const matched: MatchRow[] = targetEntries.map(je => {
      const ext = byJeId.get(je.entryId) || null;
      const kind = !ext ? 'unmatched' : ext.variance ? 'variance' : 'matched';
      return { kind, je, ext };
    });
    const orphans: MatchRow[] = importedRows.filter(r => !r.jeId).map(r => ({ kind: 'orphan', je: null, ext: r }));
    return [...matched, ...orphans];
  }, [importedRows, targetEntries]);

  const filteredMatches = matchList.filter(m => {
    if (filterStatus === 'all') return true;
    if (filterStatus === 'matched') return m.kind === 'matched';
    if (filterStatus === 'variance') return m.kind === 'variance';
    if (filterStatus === 'unmatched') return m.kind === 'unmatched' || m.kind === 'orphan';
    return true;
  });

  const counts = {
    matched: matchList.filter(m => m.kind === 'matched').length,
    variance: matchList.filter(m => m.kind === 'variance').length,
    unmatched: matchList.filter(m => m.kind === 'unmatched' || m.kind === 'orphan').length,
  };

  const acceptKey = (m: MatchRow) => m.je ? m.je.entryId : m.ext!.extId;
  const toggleSel = (m: MatchRow) => {
    const k = acceptKey(m);
    const next = new Set(selected);
    next.has(k) ? next.delete(k) : next.add(k);
    setSelected(next);
  };

  const acceptSelected = () => {
    const ids = new Set<string>();
    matchList.forEach(m => {
      if (!m.je) return;
      if (selected.has(acceptKey(m)) && (m.kind === 'matched' || m.kind === 'variance')) {
        ids.add(m.je.entryId);
      }
    });
    if (ids.size === 0) { toast.push('No matchable rows selected'); return; }
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    setEntries(es => es.map(e => {
      if (!ids.has(e.entryId)) return e;
      const m = matchList.find(x => x.je && x.je.entryId === e.entryId);
      return {
        ...e,
        externalId: m?.ext?.extId,
        reconStatus: m?.kind === 'variance' ? 'Variance' : 'Matched',
        matchAttempts: (e.matchAttempts || 0) + 1,
        lastReconciled: now,
        reconciledBy: 'You',
      };
    }));
    setSelected(new Set());
    toast.push(`Reconciled ${ids.size} entries`);
  };

  if (!importedRows) {
    return (
      <div className="card" style={{ padding: 0 }}>
        <div style={{ padding: 24 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 20 }}>
            <div style={{ width: 40, height: 40, borderRadius: 8, background: 'var(--blue-bg)', color: 'var(--blue)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
              <Icon name="upload" size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>Import external GL to reconcile</div>
              <div style={{ fontSize: 13, color: 'var(--text-3)', lineHeight: 1.5 }}>
                Upload a file from your GL system (NetSuite, Sage Intacct, QuickBooks) and we'll match each row back to the journal entries you exported. Matches are confirmed by JE #, date, and amount.
              </div>
            </div>
          </div>

          <div className="dropzone" onClick={simulateImport}>
            {importing ? (
              <>
                <Icon name="upload" size={28} style={{ color: 'var(--blue)' }} />
                <div style={{ fontWeight: 600, marginTop: 10 }}>Reading external GL file…</div>
                <div className="progress" style={{ maxWidth: 280, margin: '12px auto 0' }}>
                  <div className="progress-bar" style={{ width: '60%' }} />
                </div>
              </>
            ) : (
              <>
                <Icon name="upload" size={28} style={{ color: 'var(--text-3)' }} />
                <div style={{ fontWeight: 600, marginTop: 10 }}>Drop a CSV / XLSX / IIF here</div>
                <div style={{ fontSize: 12.5, color: 'var(--text-3)', marginTop: 4 }}>
                  or click to choose a file · We'll match against {targetEntries.length} exported entries in {periodObj.label}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-4)', marginTop: 8, fontFamily: 'var(--font-mono)' }}>
                  Reads: External ID · Date · Amount · JE # · Memo · Account
                </div>
                <button className="btn btn-primary" style={{ marginTop: 14 }}>
                  <Icon name="upload" size={13} /> Choose file
                </button>
              </>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginTop: 20 }}>
            {[
              { step: '1. Import', desc: 'Upload the file your accounting system exports back.' },
              { step: '2. Review matches', desc: 'See matched, variances, and unmatched rows side by side.' },
              { step: '3. Accept', desc: 'Confirm matches — entries are stamped with reconciler + date.' },
            ].map(({ step, desc }) => (
              <div key={step} style={{ padding: 12, background: 'var(--surface-2)', borderRadius: 6, border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>{step}</div>
                <div style={{ fontSize: 12.5 }}>{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="filterbar" style={{ marginBottom: 0 }}>
        <div className="row" style={{ gap: 8 }}>
          <Icon name="checkCircle" size={14} style={{ color: 'var(--green)' }} />
          <span style={{ fontSize: 13, fontWeight: 500 }}>External GL imported</span>
          <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>· {importedRows.length} rows · {periodObj.label}</span>
        </div>
        <div className="spacer" />
        <button className="link-btn" onClick={() => { setImportedRows(null); setSelected(new Set()); }}>Re-import</button>
      </div>

      <div className="modeseg" style={{ marginBottom: 0 }}>
        {[
          { key: 'all', label: 'All', count: matchList.length },
          { key: 'matched', label: 'Matched', count: counts.matched, icon: 'checkCircle' },
          { key: 'variance', label: 'Variance', count: counts.variance, icon: 'alertTriangle' },
          { key: 'unmatched', label: 'Unmatched', count: counts.unmatched, icon: 'x' },
        ].map(({ key, label, count, icon }) => (
          <button key={key} className={filterStatus === key ? 'active' : ''} onClick={() => setFilterStatus(key as typeof filterStatus)}>
            {icon && <Icon name={icon} size={12} />} {label} <span className="count">{count}</span>
          </button>
        ))}
      </div>

      {selected.size > 0 && (
        <div className="sel-bar">
          <span style={{ fontWeight: 600 }}>{selected.size} selected</span>
          <div style={{ flex: 1 }} />
          <button className="btn btn-sm btn-ghost" onClick={() => setSelected(new Set())}><Icon name="x" size={12} /> Clear</button>
          <button className="btn btn-sm btn-primary" onClick={acceptSelected}>
            <Icon name="checkCircle" size={13} /> Accept {selected.size} match{selected.size === 1 ? '' : 'es'}
          </button>
        </div>
      )}

      <div className="card" style={{ padding: 0 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '40px 1fr 60px 1fr 140px 110px', padding: '10px 14px', background: 'var(--surface-2)', borderBottom: '1px solid var(--border)', fontSize: 11, fontWeight: 600, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          <div></div>
          <div>Internal journal entry</div>
          <div style={{ textAlign: 'center' }}>Match</div>
          <div>External GL row</div>
          <div style={{ textAlign: 'right' }}>Δ Amount</div>
          <div style={{ textAlign: 'right' }}>Action</div>
        </div>
        {filteredMatches.map((m, i) => {
          const k = acceptKey(m);
          const isSel = selected.has(k);
          const arrowClass = m.kind === 'matched' ? 'matched' : m.kind === 'variance' ? 'variance' : 'unmatched';
          const arrowIcon = m.kind === 'matched' ? 'checkCircle' : m.kind === 'variance' ? 'alertTriangle' : 'x';
          const delta = m.je && m.ext ? m.ext.extAmount - m.je.amount : null;
          const isClickable = m.kind === 'matched' || m.kind === 'variance';
          return (
            <div
              key={k + '-' + i}
              style={{ display: 'grid', gridTemplateColumns: '40px 1fr 60px 1fr 140px 110px', padding: '12px 14px', borderBottom: '1px solid var(--border-subtle)', alignItems: 'center', background: isSel ? 'var(--blue-bg)' : 'transparent', cursor: isClickable ? 'pointer' : 'default' }}
              onClick={() => { if (isClickable) toggleSel(m); }}
            >
              <div>
                {isClickable && <Checkbox checked={isSel} onChange={() => toggleSel(m)} />}
              </div>
              <div>
                {m.je ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="mono" style={{ color: 'var(--blue)', fontWeight: 600, fontSize: 13 }}>{m.je.entryId}</span>
                      <span style={{ fontSize: 12, color: 'var(--text-3)' }}>{m.je.date.toLocaleDateString('en-US', { month: 'short', day: '2-digit' })}</span>
                      <span style={{ fontWeight: 600, fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>{fmtMoney(m.je.amount)}</span>
                      {m.je.externalId && (
                        <span className="mono" style={{ fontSize: 11, color: 'var(--text-3)', background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 3, padding: '1px 5px' }} title="Previously linked external ID">
                          ↳ {m.je.externalId}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>Resident #{m.je.residentId || '—'} · Account {m.je.account} · Action {m.je.action}</div>
                  </>
                ) : (
                  <div style={{ fontSize: 12.5, color: 'var(--text-4)', fontStyle: 'italic' }}>No internal entry</div>
                )}
              </div>
              <div style={{ display: 'grid', placeItems: 'center' }}>
                <div className={`match-arrow ${arrowClass}`} title={m.kind}>
                  <Icon name={arrowIcon} size={12} />
                </div>
              </div>
              <div>
                {m.ext ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="mono" style={{ color: 'var(--text-2)', fontWeight: 600, fontSize: 13 }}>{m.ext.extId}</span>
                      <span style={{ fontSize: 12, color: 'var(--text-3)' }}>{m.ext.extDate.slice(5)}</span>
                      <span style={{ fontWeight: 600, fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>{fmtMoney(m.ext.extAmount)}</span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>{m.ext.extMemo} · Account {m.ext.extDebit}</div>
                  </>
                ) : (
                  <div style={{ fontSize: 12.5, color: 'var(--text-4)', fontStyle: 'italic' }}>Not present in external GL</div>
                )}
              </div>
              <div style={{ textAlign: 'right' }}>
                {delta !== null && delta !== 0 ? (
                  <span style={{ color: 'var(--amber)', fontWeight: 600, fontVariantNumeric: 'tabular-nums', fontSize: 13 }}>
                    {delta > 0 ? '+' : ''}{fmtMoney(delta)}
                  </span>
                ) : delta === 0 ? (
                  <span style={{ color: 'var(--green)', fontSize: 12.5 }}>Match</span>
                ) : (
                  <span style={{ color: 'var(--text-4)' }}>—</span>
                )}
              </div>
              <div style={{ textAlign: 'right' }} onClick={e => e.stopPropagation()}>
                {m.kind === 'unmatched' && m.je && (
                  <button className="btn btn-sm" onClick={() => toast.push(`Searching for ${m.je!.entryId} in external GL…`)}>Find match</button>
                )}
                {m.kind === 'orphan' && (
                  <button className="btn btn-sm" onClick={() => toast.push('Create JE from external row — coming soon')}>Create JE</button>
                )}
                {isClickable && (
                  <button className="btn btn-sm btn-ghost" onClick={() => toast.push(`Viewing details for ${m.je!.entryId}`)}>View</button>
                )}
              </div>
            </div>
          );
        })}
        {filteredMatches.length === 0 && (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-3)' }}>No rows in this view.</div>
        )}
      </div>
    </div>
  );
}
