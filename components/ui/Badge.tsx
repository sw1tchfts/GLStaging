'use client';

import React from 'react';

type BadgeKind = 'neutral' | 'green' | 'amber' | 'blue' | 'red';

interface BadgeProps {
  children: React.ReactNode;
  kind?: BadgeKind;
  dot?: boolean;
}

export function Badge({ children, kind = 'neutral', dot }: BadgeProps) {
  return (
    <span className={`badge ${kind}`}>
      {dot && <span className="dot" />}
      {children}
    </span>
  );
}

const STATUS_MAP: Record<string, BadgeKind> = {
  'Pending': 'amber',
  'Exported': 'green',
  'Posted': 'blue',
  'Reversed': 'red',
  'Draft': 'neutral',
  'Unreconciled': 'neutral',
  'Matched': 'green',
  'Variance': 'amber',
  'Disputed': 'red',
};

export function StatusBadge({ status }: { status: string | null | undefined }) {
  if (!status) return null;
  return <Badge kind={STATUS_MAP[status] || 'neutral'} dot>{status}</Badge>;
}
