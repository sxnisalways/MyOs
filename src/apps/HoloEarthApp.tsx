import { useState } from 'react';
import {
  Atom,
  Box,
  Check,
  Cpu,
  Flame,
  Gauge,
  Globe2,
  Grid3x3,
  MonitorCheck,
  Orbit,
  Radar,
  Sparkles,
  Zap,
  ZoomIn,
} from 'lucide-react';
import {
  isValidCore3DId,
  type HoloLabModelId,
  type HoloLabShaderMode,
} from '../constants/osConstants';
import { HoloLabCanvas } from '../components/os/HoloLabCanvas';
import { useOSStore } from '../store/useOSStore';
import { playTap } from '../utils/uiSoundFx';

const LAB_MODELS: ReadonlyArray<{
  id: HoloLabModelId;
  label: string;
  code: string;
  subtitle: string;
  icon: typeof Atom;
}> = [
  {
    id: 'quantum',
    label: 'แกนควอนตัม',
    code: 'QTM-01',
    subtitle: 'Quantum Gyro-Reactor',
    icon: Atom,
  },
  {
    id: 'neural-globe',
    label: 'ลูกโลกไซเบอร์',
    code: 'NRL-02',
    subtitle: 'Cyber-Globe + Satellites',
    icon: Globe2,
  },
  {
    id: 'recon-drone',
    label: 'โดรนลาดตระเวน',
    code: 'DRN-04',
    subtitle: 'Orbital Recon Drone',
    icon: Radar,
  },
  {
    id: 'tesseract',
    label: 'คริสตัลมิติ',
    code: 'TSR-03',
    subtitle: 'Hyper-Tesseract Core',
    icon: Box,
  },
];

const SHADER_MODES: ReadonlyArray<{
  id: HoloLabShaderMode;
  label: string;
  icon: typeof Sparkles;
}> = [
  { id: 'hologram', label: 'โฮโลแกรม', icon: Sparkles },
  { id: 'wireframe', label: 'โครงลวด', icon: Grid3x3 },
  { id: 'plasma', label: 'พลาสม่า', icon: Flame },
];

