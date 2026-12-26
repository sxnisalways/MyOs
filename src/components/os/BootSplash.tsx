import { useEffect, useState } from 'react';
import { BOOT_SPLASH_SESSION_KEY } from '../../constants/osConstants';
import { useOSStore } from '../../store/useOSStore';

function shouldShowBootSplash(ecoMode: boolean): boolean {
  if (ecoMode) return false;
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    if (window.sessionStorage.getItem(BOOT_SPLASH_SESSION_KEY) === '1') {
      return false;
    }
  } catch {
    return false;
  }
  return true;
}

export function BootSplash() {
  const { ecoMode } = useOSStore();
  const [visible, setVisible] = useState<boolean>(() => shouldShowBootSplash(ecoMode));
  const [fading, setFading] = useState<boolean>(false);

  useEffect(() => {
    if (!visible) return;
    if (ecoMode) {
      setVisible(false);
      return;
    }

    let raf1: number | null = null;
    let raf2: number | null = null;
    let fadeTimer: number | null = null;
    let hideTimer: number | null = null;

    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        fadeTimer = window.setTimeout(() => setFading(true), 960);
        hideTimer = window.setTimeout(() => {
          try {
            window.sessionStorage.setItem(BOOT_SPLASH_SESSION_KEY, '1');
          } catch {
            // Ignore storage errors
          }
          setVisible(false);
        }, 1220);
      });
    });

    return () => {
      if (raf1 !== null) window.cancelAnimationFrame(raf1);
      if (raf2 !== null) window.cancelAnimationFrame(raf2);
      if (fadeTimer !== null) window.clearTimeout(fadeTimer);
      if (hideTimer !== null) window.clearTimeout(hideTimer);
    };
  }, [visible, ecoMode]);

  const handleSkip = () => {
    try {
      window.sessionStorage.setItem(BOOT_SPLASH_SESSION_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      data-testid="boot-splash"
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-[70] flex flex-col items-center justify-center px-6 bg-[#04091a]/80 backdrop-blur-md transition-opacity duration-200 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="sxn-glass-strong sxn-hud-panel sxn-hud-brackets rounded-[28px] px-7 py-6 max-w-sm w-full flex flex-col items-center gap-4 text-center">
        {/* Animated Circular HUD Ring */}
        <div className="relative w-24 h-24 flex items-center justify-center">
          <svg
            viewBox="0 0 100 100"
            className="sxn-boot-ring absolute inset-0 w-full h-full"
            aria-hidden="true"
          >
            <circle
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke="rgba(34, 211, 238, 0.25)"
              strokeWidth="1.5"
            />
            <circle
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke="#22d3ee"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="68 210"
            />
          </svg>
          <svg
            viewBox="0 0 100 100"
            className="sxn-boot-ring-rev absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)]"
            aria-hidden="true"
          >
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="none"
              stroke="#a855f7"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeDasharray="36 72"
            />
          </svg>
          <img
            src="/icon.svg"
            alt=""
            className="w-9 h-9 rounded-xl shadow-[0_0_20px_rgba(34,211,238,0.6)]"
            aria-hidden="true"
          />
        </div>

        <div className="space-y-1">
          <div className="font-mono text-xs tracking-[0.22em] text-cyan-200 font-semibold">
            SxnOS v3.0 // NEURAL CORE ONLINE
          </div>
          <p className="text-xs text-slate-200/80">กำลังเชื่อมต่อแกนโฮโลแกรม 3 มิติ...</p>
        </div>

        {/* Sweep progress line */}
        <div className="w-full h-1 rounded-full bg-white/10 overflow-hidden">
          <div
            className="sxn-boot-sweep h-full w-full origin-left rounded-full"
            style={{
              background: 'linear-gradient(90deg, #22d3ee 0%, #818cf8 55%, #ec4899 100%)',
            }}
          />
        </div>

        <button
          type="button"
          data-testid="boot-splash-skip"
          onClick={handleSkip}
          className="sxn-pressable px-4 h-7 rounded-full text-[11px] font-medium text-cyan-100 bg-white/10 hover:bg-white/20 border border-cyan-200/30"
        >
          ข้าม
        </button>
      </div>
    </div>
  );
}

export default BootSplash;
