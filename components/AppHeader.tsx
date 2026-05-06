'use client';

import Icon from './ui/Icon';
import { COMMUNITIES } from '@/lib/data';

interface AppHeaderProps {
  community: string;
  onCommunity: (val: string) => void;
}

export default function AppHeader({ community, onCommunity }: AppHeaderProps) {
  return (
    <header className="header">
      <div className="header-logo">
        <div className="header-logo-mark">G</div>
        GL Staging
      </div>
      <div className="header-divider" />
      <div className="header-page">Journal Entry Export</div>
      <div className="header-spacer" />
      <div className="header-community">
        <Icon name="building" size={14} />
        <span className="header-community-prefix">Community:</span>
        <select value={community} onChange={e => onCommunity(e.target.value)}>
          {COMMUNITIES.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <Icon name="chevronDown" size={13} />
      </div>
      <div className="avatar">JM</div>
    </header>
  );
}
