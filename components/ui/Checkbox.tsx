'use client';

import Icon from './Icon';

interface CheckboxProps {
  checked: boolean;
  partial?: boolean;
  onChange?: (val: boolean) => void;
  onClick?: (e: React.MouseEvent) => void;
}

export default function Checkbox({ checked, partial, onChange, onClick }: CheckboxProps) {
  return (
    <span
      className={`cbx ${checked ? 'checked' : ''} ${partial ? 'partial' : ''}`}
      onClick={(e) => { e.stopPropagation(); onClick?.(e); onChange?.(!checked); }}
    >
      {checked && !partial && <Icon name="check" size={11} />}
      {partial && (
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      )}
    </span>
  );
}
