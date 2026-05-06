'use client';

import { useMemo, useState } from 'react';
import type { ColFilterValue, JournalEntry, Template } from '@/lib/types';
import { BILLING_PERIODS, COLUMNS, JOURNAL_ENTRIES, TEMPLATES, fmtMoney } from '@/lib/data';
import AppHeader from './AppHeader';
import ColumnFilter from './ColumnFilter';
import FilterChip from './FilterChip';
import ReconcileMode from './ReconcileMode';
import TemplateCard from './TemplateCard';
import TemplatesModal from './TemplatesModal';
import { StatusBadge } from './ui/Badge';
import Checkbox from './ui/Checkbox';
import Icon from './ui/Icon';
import Modal from './ui/Modal';
import { ToastProvider } from './ui/Toast';

function JournalEntryExportInner() {
  const [mode, setMode] = useState<'export' | 'reconcile'>('export');
  const [community, setCommunity] = useState('all');
  const [period, setPeriod] = useState('2026-04');
  const [templates, setTemplates] = useState<Template[]>(TEMPLATES);
  const [templateId, setTemplateId] = useState('t1');
  const [showTemplates, setShowTemplates] = useState(false);
  const [showOnlyUnexported, setShowOnlyUnexported] = useState(true);
  const [colFilters, setColFilters] = useState<Record<string, ColFilterValue | null>>({});
  const [openColFilter, setOpenColFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<{ col: string; dir: 'asc' | 'desc' }>({ col: 'entryDate', dir: 'desc' });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showExport, setShowExport] = useState(false);
  const [exportStep, setExportStep] = useState<'preview' | 'running' | 'done'>('preview');
  const [exportProgress, setExportProgress] = useState(0);
  const [entries, setEntries] = useState<JournalEntry[]>(JOURNAL_ENTRIES);

  const filtered = useMemo(() => {
    let rows = entries;
    if (period) rows = rows.filter(r => r.period === period);
    if (community !== 'all') rows = rows.filter(r => r.communityId === community);
    if (showOnlyUnexported) rows = rows.filter(r => r.status === 'Pending');

    Object.entries(colFilters).forEach(([key, f]) => {
      if (!f) return;
      rows = rows.filter(r => {
        const v = (r as unknown as Record<string, unknown>)[key];
        if (f.text) return String(v ?? '').toLowerCase().includes(f.text.toLowerCase());
        if (f.min !== undefined || f.max !== undefined) {
          const n = Number(v);
          if (f.min !== '' && f.min !== undefined && n < Number(f.min)) return false;
          if (f.max !== '' && f.max !== undefined && n > Number(f.max)) return false;
          return true;
        }
        if (f.from || f.to) {
          const s = String(v ?? '');
          if (f.from && s < f.from) return false;
          if (f.to && s > f.to) return false;
          return true;
        }
        if (f.picks) return f.picks.includes(String(v ?? ''));
        return true;
      });
    });

    rows = [...rows].sort((a, b) => {
      const av = (a as unknown as Record<string, unknown>)[sortBy.col];
      const bv = (b as unknown as Record<string, unknown>)[sortBy.col];
      const cmp = typeof av === 'number' && typeof bv === 'number'
        ? av - bv
        : String(av ?? '').localeCompare(String(bv ?? ''));
      return sortBy.dir === 'asc' ? cmp : -cmp;
    });

    return rows;
  }, [entries, period, community, showOnlyUnexported, colFilters, sortBy]);

  const eligibleSelected = useMemo(
    () => filtered.filter(r => selected.has(r.entryId) && r.status === 'Pending'),
    [filtered, selected]
  );
  const totalAmount = eligibleSelected.reduce((s, r) => s + r.amount, 0);

  const allChecked = filtered.length > 0 && filtered.every(r => selected.has(r.entryId));
  const someChecked = filtered.some(r => selected.has(r.entryId));

  const toggleAll = () => {
    if (allChecked) setSelected(new Set());
    else setSelected(new Set(filtered.map(r => r.entryId)));
  };
  const toggle = (id: string) => {
    const s = new Set(selected);
    s.has(id) ? s.delete(id) : s.add(id);
    setSelected(s);
  };

  const headerSort = (key: string) => {
    if (sortBy.col === key) setSortBy({ col: key, dir: sortBy.dir === 'asc' ? 'desc' : 'asc' });
    else setSortBy({ col: key, dir: 'asc' });
  };

  const runExport = () => {
    setExportStep('running');
    setExportProgress(0);
    let p = 0;
    const iv = setInterval(() => {
      p += 7 + Math.random() * 14;
      if (p >= 100) {
        clearInterval(iv);
        setExportProgress(100);
        setTimeout(() => {
          const ids = eligibleSelected.map(r => r.entryId);
          setEntries(es => es.map(e =>
            ids.includes(e.entryId)
              ? { ...e, status: 'Exported', exportTimes: (e.exportTimes || 0) + 1, lastExportedAt: new Date().toISOString().slice(0, 16).replace('T', ' '), exportedBy: 'You', template: template.name }
              : e
          ));
          setExportStep('done');
        }, 300);
      } else {
        setExportProgress(p);
      }
    }, 110);
  };

  const closeExport = () => {
    setShowExport(false);
    setExportStep('preview');
    setExportProgress(0);
    if (exportStep === 'done') setSelected(new Set());
  };

  const periodObj = BILLING_PERIODS.find(p => p.id === period) || BILLING_PERIODS[0];
  const template = templates.find(t => t.id === templateId) || templates[0];
  const activeFilterCount = Object.values(colFilters).filter(Boolean).length;
  const pendingInView = filtered.filter(r => r.status === 'Pending');

  return (
    <>
      <AppHeader community={community} onCommunity={setCommunity} />
      <div className="page">
        <div className="page-header">
          <div>
            <h1 className="page-title">Journal Entry Export</h1>
          </div>
        </div>

        <div className="modeseg">
          <button className={mode === 'export' ? 'active' : ''} onClick={() => setMode('export')}>
            <Icon name="send" size={13} /> Export
          </button>
          <button className={mode === 'reconcile' ? 'active' : ''} onClick={() => setMode('reconcile')}>
            <Icon name="checkCircle" size={13} /> Reconcile
          </button>
        </div>

        {mode === 'reconcile' ? (
          <ReconcileMode
            entries={entries}
            setEntries={setEntries}
            period={period}
            periodObj={periodObj}
            community={community}
          />
        ) : (
          <>
            <TemplateCard
              templates={templates}
              templateId={templateId}
              setTemplateId={setTemplateId}
              onManage={() => setShowTemplates(true)}
              onNew={() => setShowTemplates(true)}
            />

            {/* Filter bar */}
            <div className="filterbar">
              <div className="row" style={{ gap: 8 }}>
                <Icon name="calendar" size={14} style={{ color: 'var(--text-3)' }} />
                <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-2)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Billing period</span>
                <select className="select" value={period} onChange={e => setPeriod(e.target.value)}>
                  {BILLING_PERIODS.map(p => (
                    <option key={p.id} value={p.id}>{p.label} — {p.status}</option>
                  ))}
                </select>
                {periodObj.status === 'Locked' && (
                  <span className="badge" style={{ background: 'var(--surface-3)', color: 'var(--text-2)' }}>
                    <span className="dot" />
                    Locked — {periodObj.start} to {periodObj.end}
                  </span>
                )}
              </div>
              <div style={{ width: 1, height: 22, background: 'var(--border)' }} />
              <label className="row" style={{ gap: 6, fontSize: 12.5, cursor: 'pointer' }}>
                <Checkbox checked={showOnlyUnexported} onChange={setShowOnlyUnexported} />
                Only entries not yet exported
              </label>
              <div className="spacer" />
              {activeFilterCount > 0 && (
                <button className="link-btn" onClick={() => setColFilters({})}>
                  Clear {activeFilterCount} filter{activeFilterCount > 1 ? 's' : ''}
                </button>
              )}
            </div>

            {/* Active filter chips */}
            {activeFilterCount > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                {Object.entries(colFilters).map(([key, val]) => {
                  if (!val) return null;
                  const col = COLUMNS.find(c => c.key === key);
                  if (!col) return null;
                  return (
                    <FilterChip
                      key={key}
                      col={col}
                      value={val}
                      onClear={() => setColFilters({ ...colFilters, [key]: null })}
                    />
                  );
                })}
              </div>
            )}

            {/* Selection bar */}
            {someChecked && (
              <div className="sel-bar">
                <span style={{ fontWeight: 600 }}>{selected.size} selected</span>
                <span style={{ color: 'var(--text-on-navy-2)' }}>· {fmtMoney(totalAmount)} eligible to export</span>
                {selected.size > eligibleSelected.length && (
                  <span style={{ color: 'var(--text-on-navy-2)', fontSize: 12 }}>
                    · {selected.size - eligibleSelected.length} already exported (will be skipped)
                  </span>
                )}
                <div style={{ flex: 1 }} />
                <button className="btn btn-sm btn-ghost" onClick={() => setSelected(new Set())}><Icon name="x" size={12} /> Clear</button>
                <button
                  className="btn btn-sm btn-primary"
                  onClick={() => { setShowExport(true); setExportStep('preview'); }}
                  disabled={eligibleSelected.length === 0}
                >
                  <Icon name="send" size={13} /> Export {eligibleSelected.length} {eligibleSelected.length === 1 ? 'entry' : 'entries'}
                </button>
              </div>
            )}

            {/* Table */}
            <div className="card" style={{ padding: 0, overflow: 'visible' }}>
              <div className="table-wrap" style={{ maxHeight: 'calc(100vh - 360px)', overflow: 'auto', position: 'relative' }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th className="checkbox-col">
                        <Checkbox checked={allChecked} partial={!allChecked && someChecked} onChange={toggleAll} />
                      </th>
                      {COLUMNS.map(c => {
                        const hasFilter = !!colFilters[c.key];
                        const sorted = sortBy.col === c.key;
                        return (
                          <th key={c.key} style={{ width: c.width }} className={c.num ? 'num' : ''}>
                            <div
                              className={`th-inner ${hasFilter ? 'has-filter' : ''}`}
                              onClick={() => headerSort(c.key)}
                              style={{ position: 'relative' }}
                            >
                              <span>{c.label}</span>
                              {sorted && <Icon name={sortBy.dir === 'asc' ? 'arrowUp' : 'arrowDown'} size={11} />}
                              <button
                                className="btn btn-icon btn-sm btn-ghost"
                                style={{ marginLeft: 'auto', padding: 0, width: 18, height: 18, color: hasFilter ? 'var(--blue)' : 'var(--text-4)' }}
                                onClick={e => { e.stopPropagation(); setOpenColFilter(openColFilter === c.key ? null : c.key); }}
                                title="Filter column"
                              >
                                <Icon name="filter" size={11} />
                              </button>
                              {hasFilter && <span className="th-filter-dot" />}
                              {openColFilter === c.key && (
                                <div style={{ position: 'absolute', top: '100%', right: 0, marginTop: 4 }}>
                                  <ColumnFilter
                                    col={c}
                                    value={colFilters[c.key] || null}
                                    onChange={v => setColFilters({ ...colFilters, [c.key]: v })}
                                    onClose={() => setOpenColFilter(null)}
                                  />
                                </div>
                              )}
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.slice(0, 60).map(r => (
                      <tr key={r.entryId} className={selected.has(r.entryId) ? 'selected' : ''} onClick={() => toggle(r.entryId)}>
                        <td className="checkbox-col"><Checkbox checked={selected.has(r.entryId)} onChange={() => toggle(r.entryId)} /></td>
                        <td className="mono" style={{ fontWeight: 600, color: 'var(--blue)' }}>{r.entryId}</td>
                        <td>{r.date.toLocaleDateString('en-US', { month: 'short', day: '2-digit' })}</td>
                        <td className="mono">{r.period}</td>
                        <td className="mono">{r.account}</td>
                        <td className="num">{r.action}</td>
                        <td className="num" style={{ color: r.invoiceId ? 'var(--text-1)' : 'var(--text-4)' }}>{r.invoiceId ?? '—'}</td>
                        <td className="num" style={{ color: r.paymentId ? 'var(--text-1)' : 'var(--text-4)' }}>{r.paymentId ?? '—'}</td>
                        <td className="num" style={{ color: r.invoicePaymentId ? 'var(--text-1)' : 'var(--text-4)' }}>{r.invoicePaymentId ?? '—'}</td>
                        <td className="num">{r.residentId ?? '—'}</td>
                        <td className="mono" style={{ fontSize: 11.5, color: 'var(--text-3)', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={r.lineDocumentId || ''}>
                          {r.lineDocumentId ? r.lineDocumentId.slice(0, 28) + '…' : '—'}
                        </td>
                        <td style={{ fontSize: 12, color: 'var(--text-3)' }}>{r.createdDate.replace('T', ' ').slice(0, 16)}</td>
                        <td style={{ fontSize: 12, color: 'var(--text-3)' }}>{r.updatedDate.replace('T', ' ').slice(0, 16)}</td>
                        <td className="num" style={{ fontWeight: 600 }}>{fmtMoney(r.amount)}</td>
                        <td className="mono" style={{ fontSize: 11, color: 'var(--text-4)', maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis' }} title={r.guid}>{r.guid}</td>
                        <td><StatusBadge status={r.status} /></td>
                        <td style={{ color: 'var(--text-3)', fontSize: 12.5 }}>{r.createdBy}</td>
                        <td className="num" style={{ color: r.exportTimes ? 'var(--text-1)' : 'var(--text-4)' }}>{r.exportTimes || '—'}</td>
                        <td style={{ color: 'var(--text-3)', fontSize: 12.5 }}>{r.lastExportedAt ? r.lastExportedAt.slice(5) : '—'}</td>
                        <td style={{ color: 'var(--text-3)', fontSize: 12.5 }}>{r.exportedBy || '—'}</td>
                        <td><StatusBadge status={r.reconStatus} /></td>
                        <td className="num" style={{ color: r.matchAttempts ? 'var(--text-1)' : 'var(--text-4)' }}>{r.matchAttempts || '—'}</td>
                        <td style={{ color: 'var(--text-3)', fontSize: 12.5 }}>{r.lastReconciled ? r.lastReconciled.slice(5) : '—'}</td>
                        <td style={{ color: 'var(--text-3)', fontSize: 12.5 }}>{r.reconciledBy || '—'}</td>
                        <td className="mono" style={{ fontSize: 12, color: r.externalId ? 'var(--text-1)' : 'var(--text-4)' }} title={r.externalId || ''}>{r.externalId || '—'}</td>
                      </tr>
                    ))}
                    {filtered.length === 0 && (
                      <tr>
                        <td colSpan={COLUMNS.length + 1} style={{ padding: 40, textAlign: 'center', color: 'var(--text-3)' }}>
                          No entries match your filters.{' '}
                          <button className="link-btn" onClick={() => setColFilters({})}>Clear filters</button>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="card-footer">
                <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>
                  Showing {Math.min(60, filtered.length)} of {filtered.length} entries · {entries.length} total in dataset
                </span>
                <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>
                  <Icon name="info" size={12} style={{ verticalAlign: 'middle' }} /> Click any column header to sort or filter.
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Sticky bottom bar */}
      {mode === 'export' && (
        <div className="stickybar">
          <div className="stickybar-inner">
            <div className="stickybar-stat">
              <span className="k">Period</span>
              <span className="v" style={{ fontSize: 14 }}>{periodObj?.label}</span>
            </div>
            <div className="stickybar-divider" />
            <div className="stickybar-stat">
              <span className="k">Template</span>
              <span className="v" style={{ fontSize: 14 }}>{template.name}</span>
            </div>
            <div className="stickybar-divider" />
            <div className="stickybar-stat">
              <span className="k">Eligible to export</span>
              <span className="v">{eligibleSelected.length || pendingInView.length}</span>
            </div>
            <div className="stickybar-stat">
              <span className="k">Total amount</span>
              <span className="v">{fmtMoney(totalAmount || pendingInView.reduce((s, r) => s + r.amount, 0))}</span>
            </div>
            <div style={{ flex: 1 }} />
            <button className="btn"><Icon name="eye" size={13} /> Preview file</button>
            <button
              className="btn btn-primary"
              onClick={() => {
                if (selected.size === 0) {
                  setSelected(new Set(pendingInView.map(r => r.entryId)));
                }
                setShowExport(true);
                setExportStep('preview');
              }}
              disabled={pendingInView.length === 0}
            >
              <Icon name="send" size={13} /> Run export
            </button>
          </div>
        </div>
      )}

      <TemplatesModal
        open={showTemplates}
        onClose={() => setShowTemplates(false)}
        templates={templates}
        setTemplates={setTemplates}
      />

      {/* Export modal */}
      <Modal
        open={showExport}
        large
        title={
          exportStep === 'preview'
            ? `Export ${eligibleSelected.length || pendingInView.length} journal entries`
            : exportStep === 'running'
            ? 'Generating export…'
            : 'Export complete'
        }
        subtitle={
          exportStep === 'preview'
            ? `${template.name} · ${periodObj.label}`
            : exportStep === 'running'
            ? `Sending to ${template.name}`
            : 'Selected entries are now marked as Exported.'
        }
        onClose={closeExport}
        footer={
          exportStep === 'preview' ? (
            <>
              <button className="btn" onClick={closeExport}>Cancel</button>
              <button className="btn btn-primary" onClick={runExport} disabled={eligibleSelected.length === 0}>
                <Icon name="send" size={13} /> Send {eligibleSelected.length} {eligibleSelected.length === 1 ? 'entry' : 'entries'} & mark exported
              </button>
            </>
          ) : exportStep === 'done' ? (
            <>
              <button className="btn" onClick={closeExport}>Close</button>
              <button className="btn btn-primary"><Icon name="download" size={13} /> Download file</button>
            </>
          ) : undefined
        }
      >
        {exportStep === 'preview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="grid-2">
              <div style={{ background: 'var(--surface-2)', padding: 12, borderRadius: 6, border: '1px solid var(--border)' }}>
                <div className="field-label" style={{ marginBottom: 4 }}>Template</div>
                <div style={{ fontWeight: 600 }}>{template.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{template.format} · {template.columns} columns</div>
              </div>
              <div style={{ background: 'var(--surface-2)', padding: 12, borderRadius: 6, border: '1px solid var(--border)' }}>
                <div className="field-label" style={{ marginBottom: 4 }}>Billing period</div>
                <div style={{ fontWeight: 600 }}>{periodObj.label}</div>
                <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{periodObj.start} → {periodObj.end} · {periodObj.status}</div>
              </div>
            </div>
            <div>
              <div className="field-label">Entries to send ({eligibleSelected.length})</div>
              <div style={{ maxHeight: 280, overflow: 'auto', border: '1px solid var(--border)', borderRadius: 6 }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th><div className="th-inner">JE #</div></th>
                      <th><div className="th-inner">Date</div></th>
                      <th><div className="th-inner">Community</div></th>
                      <th><div className="th-inner num">Amount</div></th>
                    </tr>
                  </thead>
                  <tbody>
                    {eligibleSelected.slice(0, 40).map(r => (
                      <tr key={r.entryId}>
                        <td className="mono" style={{ color: 'var(--blue)', fontWeight: 600 }}>{r.entryId}</td>
                        <td>{r.date.toLocaleDateString('en-US', { month: 'short', day: '2-digit' })}</td>
                        <td style={{ fontSize: 12.5 }}>{r.community}</td>
                        <td className="num">{fmtMoney(r.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div style={{ background: 'var(--blue-bg)', color: 'var(--blue)', padding: 10, borderRadius: 6, fontSize: 12.5, display: 'flex', gap: 8 }}>
              <Icon name="info" size={14} style={{ marginTop: 1, flexShrink: 0 }} />
              <div>
                On success, all {eligibleSelected.length} entries will be marked <strong>Exported</strong> and skipped on future runs of this template.
                Total: <strong>{fmtMoney(totalAmount)}</strong>.
              </div>
            </div>
          </div>
        )}
        {exportStep === 'running' && (
          <div style={{ padding: '24px 8px', textAlign: 'center' }}>
            <Icon name="send" size={28} style={{ color: 'var(--accent-dark)' }} />
            <div style={{ fontWeight: 600, marginTop: 10 }}>Generating {template.format} file…</div>
            <div className="progress"><div className="progress-bar" style={{ width: `${exportProgress}%` }} /></div>
            <div style={{ fontSize: 12, color: 'var(--text-3)', fontFamily: 'var(--font-mono)' }}>{Math.round(exportProgress)}%</div>
          </div>
        )}
        {exportStep === 'done' && (
          <div style={{ padding: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--green-bg)', color: 'var(--green)', display: 'grid', placeItems: 'center' }}>
                <Icon name="checkCircle" size={22} />
              </div>
              <div>
                <div style={{ fontWeight: 600, fontSize: 15 }}>{eligibleSelected.length} entries exported · {fmtMoney(totalAmount)}</div>
                <div style={{ fontSize: 12.5, color: 'var(--text-3)' }}>Marked as Exported in the ledger.</div>
              </div>
            </div>
            <div style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 6, padding: 12 }}>
              {[
                ['Run ID', <span className="mono" key="run">EX-{Math.floor(Math.random() * 9000 + 1000)}</span>],
                ['Output file', <span className="mono" key="file">je_export_{periodObj.id}.{template.format.toLowerCase()}</span>],
                ['Template', <span key="tpl">{template.name}</span>],
              ].map(([label, value]) => (
                <div key={String(label)} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                  <span style={{ color: 'var(--text-3)' }}>{label}</span>
                  {value}
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

export default function JournalEntryExport() {
  return (
    <ToastProvider>
      <JournalEntryExportInner />
    </ToastProvider>
  );
}
