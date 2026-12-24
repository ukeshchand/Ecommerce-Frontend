import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { errorMessage } from '../utils/errors';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const push = useCallback((type, message, timeout = 5000) => {
    if (!message) return;
    const id = nextId.current++;
    setToasts((list) => [...list.filter((t) => t.message !== message).slice(-3), { id, type, message }]);
    if (timeout) setTimeout(() => dismiss(id), timeout);
  }, [dismiss]);

  const toast = useMemo(() => ({
    success: (message) => push('success', message),
    info: (message) => push('info', message),
    error: (errOrMessage, fallback) => push(
      'error',
      typeof errOrMessage === 'string' ? errOrMessage : errorMessage(errOrMessage, fallback),
      7000,
    ),
  }), [push]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-region" role="region" aria-label="Notifications" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`} role={t.type === 'error' ? 'alert' : 'status'}>
            <span>{t.message}</span>
            <button type="button" className="toast-close" aria-label="Dismiss notification" onClick={() => dismiss(t.id)}>×</button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// Context hook lives with its provider (standard pattern).
// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
