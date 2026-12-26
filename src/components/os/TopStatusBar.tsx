import { useEffect, useState } from 'react';
import { Box, Leaf, RotateCcw, Search, Volume2, VolumeX } from 'lucide-react';
import { CORES_3D } from '../../constants/osConstants';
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
    active3DCore,
    backdrop3DStatus,
    toggleEcoMode,
    toggleUiSfx,
    toggleSpotlight,
    resetLayout,
    openApp,
    lastGuardrailNotice,
    getResolvedApp,
  } = useOSStore();
  const { dateText, timeText } = useThaiLiveClock();

  const activeWin = windows.find((w) => w.windowId === activeWindowId && !w.isMinimized);
  const activeApp = activeWin ? getResolvedApp(activeWin.appId) : undefined;
  const coreDef = CORES_3D[active3DCore];
  const is3DActive = backdrop3DStatus === 'active';

  return (
    <header
      className="sxn-os-chrome sxn-glass-strong fixed top-0 left-0 right-0 z-50 flex items-center justify-between gap-2.5 border-x-0 border-t-0"
      style={{
        height: 'calc(40px + var(--sxn-safe-top))',
        paddingTop: 'var(--sxn-safe-top)',
        paddingLeft: 'max(14px, var(--sxn-safe-left))',
        paddingRight: 'max(14px, var(--sxn-safe-right))',
      }}
    >
      {/* Luminous plasma underline */}
      <span
        aria-hidden="true"
        className="sxn-plasma-rule pointer-events-none absolute inset-x-0 bottom-0 h-px opacity-75"
      />

      {/* Left: SxnOS v3.0 · 3D CORE LED + active 3D model indicator badge */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <div className="flex items-center gap-2 shrink-0">
          <img
            src="/icon.svg"
            alt=""
            className="w-5 h-5 rounded-md shadow-[0_0_12px_rgba(34,211,238,0.55)]"
            aria-hidden="true"
          />
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-tight text-white">
            <span
              className={`sxn-hud-led w-2 h-2 rounded-full ${
                ecoMode
                  ? 'bg-emerald-300 shadow-[0_0_8px_#6ee7b7]'
                  : is3DActive
                    ? 'bg-cyan-300 shadow-[0_0_10px_#67e8f9]'
                    : 'bg-amber-300 shadow-[0_0_8px_#fcd34d]'
              }`}
              aria-hidden="true"
            />
            <span className="font-mono tracking-wide">SxnOS v3.0</span>
            <span className="hidden sm:inline text-cyan-200/80 font-mono text-[10px]">
              · 3D CORE
            </span>
          </span>
        </div>

        {/* Active 3D Model Indicator Badge */}
        <button
          type="button"
          data-testid="topbar-3d-badge"
          onClick={() => openApp('holo-earth')}
          title={`เปิดห้องแล็บ 3 มิติ (${coreDef.name})`}
          className="sxn-pressable hidden md:inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[11px] font-medium bg-cyan-400/15 hover:bg-cyan-400/25 border border-cyan-300/35 text-cyan-100 shrink-0"
        >
          <Box className="w-3 h-3 text-cyan-300" aria-hidden="true" />
          <span>{ecoMode ? 'โหมด 2D' : coreDef.shortName}</span>
        </button>

        {activeApp ? (
          <>
            <span className="text-white/30 text-xs shrink-0" aria-hidden="true">
              /
            </span>
            <span className="text-xs font-medium text-slate-100/90 truncate">{activeApp.title}</span>
          </>
        ) : null}

        {lastGuardrailNotice ? (
          <span
            role="status"
            aria-live="polite"
            className="hidden xl:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-cyan-400/20 border border-cyan-200/35 text-cyan-50 truncate"
          >
            {lastGuardrailNotice}
          </span>
        ) : null}
      </div>

      {/* Center: Clean Thai Date & Live Time */}
      <div className="flex items-center gap-2 text-xs font-medium text-slate-100 tabular-nums shrink-0 px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10">
        <span className="text-slate-200/80">{dateText}</span>
        <span className="font-mono font-semibold text-cyan-100">{timeText}</span>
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
              ? 'bg-cyan-400/20 border-cyan-200/45 text-cyan-50'
              : 'bg-white/10 border-white/20 text-slate-300 hover:bg-white/15'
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
              ? 'bg-emerald-400/25 border-emerald-200/55 text-emerald-50'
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
