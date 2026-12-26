import { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import {
  applyServiceWorkerUpdate,
  dismissUpdateToast,
  subscribeSwUpdate,
} from '../../utils/swUpdate';

export function UpdateToast() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    return subscribeSwUpdate(setVisible);
  }, []);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="update-toast"
      className="sxn-os-chrome fixed left-1/2 -translate-x-1/2 z-[60] max-w-[calc(100vw-24px)]"
      style={{ bottom: 'calc(92px + var(--sxn-safe-bottom))' }}
    >
      <div className="sxn-glass-strong flex items-center gap-1.5 rounded-full pl-2 pr-1.5 py-1.5 border border-cyan-200/40 shadow-[0_14px_38px_rgba(2,6,23,0.68)]">
        <button
          type="button"
          data-testid="update-toast-apply"
          onClick={applyServiceWorkerUpdate}
          className="sxn-pressable inline-flex items-center gap-2 min-h-[36px] px-3 rounded-full text-xs font-semibold text-white hover:bg-white/12"
        >
          <span
            className="w-2 h-2 rounded-full bg-emerald-300 shadow-[0_0_8px_#6ee7b7] shrink-0"
            aria-hidden="true"
          />
          <RefreshCw className="w-3.5 h-3.5 text-cyan-200 shrink-0" aria-hidden="true" />
          <span className="truncate">มีเวอร์ชันใหม่ — แตะเพื่ออัปเดต</span>
        </button>

        <button
          type="button"
          data-testid="update-toast-dismiss"
          aria-label="ปิดการแจ้งเตือนอัปเดต"
          onClick={dismissUpdateToast}
          className="sxn-pressable w-8 h-8 rounded-full flex items-center justify-center text-slate-200/80 hover:text-white hover:bg-white/14 shrink-0"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
