import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Headphones,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Sparkles,
  Terminal as TerminalIcon,
} from 'lucide-react';
import { CORE_3D_IDS, CORES_3D } from '../../constants/osConstants';
import {
  CATEGORY_LABELS,
  getHubApps,
  type AppFilterCategory,
} from '../../registry/appsRegistry';
import { useOSStore } from '../../store/useOSStore';
import {
  audioEngine,
  formatTrackTime,
  useAudioEngine,
} from '../../utils/audioEngine';
import { playTap } from '../../utils/uiSoundFx';
import { SquircleIcon } from './AppIcon';
import { WaveformBars } from './WaveformBars';

const STAGE_FILTERS: readonly AppFilterCategory[] = ['all', 'game', 'world', 'tool'];

function getThaiGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'สวัสดีตอนเช้า';
  if (h < 17) return 'สวัสดีตอนบ่าย';
  if (h < 20) return 'สวัสดีตอนเย็น';
  return 'สวัสดีตอนค่ำ';
}

export function SpatialDesktopStage() {
  const {
    customApps,
    openApp,
    ecoMode,
    notes,
    active3DCore,
    setActive3DCore,
    backdrop3DStatus,
    customWallpaper,
  } = useOSStore();
  const audio = useAudioEngine();
  const [filter, setFilter] = useState<AppFilterCategory>('all');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(id);
  }, []);

  const stageApps = useMemo(() => {
    const all = getHubApps(customApps);
    const filtered = filter === 'all' ? all : all.filter((a) => a.category === filter);
    return filtered.slice(0, 6);
  }, [customApps, filter]);

  const progressPct = Math.min(100, (audio.elapsedSec / Math.max(1, audio.track.durationSec)) * 100);
  const greeting = getThaiGreeting();
  const latestNote = notes[0];
  const coreDef = CORES_3D[active3DCore];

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

  const coreLiveLabel = ecoMode
    ? 'โหมดประหยัด 2D'
    : customWallpaper
      ? 'ภาพพื้นหลัง'
      : backdrop3DStatus === 'active'
        ? '3D ONLINE'
        : 'STANDBY';

  return (
    <div
      data-testid="spatial-desktop-stage"
      className="fixed inset-x-0 z-10 flex items-center justify-center px-4 lg:px-6 pointer-events-none"
      style={{
        top: 'calc(52px + var(--sxn-safe-top))',
        bottom: 'calc(92px + var(--sxn-safe-bottom))',
      }}
    >
      {/* 3-Zone Sci-Fi Command Deck: Side Telemetry Wings + Unobstructed Center 3D Core Viewport */}
      <div className="w-full max-w-[1280px] h-full max-h-[604px] grid grid-cols-[232px_minmax(0,1fr)_228px] lg:grid-cols-[276px_minmax(0,1fr)_258px] gap-3.5 lg:gap-5 items-stretch pointer-events-none">
        {/* LEFT WING: Compact Thai Clock Telemetry + Project Hub Grid */}
        <div className="flex flex-col gap-3 min-h-0 min-w-0 pointer-events-none">
          {/* Compact Thai Clock & Core Telemetry Card */}
          <section
            aria-label="นาฬิกาและสถานะระบบ"
            className="sxn-glass sxn-hud-panel sxn-hud-brackets pointer-events-auto rounded-[24px] px-4 py-3 shrink-0 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-cyan-100 truncate">{greeting}</span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-cyan-400/15 border border-cyan-300/35 text-cyan-100 shrink-0">
                <span
                  className={`sxn-hud-led w-1.5 h-1.5 rounded-full ${
                    ecoMode ? 'bg-emerald-300' : 'bg-cyan-300 shadow-[0_0_8px_#67e8f9]'
                  }`}
                  aria-hidden="true"
                />
                {coreLiveLabel}
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <div className="text-3xl font-mono font-semibold tracking-tight text-white tabular-nums drop-shadow-[0_0_16px_rgba(34,211,238,0.3)]">
                {timeText}
              </div>
              <span className="text-[11px] text-slate-200/80 truncate">{dateText}</span>
            </div>
          </section>

          {/* ศูนย์รวมโปรเจกต์ Cyber Launcher Grid */}
          <section
            aria-label="ศูนย์รวมโปรเจกต์"
            className="sxn-glass sxn-hud-panel pointer-events-auto rounded-[26px] p-3.5 flex flex-col gap-2.5 flex-1 min-h-0 min-w-0"
          >
            <div className="flex items-center justify-between gap-2 shrink-0">
              <h1 className="text-xs font-semibold tracking-tight text-white truncate">
                ศูนย์รวมโปรเจกต์
              </h1>
              <button
                type="button"
                data-testid="stage-open-full-hub"
                onClick={() => openApp('project-hub')}
                className="sxn-pressable px-2.5 h-6 rounded-full text-[10px] font-medium text-cyan-100 bg-white/10 hover:bg-white/20 border border-cyan-200/30 shrink-0"
              >
                จัดการทั้งหมด
              </button>
            </div>

            <div
              className="flex flex-wrap items-center gap-1 shrink-0"
              role="tablist"
              aria-label="กรองหมวดหมู่"
            >
              {STAGE_FILTERS.map((cat) => {
                const active = filter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`stage-filter-${cat}`}
                    onClick={() => {
                      playTap();
                      setFilter(cat);
                    }}
                    className={`sxn-pressable px-2.5 py-0.5 rounded-full text-[10px] font-medium transition-colors ${
                      active
                        ? 'bg-cyan-400/25 text-white border border-cyan-200/45 shadow-sm'
                        : 'text-slate-200/80 border border-transparent hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                );
              })}
            </div>

            <div className="sxn-scroll grid grid-cols-2 gap-2 pr-0.5 flex-1 min-h-0">
              {stageApps.map((app) => (
                <div
                  key={app.id}
                  data-testid={`stage-card-${app.id}`}
                  className="sxn-glass-card rounded-[18px] p-2 flex flex-col items-center justify-center gap-1.5 text-center transition-transform duration-150 hover:-translate-y-0.5"
                >
                  <SquircleIcon
                    name={app.iconName}
                    gradient={app.accentGradient}
                    glowColor={app.glowColor}
                    sizeClass="w-10 h-10 rounded-[13px]"
                    iconClass="w-5 h-5"
                  />
                  <span className="text-[11px] font-semibold text-white truncate max-w-full">
                    {app.shortTitle}
                  </span>
                  <button
                    type="button"
                    data-testid={`stage-open-${app.id}`}
                    onClick={() => openApp(app.id)}
                    className="sxn-pressable w-full max-w-[66px] h-5 rounded-full text-[10px] font-semibold text-white bg-white/15 hover:bg-cyan-400/30 border border-white/25"
                  >
                    เปิด
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* CENTER VIEWPORT: Completely Open Holographic Aperture Framing the Live 3D Core */}
        <section
          aria-label="ศูนย์กลางโฮโลแกรม 3 มิติ"
          data-testid="stage-3d-aperture"
          className="relative flex flex-col justify-between items-center h-full min-w-0 py-1 pointer-events-none"
        >
          {/* Top Minimalist HUD Reticle Header (zero obstruction of center 3D core) */}
          <div className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-1 rounded-full sxn-glass border border-cyan-300/30">
            <Sparkles className="w-3 h-3 text-cyan-300" aria-hidden="true" />
            <span className="font-mono text-[10px] tracking-[0.18em] text-cyan-100 font-semibold">
              {coreDef.code} // {coreDef.name}
            </span>
          </div>

          {/* Open Center Targeting Corners — strictly pointer-events-none so 3D Core stays crystal clear */}
          <div
            aria-hidden="true"
            className="relative flex-1 w-full max-w-[380px] my-3 pointer-events-none flex items-center justify-center"
          >
            <span className="absolute top-0 left-2 w-4 h-4 border-t-2 border-l-2 border-cyan-300/50 rounded-tl-sm" />
            <span className="absolute top-0 right-2 w-4 h-4 border-t-2 border-r-2 border-cyan-300/50 rounded-tr-sm" />
            <span className="absolute bottom-0 left-2 w-4 h-4 border-b-2 border-l-2 border-cyan-300/50 rounded-bl-sm" />
            <span className="absolute bottom-0 right-2 w-4 h-4 border-b-2 border-r-2 border-cyan-300/50 rounded-br-sm" />
          </div>

          {/* Bottom Floating Live 3D Core Switcher Pill + 3D Lab Launch */}
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
            <div
              role="radiogroup"
              aria-label="สลับโมเดลแกน 3 มิติ"
              data-testid="stage-core-switcher"
              className="sxn-glass-strong sxn-hud-panel inline-flex items-center gap-1 p-1 rounded-full"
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
                    data-testid={`stage-core-${coreId}`}
                    onClick={() => setActive3DCore(coreId)}
                    className={`sxn-pressable px-3 h-7 rounded-full text-[11px] font-semibold transition-colors ${
                      active
                        ? 'bg-cyan-400/25 text-white border border-cyan-200/50 shadow-[0_0_16px_rgba(34,211,238,0.35)]'
                        : 'text-slate-200/80 border border-transparent hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {def.shortName}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              data-testid="widget-holo-earth"
              onClick={() => openApp('holo-earth')}
              className="sxn-pressable sxn-glass-strong inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[11px] font-semibold text-cyan-100 hover:text-white border border-cyan-300/40"
            >
              <Box className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
              <span>ห้องแล็บ 3 มิติ</span>
            </button>
          </div>
        </section>

        {/* RIGHT WING: Quick Terminal + Spatial Music Mini-Player */}
        <div className="flex flex-col justify-between h-full gap-3.5 pointer-events-none min-w-0">
          {/* Quick Terminal Cyber Card */}
          <button
            type="button"
            onClick={() => openApp('terminal')}
            data-testid="widget-quick-terminal"
            className="sxn-glass sxn-hud-panel sxn-hud-brackets pointer-events-auto rounded-[24px] p-3.5 text-left transition-transform duration-200 hover:-translate-y-0.5 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400/90" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-300/90" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/90" />
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-cyan-100/90">
                <TerminalIcon className="w-3 h-3 text-cyan-300" aria-hidden="true" />
                เทอร์มินัล
              </span>
            </div>
            <div className="rounded-xl bg-slate-950/55 border border-cyan-300/20 p-2.5 font-mono text-[10px] leading-relaxed text-emerald-200/95 space-y-0.5">
              <div className="text-cyan-300">sxn@os ~ % neofetch</div>
              <div>SxnOS v3.0 · 3D CORE</div>
              <div className="text-cyan-100/90 truncate">CORE: {coreDef.name}</div>
              <div className="truncate text-emerald-300/90">
                {latestNote ? `โน้ต: ${latestNote.title}` : 'พร้อมรับคำสั่ง...'}
              </div>
            </div>
          </button>

          {/* Bottom-Right Spatial Music Mini-Player with Live Reactive Bars */}
          <section
            aria-label="เพลงสเปเชียล"
            data-testid="widget-spatial-music"
            className="sxn-glass sxn-hud-panel sxn-hud-brackets pointer-events-auto rounded-[26px] p-4 space-y-3 mt-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white/95">
                <Headphones className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                เพลงสเปเชียล
              </span>
              <button
                type="button"
                onClick={() => openApp('music-studio')}
                className="sxn-pressable text-[10px] font-medium text-cyan-100 hover:text-white px-2 py-0.5 rounded-full bg-white/10 border border-cyan-200/25"
              >
                ขยาย
              </button>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => openApp('music-studio')}
                aria-label="เปิดหน้าต่างเพลงสเปเชียล"
                className="w-11 h-11 rounded-2xl shrink-0 border border-white/30 shadow-[0_8px_20px_rgba(34,211,238,0.35)]"
                style={{ background: audio.track.gradient }}
              />
              <div className="flex-1 min-w-0 space-y-1">
                <div className="text-xs font-semibold text-white truncate">{audio.track.title}</div>
                <WaveformBars isPlaying={audio.isPlaying} bars={14} heightClass="h-6" />
              </div>
            </div>

            <div className="flex items-center gap-2 text-[10px] font-mono text-slate-200/80 tabular-nums">
              <span>{formatTrackTime(audio.elapsedSec)}</span>
              <div className="flex-1 h-1 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${progressPct}%`,
                    background: 'linear-gradient(90deg, #22d3ee 0%, #a855f7 65%, #f472b6 100%)',
                  }}
                />
              </div>
              <span>{formatTrackTime(audio.track.durationSec)}</span>
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                data-testid="mini-music-prev"
                aria-label="เพลงก่อนหน้า"
                onClick={() => audioEngine.prevTrack()}
                className="sxn-pressable w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white"
              >
                <SkipBack className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="mini-music-play"
                aria-label={audio.isPlaying ? 'หยุดเพลง' : 'เล่นเพลง'}
                onClick={() => audioEngine.togglePlay()}
                className="sxn-pressable w-10 h-10 rounded-full flex items-center justify-center text-white border border-white/35 shadow-[0_0_20px_rgba(34,211,238,0.45)]"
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
                data-testid="mini-music-next"
                aria-label="เพลงถัดไป"
                onClick={() => audioEngine.nextTrack()}
                className="sxn-pressable w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white"
              >
                <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
