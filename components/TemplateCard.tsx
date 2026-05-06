'use client';

import type { Template } from '@/lib/types';
import { Badge } from './ui/Badge';
import Icon from './ui/Icon';

interface TemplateCardProps {
  templates: Template[];
  templateId: string;
  setTemplateId: (id: string) => void;
  onManage: () => void;
  onNew: () => void;
}

export default function TemplateCard({ templates, templateId, setTemplateId, onManage, onNew }: TemplateCardProps) {
  const t = templates.find(x => x.id === templateId) || templates[0];
  return (
    <div className="tpl-card">
      <div className="tpl-icon"><Icon name="fileText" size={18} /></div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="tpl-name">{t.name}</div>
        <div className="tpl-meta">
          <Badge kind="neutral">{t.format}</Badge>
          <span className="tpl-meta-sep">·</span>
          <span>{t.schedule}</span>
          <span className="tpl-meta-sep">·</span>
          <span>{t.columns} columns</span>
          <span className="tpl-meta-sep">·</span>
          <span>Last run {t.last}</span>
        </div>
      </div>
      <div className="tpl-actions">
        <select className="tpl-switch" value={templateId} onChange={e => setTemplateId(e.target.value)}>
          {templates.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
        <button className="btn btn-sm" onClick={onManage}><Icon name="edit" size={12} /> Manage</button>
        <button className="btn btn-sm" onClick={onNew}><Icon name="plus" size={12} /> New</button>
      </div>
    </div>
  );
}
