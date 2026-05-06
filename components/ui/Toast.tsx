'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import Icon from './Icon';

interface ToastItem {
  id: string;
  msg: string;
  kind: 'success' | 'info' | 'error';
}

interface ToastCtxValue {
  push: (msg: string, kind?: ToastItem['kind']) => void;
}

const ToastCtx = createContext<ToastCtxValue>({ push: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const push = useCallback((msg: string, kind: ToastItem['kind'] = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts(t => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 2800);
  }, []);

  return (
    <ToastCtx.Provider value={{ push }}>
      {children}
      <div className="toast-wrap">
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.kind}`}>
            {t.kind === 'success' && <Icon name="checkCircle" size={14} />}
            {t.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
