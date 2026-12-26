import { useEffect, useState } from 'react';

export type TrackId = 'nebula-drift' | 'midnight-rain' | 'cyber-calm';

export interface SpatialTrack {
  id: TrackId;
  title: string;
  subtitle: string;
  gradient: string;
  accentColor: string;
  bpmLabel: string;
  durationSec: number;
}

export const SPATIAL_TRACKS: readonly SpatialTrack[] = [
  {
    id: 'nebula-drift',
    title: 'Nebula Drift',
    subtitle: 'คลื่นอวกาศนุ่มลึก',
    gradient: 'linear-gradient(135deg, #22d3ee 0%, #818cf8 48%, #f472b6 100%)',
    accentColor: '#22d3ee',
    bpmLabel: 'Ambient',
    durationSec: 275,
  },
  {
    id: 'midnight-rain',
    title: 'Midnight Rain',
    subtitle: 'สายฝนยามค่ำคืน',
    gradient: 'linear-gradient(135deg, #38bdf8 0%, #2dd4bf 52%, #1d4ed8 100%)',
    accentColor: '#38bdf8',
    bpmLabel: 'Lo-fi Rain',
    durationSec: 240,
  },
  {
    id: 'cyber-calm',
    title: 'Cyber Calm',
    subtitle: 'ซินธ์สงบเรืองแสง',
    gradient: 'linear-gradient(135deg, #a855f7 0%, #ec4899 52%, #06b6d4 100%)',
    accentColor: '#c084fc',
    bpmLabel: 'Synth Chill',
    durationSec: 210,
  },
] as const;

export interface AudioEngineSnapshot {
  isPlaying: boolean;
  trackIndex: number;
  track: SpatialTrack;
  volume: number;
  elapsedSec: number;
  available: boolean;
  errorMessage: string | null;
}

class SpatialAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private cleanupNodes: Array<() => void> = [];
  private listeners = new Set<(snap: AudioEngineSnapshot) => void>();
  private progressTimer: number | null = null;

  private isPlaying = false;
  private trackIndex = 0;
  private volume = 0.55;
  private elapsedSec = 0;
  private available = true;
  private errorMessage: string | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        this.available = false;
      }
    }
  }

  public getSnapshot(): AudioEngineSnapshot {
    return {
      isPlaying: this.isPlaying,
      trackIndex: this.trackIndex,
      track: SPATIAL_TRACKS[this.trackIndex] ?? SPATIAL_TRACKS[0],
      volume: this.volume,
      elapsedSec: this.elapsedSec,
      available: this.available,
      errorMessage: this.errorMessage,
    };
  }

  public subscribe(listener: (snap: AudioEngineSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      this.available = false;
      this.errorMessage = 'เบราว์เซอร์นี้ไม่รองรับ Web Audio API';
      return null;
    }

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.volume * 0.35;
        this.masterGain.connect(this.ctx.destination);
      } catch {
        this.available = false;
        this.errorMessage = 'ไม่สามารถเปิดระบบเสียงได้ในขณะนี้';
        return null;
      }
    }
    return this.ctx;
  }

  public getSharedContext(): AudioContext | null {
    try {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume().catch(() => {
          // Ignore resume rejection before user gesture
        });
      }
      return ctx;
    } catch {
      return null;
    }
  }

  private stopActiveSound() {
    this.cleanupNodes.forEach((fn) => {
      try {
        fn();
      } catch {
        // Ignore already-stopped nodes
      }
    });
    this.cleanupNodes = [];
  }

  private startProgressTimer() {
    this.stopProgressTimer();
    this.progressTimer = window.setInterval(() => {
      if (!this.isPlaying) return;
      const track = SPATIAL_TRACKS[this.trackIndex] ?? SPATIAL_TRACKS[0];
      this.elapsedSec += 1;
      if (this.elapsedSec >= track.durationSec) {
        this.elapsedSec = 0;
      }
      this.emit();
    }, 1000);
  }

  private stopProgressTimer() {
    if (this.progressTimer !== null) {
      window.clearInterval(this.progressTimer);
      this.progressTimer = null;
    }
  }

  private buildTrackGraph(ctx: AudioContext, dest: GainNode, trackId: TrackId) {
    this.stopActiveSound();

    const trackBus = ctx.createGain();
    trackBus.gain.setValueAtTime(0.0001, ctx.currentTime);
    trackBus.gain.exponentialRampToValueAtTime(1.0, ctx.currentTime + 0.8);
    trackBus.connect(dest);

    const stopList: Array<() => void> = [];

    if (trackId === 'nebula-drift') {
      // Warm detuned ambient chord pad (Cmaj9 floating voicings)
      const freqs = [130.81, 196.0, 246.94, 293.66, 392.0];
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      filter.Q.value = 1.2;
      filter.connect(trackBus);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.08;
      lfoGain.gain.value = 260;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      stopList.push(() => lfo.stop());

      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        osc.detune.value = (i - 2) * 5;
        g.gain.value = i === 0 ? 0.24 : 0.11;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        stopList.push(() => osc.stop());
      });
    } else if (trackId === 'midnight-rain') {
      // Gentle pink-ish rain noise + warm distant Rhodes-like drone
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < bufferSize; i += 1) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        output[i] = (b0 + b1 + b2 + white * 0.015) * 1.4;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 1150;
      rainFilter.Q.value = 0.45;

      const rainGain = ctx.createGain();
      rainGain.gain.value = 0.42;

      noise.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(trackBus);
      noise.start();
      stopList.push(() => noise.stop());

      // Warm sub-chord bed underneath rain
      [146.83, 220.0, 261.63].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        g.gain.value = i === 0 ? 0.14 : 0.08;
        osc.connect(g);
        g.connect(trackBus);
        osc.start();
        stopList.push(() => osc.stop());
      });
    } else {
      // Cyber Calm: Dreamy arpeggiated pulse + silky synth bed
      const bedOsc1 = ctx.createOscillator();
      const bedOsc2 = ctx.createOscillator();
      const bedFilter = ctx.createBiquadFilter();
      const bedGain = ctx.createGain();
      bedOsc1.type = 'sawtooth';
      bedOsc2.type = 'triangle';
      bedOsc1.frequency.value = 110;
      bedOsc2.frequency.value = 164.81;
      bedFilter.type = 'lowpass';
      bedFilter.frequency.value = 420;
      bedGain.gain.value = 0.12;
      bedOsc1.connect(bedFilter);
      bedOsc2.connect(bedFilter);
      bedFilter.connect(bedGain);
      bedGain.connect(trackBus);
      bedOsc1.start();
      bedOsc2.start();
      stopList.push(() => bedOsc1.stop());
      stopList.push(() => bedOsc2.stop());

      const notes = [329.63, 392.0, 493.88, 587.33, 493.88, 392.0];
      let step = 0;
      const arpTimer = window.setInterval(() => {
        if (!this.isPlaying || !this.ctx || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(notes[step % notes.length], now);
        step += 1;
        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.11, now + 0.04);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
        osc.connect(env);
        env.connect(trackBus);
        osc.start(now);
        osc.stop(now + 1.0);
      }, 650);
      stopList.push(() => window.clearInterval(arpTimer));
    }

    stopList.push(() => {
      try {
        trackBus.disconnect();
      } catch {
        // Ignore disconnect error
      }
    });

    this.cleanupNodes = stopList;
  }

  public async play() {
    this.errorMessage = null;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) {
      // Visual-only fallback if AudioContext is unavailable
      this.isPlaying = true;
      this.startProgressTimer();
      this.emit();
      return;
    }

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
    } catch {
      // Ignore autoplay resume rejection gracefully
    }

    const track = SPATIAL_TRACKS[this.trackIndex] ?? SPATIAL_TRACKS[0];
    this.isPlaying = true;
    this.buildTrackGraph(ctx, this.masterGain, track.id);
    this.startProgressTimer();
    this.emit();
  }

  public pause() {
    this.isPlaying = false;
    this.stopActiveSound();
    this.stopProgressTimer();
    this.emit();
  }

  public togglePlay() {
    if (this.isPlaying) {
      this.pause();
    } else {
      void this.play();
    }
  }

  public selectTrack(index: number, autoPlay = this.isPlaying) {
    const safeIdx = ((index % SPATIAL_TRACKS.length) + SPATIAL_TRACKS.length) % SPATIAL_TRACKS.length;
    this.trackIndex = safeIdx;
    this.elapsedSec = 0;
    if (autoPlay) {
      void this.play();
    } else {
      this.emit();
    }
  }

  public nextTrack() {
    this.selectTrack(this.trackIndex + 1, this.isPlaying);
  }

  public prevTrack() {
    this.selectTrack(this.trackIndex - 1, this.isPlaying);
  }

  public setVolume(value: number) {
    const clamped = Math.min(1, Math.max(0, value));
    this.volume = clamped;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(clamped * 0.35, this.ctx.currentTime, 0.04);
    }
    this.emit();
  }
}

export const audioEngine = new SpatialAudioEngine();

export function useAudioEngine(): AudioEngineSnapshot {
  const [snap, setSnap] = useState<AudioEngineSnapshot>(() => audioEngine.getSnapshot());

  useEffect(() => {
    return audioEngine.subscribe(setSnap);
  }, []);

  return snap;
}

export function formatTrackTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
