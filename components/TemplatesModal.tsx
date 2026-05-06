'use client';

import { useState } from 'react';
import type { ColFilterValue, Template } from '@/lib/types';
import { COLUMNS } from '@/lib/data';
import { Badge } from './ui/Badge';
import Checkbox from './ui/Checkbox';
import Icon from './ui/Icon';
import Modal from './ui/Modal';

interface TemplatesModalProps {
  open: boolean;
  onClose: () => void;
  templates: Template[];
  setTemplates: (fn: (prev: Template[]) => Template[]) => void;
}

type EditingTemplate = Template & {
  onlyUnexported: boolean;
  includedCols: string[];
  tplFilters: Record<string, ColFilterValue | null>;
};

export default function TemplatesModal({ open, onClose, templates, setTemplates }: TemplatesModalProps) {
  const [editing, setEditing] = useState<EditingTemplate | null>(null);

  if (!open) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      large
      title="Manage report templates"
      subtitle="Edit, duplicate, or delete the templates that define what gets exported."
      footer={
        <>
          <button className="btn" onClick={onClose}>Done</button>
          <button
            className="btn btn-primary"
            onClick={() => setEditing({
              id: '',
              name: '',
              format: 'CSV',
              schedule: 'On demand',
              last: '—',
              owner: 'You',
              runs: 0,
              columns: COLUMNS.length,
              grouping: 'leg',
              onlyUnexported: true,
              includedCols: COLUMNS.map(c => c.key),
              tplFilters: {},
            })}
          >
            <Icon name="plus" size={13} /> New template
          </button>
        </>
      }
    >
      {!editing && (
        <table className="table">
          <thead>
            <tr>
              <th><div className="th-inner">Name</div></th>
              <th><div className="th-inner">Format</div></th>
              <th><div className="th-inner">Schedule</div></th>
              <th><div className="th-inner">Owner</div></th>
              <th><div className="th-inner num">Runs</div></th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {templates.map(t => (
              <tr key={t.id}>
                <td style={{ fontWeight: 500 }}>{t.name}</td>
                <td><Badge kind="neutral">{t.format}</Badge></td>
                <td>{t.schedule}</td>
                <td style={{ color: 'var(--text-3)' }}>{t.owner}</td>
                <td className="num">{t.runs}</td>
                <td style={{ textAlign: 'right' }}>
                  <button className="btn btn-sm btn-ghost" onClick={() => setEditing({
                    ...t,
                    onlyUnexported: t.onlyUnexported ?? true,
                    includedCols: t.includedCols || COLUMNS.map(c => c.key),
                    tplFilters: t.tplFilters || {},
                  })}>
                    <Icon name="edit" size={12} />
                  </button>
                  <button className="btn btn-sm btn-ghost" onClick={() =>
                    setTemplates(ts => [...ts, { ...t, id: 't' + Date.now(), name: t.name + ' (copy)', runs: 0, last: '—' }])
                  }>
                    <Icon name="copy" size={12} />
                  </button>
                  <button className="btn btn-sm btn-ghost" onClick={() =>
                    setTemplates(ts => ts.filter(x => x.id !== t.id))
                  }>
                    <Icon name="trash" size={12} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {editing && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label className="field-label">Template name</label>
            <input
              className="input"
              style={{ width: '100%' }}
              value={editing.name}
              onChange={e => setEditing({ ...editing, name: e.target.value })}
            />
          </div>
          <div className="grid-2">
            <div>
              <label className="field-label">Format</label>
              <select className="select" style={{ width: '100%' }} value={editing.format}
                onChange={e => setEditing({ ...editing, format: e.target.value })}>
                <option>CSV</option><option>XLSX</option><option>IIF</option><option>JSON</option><option>XML</option>
              </select>
            </div>
            <div>
              <label className="field-label">Schedule</label>
              <select className="select" style={{ width: '100%' }} value={editing.schedule}
                onChange={e => setEditing({ ...editing, schedule: e.target.value })}>
                <option>On demand</option><option>Daily 6:00am</option><option>Daily 8:30am</option><option>Weekly Sun</option><option>Monthly EOM</option>
              </select>
            </div>
          </div>
          <div>
            <label className="field-label">Scope</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 10, border: '1px solid var(--border)', borderRadius: 6, background: 'var(--surface-2)', cursor: 'pointer' }}>
              <Checkbox checked={!!editing.onlyUnexported} onChange={v => setEditing({ ...editing, onlyUnexported: v })} />
              <div>
                <div style={{ fontSize: 13, fontWeight: 500 }}>Only entries not yet exported</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-3)' }}>Skips entries already marked Exported when this template runs.</div>
              </div>
            </label>
          </div>

          <div>
            <label className="field-label">Columns included &amp; per-column filters</label>
            <div style={{ border: '1px solid var(--border)', borderRadius: 6, background: 'var(--surface-2)', overflow: 'hidden' }}>
              {COLUMNS.map(c => {
                const included = editing.includedCols.includes(c.key);
                const filt = editing.tplFilters[c.key];
                return (
                  <div key={c.key} style={{ display: 'grid', gridTemplateColumns: '24px 160px 1fr', alignItems: 'center', gap: 10, padding: '8px 10px', borderBottom: '1px solid var(--border-subtle)', background: 'var(--surface)' }}>
                    <Checkbox checked={included} onChange={v => {
                      const next = v ? [...editing.includedCols, c.key] : editing.includedCols.filter(k => k !== c.key);
                      const nextFilters = { ...editing.tplFilters };
                      if (!v) delete nextFilters[c.key];
                      setEditing({ ...editing, includedCols: next, tplFilters: nextFilters });
                    }} />
                    <div style={{ fontSize: 12.5, fontWeight: 500, opacity: included ? 1 : 0.5 }}>{c.label}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, opacity: included ? 1 : 0.4 }}>
                      {c.type === 'text' && (
                        <input className="input" style={{ flex: 1, height: 28, fontSize: 12.5 }}
                          placeholder={`Filter by ${c.label}…`}
                          value={filt?.text || ''}
                          disabled={!included}
                          onChange={e => setEditing({ ...editing, tplFilters: { ...editing.tplFilters, [c.key]: e.target.value ? { text: e.target.value } : null } })}
                        />
                      )}
                      {c.type === 'number' && (
                        <>
                          <input className="input" style={{ width: 100, height: 28, fontSize: 12.5 }} placeholder="Min" type="number" disabled={!included}
                            value={filt?.min ?? ''}
                            onChange={e => setEditing({ ...editing, tplFilters: { ...editing.tplFilters, [c.key]: { ...(editing.tplFilters[c.key] || {}), min: e.target.value } } })}
                          />
                          <span style={{ color: 'var(--text-4)' }}>–</span>
                          <input className="input" style={{ width: 100, height: 28, fontSize: 12.5 }} placeholder="Max" type="number" disabled={!included}
                            value={filt?.max ?? ''}
                            onChange={e => setEditing({ ...editing, tplFilters: { ...editing.tplFilters, [c.key]: { ...(editing.tplFilters[c.key] || {}), max: e.target.value } } })}
                          />
                        </>
                      )}
                      {c.type === 'date' && (
                        <>
                          <input className="input" style={{ width: 140, height: 28, fontSize: 12.5 }} type="date" disabled={!included}
                            value={filt?.from || ''}
                            onChange={e => setEditing({ ...editing, tplFilters: { ...editing.tplFilters, [c.key]: { ...(editing.tplFilters[c.key] || {}), from: e.target.value } } })}
                          />
                          <span style={{ color: 'var(--text-4)' }}>→</span>
                          <input className="input" style={{ width: 140, height: 28, fontSize: 12.5 }} type="date" disabled={!included}
                            value={filt?.to || ''}
                            onChange={e => setEditing({ ...editing, tplFilters: { ...editing.tplFilters, [c.key]: { ...(editing.tplFilters[c.key] || {}), to: e.target.value } } })}
                          />
                        </>
                      )}
                      {c.type === 'select' && (
                        <select className="select" style={{ flex: 1, height: 28, fontSize: 12.5 }} disabled={!included}
                          value={filt?.picks?.[0] || ''}
                          onChange={e => setEditing({ ...editing, tplFilters: { ...editing.tplFilters, [c.key]: e.target.value ? { picks: [e.target.value] } : null } })}>
                          <option value="">Any value</option>
                          {(c.options?.() || []).map(o => <option key={o} value={o}>{o}</option>)}
                        </select>
                      )}
                      {filt && (
                        <button className="btn btn-sm btn-ghost" style={{ height: 26, padding: '0 6px' }} onClick={() => {
                          const nf = { ...editing.tplFilters };
                          delete nf[c.key];
                          setEditing({ ...editing, tplFilters: nf });
                        }}>
                          <Icon name="x" size={11} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-3)', marginTop: 6 }}>
              {editing.includedCols.length} of {COLUMNS.length} columns included · {Object.values(editing.tplFilters).filter(Boolean).length} active filter{Object.values(editing.tplFilters).filter(Boolean).length === 1 ? '' : 's'}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
            <button className="btn" onClick={() => setEditing(null)}>Cancel</button>
            <button className="btn btn-primary" onClick={() => {
              const payload: Template = { ...editing, columns: editing.includedCols.length };
              if (editing.id) {
                setTemplates(ts => ts.map(t => t.id === editing.id ? payload : t));
              } else {
                setTemplates(ts => [...ts, { ...payload, id: 't' + Date.now() }]);
              }
              setEditing(null);
            }}>
              Save template
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
