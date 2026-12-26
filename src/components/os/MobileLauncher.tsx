import { useEffect, useState } from 'react';
import { Leaf, Pause, Play, Search, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { CORE_3D_IDS, CORES_3D, MOBILE_MAX_DOCK_APPS } from '../../constants/osConstants';
import { APPS_REGISTRY, DEFAULT_WEB_APPS, getPinnedDockApps } from '../../registry/appsRegistry';
import { useOSStore } from '../../store/useOSStore';
import { audioEngine, useAudioEngine } from '../../utils/audioEngine';
import { SquircleIcon } from './AppIcon';
import { WaveformBars } from './WaveformBars';

function getThaiGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'สวัสดีตอนเช้า';
  if (h < 17) return 'สวัสดีตอนบ่าย';
  if (h < 20) return 'สวัสดีตอนเย็น';
  return 'สวัสดีตอนค่ำ';
}

export function MobileLauncher() {
  const {
    ecoMode,
    uiSfxEnabled,
    active3DCore,
    setActive3DCore,
    toggleEcoMode,
    toggleUiSfx,
    toggleSpotlight,
    openApp,
    pinnedDockIds,
    customApps,
  } = useOSStore();
  const audio = useAudioEngine();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(id);
  }, []);

  const timeText = now.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const dateText = now.toLocaleDateString('th-TH', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });

  const gridApps = [
    ...APPS_REGISTRY.filter((a) => a.id !== 'system-monitor'),
    ...DEFAULT_WEB_APPS,
    ...customApps,
  ];
  const mobileDockApps = getPinnedDockApps(pinnedDockIds, customApps).slice(0, MOBILE_MAX_DOCK_APPS);

  return (
    <div
      className="sxn-os-chrome fixed inset-0 z-10 flex flex-col justify-between overflow-hidden"
      style={{
        paddingTop: 'var(--sxn-safe-top)',
        paddingLeft: 'var(--sxn-safe-left)',
        paddingRight: 'var(--sxn-safe-right)',
        paddingBottom: 'calc(12px + var(--sxn-safe-bottom))',
      }}
      data-testid="mobile-launcher"
    >
      {/* Compact translucent Sci-Fi top strip */}
      <header className="flex items-center justify-between px-4 py-2.5 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src="/icon.svg"
            alt=""
            className="w-5 h-5 rounded-md shadow-[0_0_12px_rgba(34,211,238,0.55)]"
            aria-hidden="true"
          />
          <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold tracking-wide text-white">
            <span
              className={`sxn-hud-led w-1.5 h-1.5 rounded-full ${
                ecoMode ? 'bg-emerald-300' : 'bg-cyan-300 shadow-[0_0_8px_#67e8f9]'
              }`}
              aria-hidden="true"
            />
            SxnOS v3.0
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="mobile-sfx-toggle"
            aria-pressed={uiSfxEnabled}
            aria-label="เสียง UI"
            onClick={toggleUiSfx}
            className={`sxn-pressable w-8 h-8 rounded-full flex items-center justify-center border ${
              uiSfxEnabled
                ? 'bg-cyan-400/25 border-cyan-200/45 text-cyan-50'
                : 'sxn-glass text-slate-300'
            }`}
          >
            {uiSfxEnabled ? (
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            data-testid="mobile-eco-toggle"
            aria-pressed={ecoMode}
            aria-label="โหมดประหยัด"
            onClick={toggleEcoMode}
            className={`sxn-pressable min-w-[34px] h-8 px-2.5 rounded-full inline-flex items-center gap-1 text-xs font-medium border ${
              ecoMode
                ? 'bg-emerald-400/25 border-emerald-200/50 text-emerald-50'
                : 'sxn-glass text-white'
            }`}
          >
            <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{ecoMode ? 'ประหยัด' : 'ปกติ'}</span>
          </button>
          <button
            type="button"
            data-testid="mobile-spotlight-btn"
            aria-label="ค้นหา"
            onClick={toggleSpotlight}
            className="sxn-pressable sxn-glass w-8 h-8 rounded-full flex items-center justify-center text-white"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main Scrollable Spatial Mobile Launcher */}
      <main className="sxn-scroll flex-1 px-4 pt-1 pb-4 space-y-4">
        {/* Luminous Thai Clock & Greeting Header */}
        <div className="text-center pt-1 pb-0.5 space-y-0.5">
          <div className="text-xs font-medium text-cyan-100/90">{getThaiGreeting()}</div>
          <h1 className="text-5xl font-mono font-semibold tracking-tight text-white tabular-nums drop-shadow-[0_4px_24px_rgba(34,211,238,0.35)]">
            {timeText}
          </h1>
          <p className="text-xs text-slate-100/80">{dateText}</p>
        </div>

        {/* Compact Mobile 3D Core Switcher Pill */}
        <div className="flex justify-center">
          <div
            role="radiogroup"
            aria-label="สลับแกน 3 มิติ"
            data-testid="mobile-core-switcher"
            className="sxn-glass-strong sxn-hud-panel inline-flex items-center gap-1 p-1 rounded-full max-w-full"
          >
            {CORE_3D_IDS.map((coreId) => {
              const def = CORES_3D[coreId];
              const active = active3DCore === coreId;
              return (
                <button
                  key={coreId}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  data-testid={`mobile-core-${coreId}`}
                  onClick={() => setActive3DCore(coreId)}
                  className={`sxn-pressable px-2.5 h-7 rounded-full text-[11px] font-semibold transition-colors ${
                    active
                      ? 'bg-cyan-400/25 text-white border border-cyan-200/50'
                      : 'text-slate-200/80 border border-transparent hover:text-white'
                  }`}
                >
                  {def.shortName}
                </button>
              );
            })}
          </div>
        </div>

        {/* Compact Spatial Music Mini-Player Bar */}
        <section
          aria-label="เพลงสเปเชียล"
          data-testid="mobile-music-bar"
          className="sxn-glass sxn-hud-panel rounded-[22px] p-2.5 flex items-center gap-3"
        >
          <button
            type="button"
            onClick={() => openApp('music-studio')}
            aria-label="เปิดเพลงสเปเชียล"
            className="w-11 h-11 rounded-[14px] shrink-0 border border-white/30 shadow-md"
            style={{ background: audio.track.gradient }}
          />
          <button
            type="button"
            onClick={() => openApp('music-studio')}
            className="flex-1 min-w-0 text-left space-y-1"
          >
            <div className="text-xs font-semibold text-white truncate">{audio.track.title}</div>
            <WaveformBars isPlaying={audio.isPlaying} bars={12} heightClass="h-4" />
          </button>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="mobile-music-play"
              aria-label={audio.isPlaying ? 'หยุดเพลง' : 'เล่นเพลง'}
              onClick={() => audioEngine.togglePlay()}
              className="sxn-pressable w-9 h-9 rounded-full flex items-center justify-center text-white border border-white/30"
              style={{
                background: 'linear-gradient(135deg, #22d3ee 0%, #818cf8 55%, #ec4899 100%)',
              }}
            >
              {audio.isPlaying ? (
                <Pause className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              aria-label="เพลงถัดไป"
              onClick={() => audioEngine.nextTrack()}
              className="sxn-pressable w-8 h-8 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white"
            >
              <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* 4-column Glossy Thai App Icon Grid */}
        <div className="grid grid-cols-4 gap-x-2.5 gap-y-4 px-0.5">
          {gridApps.map((app) => (
            <button
              key={app.id}
              type="button"
              data-testid={`launcher-app-${app.id}`}
              onClick={() => openApp(app.id)}
              className="sxn-pressable flex flex-col items-center gap-1.5 min-w-0"
            >
              <SquircleIcon
                name={app.iconName}
                gradient={app.accentGradient}
                glowColor={app.glowColor}
                sizeClass="w-[56px] h-[56px] rounded-[17px]"
                iconClass="w-7 h-7"
              />
              <span className="text-[11px] font-medium text-white truncate max-w-full drop-shadow-[0_1px_4px_rgba(2,6,23,0.8)]">
                {app.shortTitle}
              </span>
            </button>
          ))}
        </div>
      </main>

      {/* Floating Bottom Cyber Dock (strictly 4 pinned apps inside 332px) */}
      <nav aria-label="แถบแอปด่วน" className="px-4 shrink-0">
        <div className="sxn-glass-strong sxn-hud-panel sxn-dock-rail mx-auto max-w-[332px] flex items-center justify-around px-3 py-2.5 rounded-[28px]">
          {mobileDockApps.map((app) => (
            <button
              key={app.id}
              type="button"
              data-testid={`mobile-dock-${app.id}`}
              aria-label={`เปิด ${app.title}`}
              onClick={() => openApp(app.id)}
              className="sxn-pressable"
            >
              <SquircleIcon
                name={app.iconName}
                gradient={app.accentGradient}
                glowColor={app.glowColor}
                sizeClass="w-12 h-12 rounded-[15px]"
                iconClass="w-6 h-6"
              />
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
