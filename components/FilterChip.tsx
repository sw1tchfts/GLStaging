'use client';

import type { ColDef, ColFilterValue } from '@/lib/types';
import Icon from './ui/Icon';

interface FilterChipProps {
  col: ColDef;
  value: ColFilterValue;
  onClear: () => void;
}

export default function FilterChip({ col, value, onClear }: FilterChipProps) {
  let summary = '';
  if (value.text) summary = `"${value.text}"`;
  else if (value.min !== undefined || value.max !== undefined) summary = `${value.min || '…'} – ${value.max || '…'}`;
  else if (value.from || value.to) summary = `${value.from || '…'} → ${value.to || '…'}`;
  else if (value.picks) summary = value.picks.length === 1 ? value.picks[0] : `${value.picks.length} selected`;

  return (
    <span className="filter-pill active">
      <span className="label-key">{col.label}:</span>
      <span>{summary}</span>
      <span className="pill-x" onClick={onClear}><Icon name="x" size={10} /></span>
    </span>
  );
}
