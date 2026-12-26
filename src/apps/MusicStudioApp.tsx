import { Headphones, Pause, Play, SkipBack, SkipForward, Volume2 } from 'lucide-react';
import { WaveformBars } from '../components/os/WaveformBars';
import {
  SPATIAL_TRACKS,
  audioEngine,
  formatTrackTime,
  useAudioEngine,
} from '../utils/audioEngine';

export function MusicStudioApp() {
  const snap = useAudioEngine();
  const progressPct = Math.min(100, (snap.elapsedSec / Math.max(1, snap.track.durationSec)) * 100);

  return (
    <div className="sxn-scroll h-full w-full p-4 sm:p-5 flex flex-col gap-4">
      {/* Now Playing Hero Glass Card */}
      <div className="sxn-glass-card rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4">
        <div
          className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl shrink-0 flex items-center justify-center border border-white/30 shadow-[0_14px_34px_rgba(168,85,247,0.35)]"
          style={{ background: snap.track.gradient }}
        >
          <div className="w-11 h-11 rounded-full bg-slate-950/35 backdrop-blur-sm border border-white/35 flex items-center justify-center text-white">
            <Headphones className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="flex-1 min-w-0 w-full flex flex-col gap-2 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-cyan-200/90">{snap.track.bpmLabel}</div>
              <h2 className="text-lg font-semibold text-white truncate">{snap.track.title}</h2>
              <p className="text-xs text-slate-200/80">{snap.track.subtitle}</p>
            </div>
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border shrink-0 ${
                snap.isPlaying
                  ? 'bg-cyan-400/20 border-cyan-200/40 text-cyan-100'
                  : 'bg-white/10 border-white/15 text-slate-200'
              }`}
            >
              {snap.isPlaying ? 'กำลังเล่น' : 'หยุดชั่วคราว'}
            </span>
          </div>

          <WaveformBars isPlaying={snap.isPlaying} bars={18} heightClass="h-8" />

          {/* Progress Bar */}
          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-200/80 tabular-nums">
            <span>{formatTrackTime(snap.elapsedSec)}</span>
            <div className="flex-1 h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${progressPct}%`,
                  background: 'linear-gradient(90deg, #22d3ee 0%, #a855f7 65%, #f472b6 100%)',
                }}
              />
            </div>
            <span>{formatTrackTime(snap.track.durationSec)}</span>
          </div>
        </div>
      </div>

      {/* Transport & Volume Controls */}
      <div className="sxn-glass-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="เพลงก่อนหน้า"
            data-testid="music-prev-btn"
            onClick={() => audioEngine.prevTrack()}
            className="sxn-pressable w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white"
          >
            <SkipBack className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={snap.isPlaying ? 'หยุดเพลง' : 'เล่นเพลง'}
            data-testid="music-play-btn"
            onClick={() => audioEngine.togglePlay()}
            className="sxn-pressable w-12 h-12 rounded-full flex items-center justify-center text-white border border-white/35 shadow-[0_0_24px_rgba(34,211,238,0.42)]"
            style={{
              background: 'linear-gradient(135deg, #22d3ee 0%, #818cf8 55%, #ec4899 100%)',
            }}
          >
            {snap.isPlaying ? (
              <Pause className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Play className="w-5 h-5 ml-0.5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            aria-label="เพลงถัดไป"
            data-testid="music-next-btn"
            onClick={() => audioEngine.nextTrack()}
            className="sxn-pressable w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white"
          >
            <SkipForward className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2.5 flex-1 min-w-[160px] max-w-[240px]">
          <Volume2 className="w-4 h-4 text-cyan-200 shrink-0" aria-hidden="true" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={snap.volume}
            aria-label="ระดับเสียง"
            data-testid="music-volume-slider"
            onChange={(e) => audioEngine.setVolume(parseFloat(e.target.value))}
            className="sxn-slider flex-1 min-w-0"
          />
          <span className="text-xs font-mono text-slate-100 tabular-nums w-9 text-right">
            {Math.round(snap.volume * 100)}%
          </span>
        </div>
      </div>

      {snap.errorMessage ? (
        <p className="text-xs text-amber-200 bg-amber-500/15 border border-amber-300/30 rounded-xl px-3 py-2">
          {snap.errorMessage}
        </p>
      ) : null}

      {/* Track Selector Cards */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-slate-200/90 px-1">เลือกบรรยากาศเสียง</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {SPATIAL_TRACKS.map((track, idx) => {
            const active = idx === snap.trackIndex;
            return (
              <button
                key={track.id}
                type="button"
                data-testid={`music-track-${track.id}`}
                onClick={() => audioEngine.selectTrack(idx, true)}
                className={`sxn-pressable flex items-center gap-3 p-2.5 rounded-2xl border text-left transition-all ${
                  active
                    ? 'bg-white/20 border-cyan-200/50 shadow-[0_10px_24px_-8px_rgba(34,211,238,0.4)]'
                    : 'bg-white/8 border-white/15 hover:bg-white/15'
                }`}
              >
                <span
                  className="w-10 h-10 rounded-xl shrink-0 border border-white/25"
                  style={{ background: track.gradient }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{track.title}</div>
                  <div className="text-[11px] text-slate-200/75 truncate">{track.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
