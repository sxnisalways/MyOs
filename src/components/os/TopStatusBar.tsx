import { useEffect, useState } from 'react';
import { Leaf, RotateCcw, Search } from 'lucide-react';
import { getAppById } from '../../registry/appsRegistry';
import { useOSStore } from '../../store/useOSStore';

function useLiveClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const dateText = now.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const timeText = now.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });

  return { dateText, timeText };
}

export function TopStatusBar() {
  const {
    activeWindowId,
    windows,
    ecoMode,
    toggleEcoMode,
    toggleSpotlight,
    resetLayout,
    lastGuardrailNotice,
  } = useOSStore();
  const { dateText, timeText } = useLiveClock();

  const activeWin = windows.find((w) => w.windowId === activeWindowId && !w.isMinimized);
  const activeApp = activeWin ? getAppById(activeWin.appId) : undefined;

  return (
    <header
      className="sxn-os-chrome sxn-glass-strong fixed top-0 left-0 right-0 z-50 flex items-center justify-between gap-3 border-x-0 border-t-0"
      style={{
        height: 'calc(40px + var(--sxn-safe-top))',
        paddingTop: 'var(--sxn-safe-top)',
        paddingLeft: 'max(14px, var(--sxn-safe-left))',
        paddingRight: 'max(14px, var(--sxn-safe-right))',
      }}
    >
      {/* Left: Brand & active app title */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <div className="flex items-center gap-2 shrink-0">
          <img
            src="/icon.svg"
            alt=""
            className="w-5 h-5 rounded-md shadow-sm"
            aria-hidden="true"
          />
          <span className="text-sm font-semibold tracking-tight text-slate-50">SxnOS</span>
        </div>
        {activeApp ? (
          <>
            <span className="text-slate-500 text-xs shrink-0" aria-hidden="true">
              /
            </span>
            <span className="text-xs font-medium text-slate-200 truncate">{activeApp.title}</span>
          </>
        ) : null}
        {lastGuardrailNotice ? (
          <span
            role="status"
            aria-live="polite"
            className="hidden lg:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-sky-500/20 border border-sky-400/35 text-sky-100 truncate"
          >
            {lastGuardrailNotice}
          </span>
        ) : null}
      </div>

      {/* Center: Live date & clock */}
      <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-200 tabular-nums shrink-0">
        <span className="text-slate-400">{dateText}</span>
        <span>{timeText}</span>
      </div>

      {/* Right: Eco Mode, Spotlight, Reset Layout */}
      <div className="flex items-center justify-end gap-1.5 flex-1">
        <button
          type="button"
          data-testid="topbar-eco-toggle"
          aria-pressed={ecoMode}
          aria-label="Toggle Eco Mode"
          onClick={toggleEcoMode}
          className={`sxn-pressable inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-xs font-medium border shrink-0 ${
            ecoMode
              ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-100'
              : 'bg-slate-900/40 border-sky-100/15 text-slate-200 hover:bg-slate-800/60'
          }`}
        >
          <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{ecoMode ? 'Eco ON' : 'Eco'}</span>
        </button>

        <button
          type="button"
          data-testid="topbar-spotlight-btn"
          aria-label="Open Spotlight search"
          onClick={toggleSpotlight}
          className="sxn-pressable inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-xs font-medium bg-slate-900/40 hover:bg-slate-800/60 border border-sky-100/15 text-slate-200 shrink-0"
        >
          <Search className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden md:inline">⌘K</span>
        </button>

        <button
          type="button"
          data-testid="topbar-reset-btn"
          aria-label="Reset window layout"
          onClick={resetLayout}
          className="sxn-pressable inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-xs font-medium bg-slate-900/40 hover:bg-slate-800/60 border border-sky-100/15 text-slate-200 shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden md:inline">Reset</span>
        </button>
      </div>
    </header>
  );
}
