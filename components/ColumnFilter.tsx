'use client';

import { useEffect, useRef, useState } from 'react';
import type { ColDef, ColFilterValue } from '@/lib/types';
import Checkbox from './ui/Checkbox';

interface ColumnFilterProps {
  col: ColDef;
  value: ColFilterValue | null;
  onChange: (v: ColFilterValue | null) => void;
  onClose: () => void;
}

export default function ColumnFilter({ col, value, onChange, onClose }: ColumnFilterProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(value?.text || '');
  const [min, setMin] = useState<string>(value?.min !== undefined ? String(value.min) : '');
  const [max, setMax] = useState<string>(value?.max !== undefined ? String(value.max) : '');
  const [from, setFrom] = useState(value?.from || '');
  const [to, setTo] = useState(value?.to || '');
  const [picks, setPicks] = useState<Set<string>>(new Set(value?.picks || []));
  const [search, setSearch] = useState('');

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [onClose]);

  const apply = () => {
    if (col.type === 'text')   onChange(text ? { text } : null);
    if (col.type === 'number') onChange((min !== '' || max !== '') ? { min, max } : null);
    if (col.type === 'date')   onChange((from || to) ? { from, to } : null);
    if (col.type === 'select') onChange(picks.size ? { picks: Array.from(picks) } : null);
    onClose();
  };
  const clear = () => { onChange(null); onClose(); };

  const opts = col.options ? col.options() : [];
  const filteredOpts = opts.filter(o => !search || o.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="colfilter-pop" ref={ref}>
      {col.type === 'text' && (
        <>
          <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>Contains</div>
          <input type="text" autoFocus placeholder={`Filter ${col.label}…`} value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && apply()} />
        </>
      )}
      {col.type === 'number' && (
        <>
          <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>Range</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <input type="number" placeholder="Min" value={min} onChange={e => setMin(e.target.value)} />
            <input type="number" placeholder="Max" value={max} onChange={e => setMax(e.target.value)} />
          </div>
        </>
      )}
      {col.type === 'date' && (
        <>
          <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>Range</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <input type="date" value={from} onChange={e => setFrom(e.target.value)} />
            <input type="date" value={to} onChange={e => setTo(e.target.value)} />
          </div>
        </>
      )}
      {col.type === 'select' && (
        <>
          <input type="text" placeholder="Search options…" value={search} onChange={e => setSearch(e.target.value)} />
          <div className="col-options">
            {filteredOpts.map(opt => (
              <label key={opt}>
                <Checkbox
                  checked={picks.has(opt)}
                  onChange={v => {
                    const s = new Set(picks);
                    v ? s.add(opt) : s.delete(opt);
                    setPicks(s);
                  }}
                />
                <span style={{ flex: 1 }}>{opt}</span>
              </label>
            ))}
          </div>
        </>
      )}
      <div className="colfilter-actions">
        <button className="btn btn-sm btn-ghost" onClick={clear} style={{ flex: 1 }}>Clear</button>
        <button className="btn btn-sm btn-primary" onClick={apply} style={{ flex: 1 }}>Apply</button>
      </div>
    </div>
  );
}
