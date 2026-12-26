import { useMemo, useState } from 'react';
import {
  Headphones,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Terminal as TerminalIcon,
} from 'lucide-react';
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
import { HoloEarthCanvas } from './HoloEarthCanvas';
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
  const { customApps, openApp, ecoMode, notes } = useOSStore();
  const audio = useAudioEngine();
  const [filter, setFilter] = useState<AppFilterCategory>('all');

  const stageApps = useMemo(() => {
    const all = getHubApps(customApps);
    const filtered = filter === 'all' ? all : all.filter((a) => a.category === filter);
    return filtered.slice(0, 8);
  }, [customApps, filter]);

  const progressPct = Math.min(100, (audio.elapsedSec / Math.max(1, audio.track.durationSec)) * 100);
  const greeting = getThaiGreeting();
  const latestNote = notes[0];

  return (
    <div
      data-testid="spatial-desktop-stage"
      className="fixed inset-x-0 z-10 flex items-center justify-center px-4 lg:px-7 pointer-events-none"
      style={{
        top: 'calc(52px + var(--sxn-safe-top))',
        bottom: 'calc(92px + var(--sxn-safe-bottom))',
      }}
    >
      <div className="w-full max-w-[1220px] h-full max-h-[600px] grid grid-cols-1 md:grid-cols-[232px_minmax(0,1fr)] lg:grid-cols-[252px_minmax(0,1fr)_256px] gap-4 lg:gap-5 items-center pointer-events-none">
        {/* Zone 1 (Left): Mini Holo Earth Widget */}
        <section
          aria-label="ลูกโลกโฮโลแกรม"
          className="sxn-glass pointer-events-auto rounded-[28px] p-4 flex flex-col justify-between h-full max-h-[500px] min-w-0 transition-transform duration-200 hover:-translate-y-0.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-white/95 truncate">{greeting}</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-400/20 border border-emerald-200/35 text-emerald-100 shrink-0">
              <span
                className="w-1.5 h-1.5 rounded-full bg-emerald-300 shadow-[0_0_6px_#6ee7b7]"
                aria-hidden="true"
              />
              {ecoMode ? 'ประหยัด' : 'สด'}
            </span>
          </div>

          <button
            type="button"
            data-testid="widget-holo-earth"
            onClick={() => openApp('holo-earth')}
            aria-label="เปิดลูกโลกโฮโลแกรม"
            className="relative flex-1 min-h-[190px] w-full my-1.5 flex items-center justify-center rounded-2xl focus-visible:outline-offset-2 group cursor-pointer"
          >
            <HoloEarthCanvas mode="hologram" zoom={1.04} />
            <span className="sr-only">เปิดหน้าต่างลูกโลกโฮโลแกรม</span>
          </button>

          {/* Subtle aesthetic atmospheric telemetry sparklines matching visual reference */}
          <div className="space-y-2.5 pt-2 border-t border-white/14">
            <div className="grid grid-cols-2 gap-2.5 text-[10px]">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-slate-200/75">
                  <span>บรรยากาศ</span>
                  <span className="text-emerald-200 font-semibold">ปกติ</span>
                </div>
                <svg viewBox="0 0 80 18" className="w-full h-4 overflow-visible" aria-hidden="true">
                  <path
                    d="M0 12 Q18 14 34 8 T64 9 T80 6"
                    fill="none"
                    stroke="url(#sxnLineCyan)"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="sxnLineCyan" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#22d3ee" />
                      <stop offset="100%" stopColor="#34d399" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-slate-200/75">
                  <span>อุณหภูมิ</span>
                  <span className="text-amber-200 font-semibold tabular-nums">28°C</span>
                </div>
                <svg viewBox="0 0 80 18" className="w-full h-4 overflow-visible" aria-hidden="true">
                  <path
                    d="M0 13 Q14 11 28 13 T48 5 T68 10 T80 7"
                    fill="none"
                    stroke="url(#sxnLineWarm)"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="sxnLineWarm" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#fb923c" />
                      <stop offset="100%" stopColor="#f472b6" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openApp('holo-earth')}
              className="sxn-pressable w-full h-7 rounded-full text-[11px] font-semibold text-white bg-white/14 hover:bg-white/24 border border-white/22"
            >
              เปิดลูกโลกโฮโลแกรม
            </button>
          </div>
        </section>

        {/* Zone 2 (Center): ศูนย์รวมโปรเจกต์ Quick Grid */}
        <section
          aria-label="ศูนย์รวมโปรเจกต์"
          className="sxn-glass pointer-events-auto rounded-[28px] p-4 lg:px-5 lg:py-4 flex flex-col gap-3 max-h-[560px] min-w-0"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-sm font-semibold tracking-tight text-white">
              ศูนย์รวมโปรเจกต์
            </h1>
            <button
              type="button"
              data-testid="stage-open-full-hub"
              onClick={() => openApp('project-hub')}
              className="sxn-pressable px-2.5 h-6 rounded-full text-[11px] font-medium text-cyan-100 bg-white/12 hover:bg-white/22 border border-white/22"
            >
              จัดการทั้งหมด
            </button>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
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
                  className={`sxn-pressable px-3 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-white/24 text-white border border-white/32 shadow-sm'
                      : 'text-slate-200/80 border border-transparent hover:text-white hover:bg-white/12'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>

          {/* Clean glossy 3D squircle cards: ONLY icon, 1-2 word title, and เปิด pill */}
          <div className="sxn-scroll grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 pr-0.5">
            {stageApps.map((app) => (
              <div
                key={app.id}
                data-testid={`stage-card-${app.id}`}
                className="sxn-glass-card rounded-[20px] p-2.5 flex flex-col items-center gap-1.5 text-center transition-transform duration-150 hover:-translate-y-0.5"
              >
                <SquircleIcon
                  name={app.iconName}
                  gradient={app.accentGradient}
                  glowColor={app.glowColor}
                  sizeClass="w-11 h-11 xl:w-12 xl:h-12 rounded-[15px]"
                  iconClass="w-5 h-5 xl:w-6 xl:h-6"
                />
                <span className="text-xs font-semibold text-white truncate max-w-full">
                  {app.shortTitle}
                </span>
                <button
                  type="button"
                  data-testid={`stage-open-${app.id}`}
                  onClick={() => openApp(app.id)}
                  className="sxn-pressable w-full max-w-[70px] h-6 rounded-full text-[11px] font-semibold text-white bg-white/18 hover:bg-white/30 border border-white/28"
                >
                  เปิด
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Zone 3 (Right): Quick Note/Terminal Glass Card + Bottom Spatial Music Mini-Player */}
        <div className="hidden lg:flex flex-col justify-between h-full max-h-[500px] gap-4 pointer-events-none min-w-0">
          {/* Compact top-right luminous Terminal / Quick Note peek echoing visual reference */}
          <button
            type="button"
            onClick={() => openApp('terminal')}
            data-testid="widget-quick-terminal"
            className="sxn-glass pointer-events-auto rounded-[24px] p-3.5 text-left transition-transform duration-200 hover:-translate-y-0.5 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400/90" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-300/90" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/90" />
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-200/80">
                <TerminalIcon className="w-3 h-3 text-cyan-200" aria-hidden="true" />
                เทอร์มินัล
              </span>
            </div>
            <div className="rounded-xl bg-slate-950/45 border border-white/12 p-2.5 font-mono text-[10px] leading-relaxed text-emerald-200/95 space-y-0.5">
              <div className="text-cyan-200">sxn@os ~ % neofetch</div>
              <div>SxnOS v1.2 · Luminous</div>
              <div className="truncate text-emerald-300/90">
                {latestNote ? `โน้ต: ${latestNote.title}` : 'พร้อมรับคำสั่ง...'}
              </div>
            </div>
          </button>

          {/* Spacious Aurora Breathing Room + Bottom-Right Spatial Music Mini-Player */}
          <section
            aria-label="เพลงสเปเชียล"
            data-testid="widget-spatial-music"
            className="sxn-glass pointer-events-auto rounded-[26px] p-4 space-y-3 mt-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white/95">
                <Headphones className="w-3.5 h-3.5 text-cyan-200" aria-hidden="true" />
                เพลงสเปเชียล
              </span>
              <button
                type="button"
                onClick={() => openApp('music-studio')}
                className="sxn-pressable text-[10px] font-medium text-cyan-100 hover:text-white px-2 py-0.5 rounded-full bg-white/12 border border-white/20"
              >
                ขยาย
              </button>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => openApp('music-studio')}
                aria-label="เปิดหน้าต่างเพลงสเปเชียล"
                className="w-12 h-12 rounded-2xl shrink-0 border border-white/30 shadow-[0_8px_20px_rgba(168,85,247,0.38)]"
                style={{ background: audio.track.gradient }}
              />
              <div className="flex-1 min-w-0 space-y-1">
                <div className="text-xs font-semibold text-white truncate">{audio.track.title}</div>
                <WaveformBars isPlaying={audio.isPlaying} bars={14} heightClass="h-6" />
              </div>
            </div>

            <div className="flex items-center gap-2 text-[10px] font-mono text-slate-200/80 tabular-nums">
              <span>{formatTrackTime(audio.elapsedSec)}</span>
              <div className="flex-1 h-1 rounded-full bg-white/18 overflow-hidden">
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
                className="sxn-pressable w-8 h-8 rounded-full bg-white/10 hover:bg-white/22 border border-white/20 flex items-center justify-center text-white"
              >
                <SkipBack className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-testid="mini-music-play"
                aria-label={audio.isPlaying ? 'หยุดเพลง' : 'เล่นเพลง'}
                onClick={() => audioEngine.togglePlay()}
                className="sxn-pressable w-10 h-10 rounded-full flex items-center justify-center text-white border border-white/35 shadow-[0_0_20px_rgba(34,211,238,0.42)]"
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
                className="sxn-pressable w-8 h-8 rounded-full bg-white/10 hover:bg-white/22 border border-white/20 flex items-center justify-center text-white"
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
