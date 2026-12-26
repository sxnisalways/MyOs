import { useState } from 'react';
import { Music2, Radio, Sliders } from 'lucide-react';

const PAD_NOTES = ['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5'];

export function MusicStudioApp() {
  const [selectedPad, setSelectedPad] = useState<string>('C4');

  return (
    <div className="sxn-scroll h-full w-full p-4 sm:p-5 space-y-4">
      <div className="rounded-2xl p-4 bg-gradient-to-br from-cyan-500/15 via-slate-900/50 to-emerald-500/12 border border-sky-200/18 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-500 to-emerald-400 flex items-center justify-center text-slate-950 shrink-0">
            <Music2 className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-100">Spatial Music Studio</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Ready for TASK-002 Web Audio synthesizer engine.
            </p>
          </div>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/15 border border-emerald-400/35 text-emerald-100 shrink-0">
          <Radio className="w-3 h-3" aria-hidden="true" />
          Standby
        </span>
      </div>

      <div className="rounded-xl p-3.5 bg-slate-900/45 border border-sky-100/12 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
            <Sliders className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
            Pentatonic Pad Layout Preview
          </div>
          <span className="text-xs font-mono text-cyan-200">Note: {selectedPad}</span>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {PAD_NOTES.map((note) => {
            const active = selectedPad === note;
            return (
              <button
                key={note}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedPad(note)}
                className={`sxn-pressable min-h-[48px] rounded-xl font-mono text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-cyan-500/25 border-cyan-300/60 text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.22)]'
                    : 'bg-slate-950/55 border-sky-100/12 text-slate-300 hover:bg-slate-800/70'
                }`}
              >
                {note}
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-400">
          Zero audio contexts allocated until TASK-002 to preserve idle RAM on iPad Safari.
        </p>
      </div>
    </div>
  );
}
