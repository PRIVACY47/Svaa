import { useEffect } from 'react';
import { useStore } from '../lib/store';

export function Toasts() {
  const toast = useStore((s) => s.toast);
  const clear = useStore((s) => s.clearToast);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(clear, toast.undo ? 10000 : 4000);
    return () => clearTimeout(timer);
  }, [toast, clear]);
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toast && (
        <div key={toast.id} className="toast aurora-bg">
          {toast.text}
          {toast.undo && <button type="button" className="toast-undo" onClick={() => { toast.undo!(); clear(); }}>Undo</button>}
        </div>
      )}
    </div>
  );
}