export function HoloEarthApp() {
  const { theme, active3DCore, setActive3DCore, backdrop3DEnabled, setBackdrop3DEnabled } =
    useOSStore();
  const [modelId, setModelId] = useState<HoloLabModelId>(active3DCore);
  const [shaderMode, setShaderMode] = useState<HoloLabShaderMode>('hologram');
  const [zoom, setZoom] = useState<number>(1.04);
  const [speed, setSpeed] = useState<number>(1.0);
  const [energy, setEnergy] = useState<number>(1.1);
  const [autoOrbit, setAutoOrbit] = useState<boolean>(true);
  const [applyFeedback, setApplyFeedback] = useState<string | null>(null);

  const activeModelDef = LAB_MODELS.find((m) => m.id === modelId) ?? LAB_MODELS[0];
  const isBackdropCompatible = isValidCore3DId(modelId);
  const isAlreadyActiveBackdrop = isBackdropCompatible && active3DCore === modelId && backdrop3DEnabled;

  const handleSetAsBackdrop = () => {
    if (!isValidCore3DId(modelId)) {
      setApplyFeedback('โดรนลาดตระเวนรองรับเฉพาะโหมดสำรวจในห้องแล็บ 3 มิติ');
      return;
    }
    if (!backdrop3DEnabled) {
      setBackdrop3DEnabled(true);
    }
    setActive3DCore(modelId);
    setApplyFeedback(`ตั้ง "${activeModelDef.label}" เป็นฉากหลัง OS แล้ว`);
  };

  return (
    <div className="h-full w-full flex flex-col overflow-hidden relative bg-[#040a1a]/60">
      {/* Top Bar: 4 Procedural 3D Model Selector + 3 Shader Modes */}
      <div className="shrink-0 flex flex-col gap-2 px-3.5 pt-3 pb-2 border-b border-cyan-200/15 bg-slate-950/35 z-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="flex flex-wrap items-center gap-1"
            role="tablist"
            aria-label="เลือกโมเดล 3 มิติ"
          >
            {LAB_MODELS.map(({ id, label, icon: Icon }) => {
              const active = modelId === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`hololab-model-${id}`}
                  onClick={() => {
                    playTap();
                    setModelId(id);
                    setApplyFeedback(null);
                  }}
                  className={`sxn-pressable inline-flex items-center gap-1.5 px-2.5 h-7 rounded-full text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-cyan-400/25 text-white border-cyan-200/50 shadow-[0_0_14px_rgba(34,211,238,0.3)]'
                      : 'bg-white/5 text-slate-200/80 border-white/10 hover:text-white hover:bg-white/15'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* 1-tap Set as OS Backdrop button */}
          <button
            type="button"
            data-testid="hololab-set-backdrop-btn"
            onClick={handleSetAsBackdrop}
            className={`sxn-pressable inline-flex items-center gap-1.5 px-3 h-7 rounded-full text-xs font-semibold border shrink-0 ${
              isAlreadyActiveBackdrop
                ? 'bg-emerald-500/25 border-emerald-300/45 text-emerald-100'
                : isBackdropCompatible
                  ? 'bg-cyan-400/25 hover:bg-cyan-400/35 border-cyan-200/50 text-white'
                  : 'bg-white/10 border-white/15 text-slate-300'
            }`}
          >
            {isAlreadyActiveBackdrop ? (
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <MonitorCheck className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {isAlreadyActiveBackdrop ? 'ฉากหลัง OS ปัจจุบัน' : 'ตั้งเป็นฉากหลัง OS'}
            </span>
          </button>
        </div>

        {/* Second row: 3 Live Shader/Render Modes + Auto-Orbit Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="inline-flex items-center gap-1 p-0.5 rounded-full bg-white/5 border border-white/15"
            role="tablist"
            aria-label="โหมดเฉดเดอร์ 3 มิติ"
          >
            {SHADER_MODES.map(({ id, label, icon: Icon }) => {
              const active = shaderMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`hololab-shader-${id}`}
                  onClick={() => {
                    playTap();
                    setShaderMode(id);
                  }}
                  className={`sxn-pressable inline-flex items-center gap-1 px-2.5 h-6 rounded-full text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-purple-500/35 text-white border border-purple-200/45'
                      : 'text-slate-200/80 border border-transparent hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3 h-3" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="hololab-autoorbit-toggle"
              aria-pressed={autoOrbit}
              onClick={() => {
                playTap();
                setAutoOrbit((prev) => !prev);
              }}
              className={`sxn-pressable inline-flex items-center gap-1.5 px-2.5 h-6 rounded-full text-[11px] font-medium border ${
                autoOrbit
                  ? 'bg-emerald-500/20 border-emerald-300/40 text-emerald-100'
                  : 'bg-white/10 border-white/15 text-slate-300'
              }`}
            >
              <Orbit className="w-3 h-3" aria-hidden="true" />
              <span>หมุนอัตโนมัติ: {autoOrbit ? 'เปิด' : 'ปิด'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Three.js Interactive 3D Viewport */}
      <div className="flex-1 min-h-0 relative flex items-center justify-center overflow-hidden">
        {/* Corner HUD Telemetry Overlay (pointer-events-none) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-2.5 left-3.5 right-3.5 flex items-center justify-between text-[10px] font-mono text-cyan-200/80 z-10"
        >
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-slate-950/50 border border-cyan-300/25">
            <Cpu className="w-3 h-3 text-cyan-300" />
            {activeModelDef.code} · {activeModelDef.subtitle}
          </span>
          <span className="hidden sm:inline px-2 py-0.5 rounded-full bg-slate-950/50 border border-emerald-300/25 text-emerald-200">
            ลากเพื่อหมุน · ซูมได้ · 1 WebGL Guard
          </span>
        </div>

        <HoloLabCanvas
          modelId={modelId}
          shaderMode={shaderMode}
          theme={theme}
          zoom={zoom}
          onZoomChange={setZoom}
          speed={speed}
          energy={energy}
          autoOrbit={autoOrbit}
        />

        {applyFeedback ? (
          <div
            role="status"
            data-testid="hololab-feedback"
            className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-slate-950/80 border border-cyan-300/40 text-[11px] font-medium text-cyan-100 whitespace-nowrap max-w-[92%] truncate"
          >
            {applyFeedback}
          </div>
        ) : null}
      </div>

      {/* Bottom Sliders: Speed, Energy Intensity & Zoom */}
      <div className="shrink-0 grid grid-cols-1 sm:grid-cols-3 gap-2.5 px-4 py-2.5 border-t border-cyan-200/15 bg-slate-950/45">
        <div className="flex items-center gap-2 min-w-0">
          <Gauge className="w-3.5 h-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
          <label htmlFor="hololab-speed-slider" className="text-[11px] text-slate-200 shrink-0">
            ความเร็ว
          </label>
          <input
            id="hololab-speed-slider"
            type="range"
            min={0.2}
            max={2.4}
            step={0.1}
            value={speed}
            data-testid="hololab-speed-slider"
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            className="sxn-slider flex-1 min-w-0"
          />
          <span className="text-[11px] font-mono text-cyan-100 tabular-nums w-8 text-right shrink-0">
            {speed.toFixed(1)}x
          </span>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <Zap className="w-3.5 h-3.5 text-purple-300 shrink-0" aria-hidden="true" />
          <label htmlFor="hololab-energy-slider" className="text-[11px] text-slate-200 shrink-0">
            พลังงาน
          </label>
          <input
            id="hololab-energy-slider"
            type="range"
            min={0.4}
            max={1.8}
            step={0.1}
            value={energy}
            data-testid="hololab-energy-slider"
            onChange={(e) => setEnergy(parseFloat(e.target.value))}
            className="sxn-slider flex-1 min-w-0"
          />
          <span className="text-[11px] font-mono text-purple-100 tabular-nums w-9 text-right shrink-0">
            {Math.round(energy * 100)}%
          </span>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <ZoomIn className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
          <label htmlFor="hololab-zoom-slider" className="text-[11px] text-slate-200 shrink-0">
            ซูม
          </label>
          <input
            id="hololab-zoom-slider"
            type="range"
            min={0.7}
            max={1.5}
            step={0.02}
            value={zoom}
            data-testid="earth-zoom-slider"
            onChange={(e) => setZoom(parseFloat(e.target.value))}
            className="sxn-slider flex-1 min-w-0"
          />
          <span className="text-[11px] font-mono text-emerald-100 tabular-nums w-9 text-right shrink-0">
            {Math.round(zoom * 100)}%
          </span>
        </div>
      </div>
    </div>
  );
}
