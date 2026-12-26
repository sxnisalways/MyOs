import { useState } from 'react';
import { Globe2, Orbit, Sparkles, ZoomIn } from 'lucide-react';
import { HoloEarthCanvas, type HoloEarthMode } from '../components/os/HoloEarthCanvas';

const MODES: ReadonlyArray<{ id: HoloEarthMode; label: string; icon: typeof Globe2 }> = [
  { id: 'hologram', label: 'โฮโลแกรม', icon: Globe2 },
  { id: 'atmosphere', label: 'บรรยากาศ', icon: Sparkles },
  { id: 'orbit', label: 'วงโคจร', icon: Orbit },
];

export function HoloEarthApp() {
  const [mode, setMode] = useState<HoloEarthMode>('hologram');
  const [zoom, setZoom] = useState<number>(1.02);

  return (
    <div className="h-full w-full flex flex-col overflow-hidden relative">
      {/* Mode Switcher Bar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 pt-3 pb-2 z-10">
        <div
          className="inline-flex items-center gap-1 p-1 rounded-full bg-white/10 border border-white/15"
          role="tablist"
          aria-label="โหมดลูกโลกโฮโลแกรม"
        >
          {MODES.map(({ id, label, icon: Icon }) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`earth-mode-${id}`}
                onClick={() => setMode(id)}
                className={`sxn-pressable inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  active
                    ? 'bg-cyan-400/28 text-white border border-cyan-200/45 shadow-[0_0_16px_rgba(34,211,238,0.28)]'
                    : 'text-slate-200/80 border border-transparent hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-200 bg-emerald-500/15 border border-emerald-300/30 px-2.5 py-1 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 shadow-[0_0_6px_#6ee7b7]" aria-hidden="true" />
          หมุนด้วยมือได้
        </span>
      </div>

      {/* Main Interactive 2D-Projected 3D Globe */}
      <div className="flex-1 min-h-0 relative flex items-center justify-center">
        <HoloEarthCanvas mode={mode} zoom={zoom} interactive className="max-h-full" />
      </div>

      {/* Bottom Zoom Bar */}
      <div className="shrink-0 flex items-center gap-3 px-5 py-3 border-t border-white/12 bg-slate-950/25">
        <ZoomIn className="w-4 h-4 text-cyan-200 shrink-0" aria-hidden="true" />
        <label htmlFor="earth-zoom-slider" className="text-xs text-slate-200 shrink-0">
          ซูม
        </label>
        <input
          id="earth-zoom-slider"
          type="range"
          min={0.75}
          max={1.32}
          step={0.02}
          value={zoom}
          data-testid="earth-zoom-slider"
          onChange={(e) => setZoom(parseFloat(e.target.value))}
          className="sxn-slider flex-1 min-w-0"
        />
        <span className="text-xs font-mono text-cyan-100 tabular-nums w-10 text-right shrink-0">
          {Math.round(zoom * 100)}%
        </span>
      </div>
    </div>
  );
}
