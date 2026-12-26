import { useEffect, useState } from 'react';
import { Leaf, RotateCcw, Search, Volume2, VolumeX } from 'lucide-react';
import { useOSStore } from '../../store/useOSStore';

function useThaiLiveClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const dateText = now.toLocaleDateString('th-TH', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  const timeText = now.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return { dateText, timeText };
}

export function TopStatusBar() {
  const {
    activeWindowId,
    windows,
    ecoMode,
    uiSfxEnabled,
    toggleEcoMode,
    toggleUiSfx,
    toggleSpotlight,
    resetLayout,
    lastGuardrailNotice,
    getResolvedApp,
  } = useOSStore();
  const { dateText, timeText } = useThaiLiveClock();

  const activeWin = windows.find((w) => w.windowId === activeWindowId && !w.isMinimized);
  const activeApp = activeWin ? getResolvedApp(activeWin.appId) : undefined;

  return (
    <header
      className="sxn-os-chrome sxn-glass-strong fixed top-0 left-0 right-0 z-50 flex items-center justify-between gap-3 border-x-0 border-t-0"
      style={{
        height: 'calc(40px + var(--sxn-safe-top))',
        paddingTop: 'var(--sxn-safe-top)',
        paddingLeft: 'max(16px, var(--sxn-safe-left))',
        paddingRight: 'max(16px, var(--sxn-safe-right))',
      }}
    >
      {/* Left: Luminous SxnOS emblem + brand + active Thai window title */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <div className="flex items-center gap-2 shrink-0">
          <img
            src="/icon.svg"
            alt=""
            className="w-5 h-5 rounded-md shadow-[0_0_12px_rgba(34,211,238,0.45)]"
            aria-hidden="true"
          />
          <span className="text-sm font-semibold tracking-tight text-white">SxnOS</span>
        </div>
        {activeApp ? (
          <>
            <span className="text-white/35 text-xs shrink-0" aria-hidden="true">
              /
            </span>
            <span className="text-xs font-medium text-slate-100/90 truncate">{activeApp.title}</span>
          </>
        ) : null}
        {lastGuardrailNotice ? (
          <span
            role="status"
            aria-live="polite"
            className="hidden lg:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-cyan-400/20 border border-cyan-200/35 text-cyan-50 truncate"
          >
            {lastGuardrailNotice}
          </span>
        ) : null}
      </div>

      {/* Center: Clean Thai Date & Live Time */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-100 tabular-nums shrink-0">
        <span className="text-slate-200/80">{dateText}</span>
        <span className="font-semibold text-white">{timeText}</span>
      </div>

      {/* Right: Compact Thai icon buttons (ค้นหา / เสียง UI / โหมดประหยัด / รีเซ็ตหน้าต่าง) */}
      <div className="flex items-center justify-end gap-1.5 flex-1">
        <button
          type="button"
          data-testid="topbar-spotlight-btn"
          title="ค้นหา (⌘K)"
          aria-label="ค้นหา"
          onClick={toggleSpotlight}
          className="sxn-pressable inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-xs font-medium bg-white/10 hover:bg-white/20 border border-white/20 text-white shrink-0"
        >
          <Search className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden lg:inline">ค้นหา</span>
        </button>

        <button
          type="button"
          data-testid="topbar-sfx-toggle"
          title={uiSfxEnabled ? 'เสียง UI: เปิด' : 'เสียง UI: ปิด'}
          aria-pressed={uiSfxEnabled}
          aria-label="เสียง UI"
          onClick={toggleUiSfx}
          className={`sxn-pressable inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-xs font-medium border shrink-0 ${
            uiSfxEnabled
              ? 'bg-cyan-400/22 border-cyan-200/45 text-cyan-50'
              : 'bg-white/8 border-white/18 text-slate-300 hover:bg-white/16'
          }`}
        >
          {uiSfxEnabled ? (
            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span className="hidden lg:inline">เสียง UI</span>
        </button>

        <button
          type="button"
          data-testid="topbar-eco-toggle"
          title="โหมดประหยัด"
          aria-pressed={ecoMode}
          aria-label="โหมดประหยัด"
          onClick={toggleEcoMode}
          className={`sxn-pressable inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-xs font-medium border shrink-0 ${
            ecoMode
              ? 'bg-emerald-400/28 border-emerald-200/55 text-emerald-50'
              : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
          }`}
        >
          <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden lg:inline">{ecoMode ? 'ประหยัด: เปิด' : 'โหมดประหยัด'}</span>
        </button>

        <button
          type="button"
          data-testid="topbar-reset-btn"
          title="รีเซ็ตหน้าต่าง"
          aria-label="รีเซ็ตหน้าต่าง"
          onClick={resetLayout}
          className="sxn-pressable inline-flex items-center justify-center w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
