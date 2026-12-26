import { audioEngine } from './audioEngine';

let uiSfxEnabled = true;
let unlockRegistered = false;

function registerGestureUnlock() {
  if (unlockRegistered || typeof window === 'undefined') return;
  unlockRegistered = true;

  const unlock = () => {
    try {
      audioEngine.getSharedContext();
    } catch {
      // Ignore AudioContext unlock errors on restricted browsers
    }
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };

  window.addEventListener('pointerdown', unlock, { passive: true, once: true });
  window.addEventListener('keydown', unlock, { passive: true, once: true });
}

if (typeof window !== 'undefined') {
  registerGestureUnlock();
}

export function setUiSfxEnabled(enabled: boolean): void {
  uiSfxEnabled = enabled;
}

export function isUiSfxEnabled(): boolean {
  return uiSfxEnabled;
}

function getReadyContext(): AudioContext | null {
  if (!uiSfxEnabled || typeof window === 'undefined') return null;
  const ctx = audioEngine.getSharedContext();
  if (!ctx) return null;
  return ctx;
}

function safeDisconnect(nodes: AudioNode[]): void {
  for (const node of nodes) {
    try {
      node.disconnect();
    } catch {
      // Ignore already disconnected nodes
    }
  }
}

export function playTap(): void {
  try {
    const ctx = getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.032);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => safeDisconnect([osc, gain]);
    osc.start(now);
    osc.stop(now + 0.04);
  } catch {
    // Gracefully ignore audio errors
  }
}

export function playWindowOpen(): void {
  try {
    const ctx = getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(523.25, now); // C5
    osc1.frequency.exponentialRampToValueAtTime(783.99, now + 0.14); // G5

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(783.99, now + 0.03); // G5
    osc2.frequency.exponentialRampToValueAtTime(1046.5, now + 0.15); // C6

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.155);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc2.onended = () => safeDisconnect([osc1, osc2, gain]);
    osc1.start(now);
    osc2.start(now + 0.03);
    osc1.stop(now + 0.15);
    osc2.stop(now + 0.16);
  } catch {
    // Gracefully ignore audio errors
  }
}

export function playWindowClose(): void {
  try {
    const ctx = getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.12);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => safeDisconnect([osc, gain]);
    osc.start(now);
    osc.stop(now + 0.13);
  } catch {
    // Gracefully ignore audio errors
  }
}

export function playToggle(): void {
  try {
    const ctx = getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1180, now);
    osc.frequency.exponentialRampToValueAtTime(1560, now + 0.042);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => safeDisconnect([osc, gain]);
    osc.start(now);
    osc.stop(now + 0.05);
  } catch {
    // Gracefully ignore audio errors
  }
}

const PENTATONIC_SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66] as const;

export function playOrbPickup(combo: number): void {
  try {
    const ctx = getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const idx = Math.min(PENTATONIC_SCALE.length - 1, Math.max(0, Math.floor(combo) - 1));
    const baseFreq = PENTATONIC_SCALE[idx];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.09);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => safeDisconnect([osc, gain]);
    osc.start(now);
    osc.stop(now + 0.12);
  } catch {
    // Gracefully ignore audio errors
  }
}

export function playNovaPulse(): void {
  try {
    const ctx = getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Radiant ascending synth sweep
    const osc = ctx.createOscillator();
    const sweepGain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.28);

    const sweepFilter = ctx.createBiquadFilter();
    sweepFilter.type = 'lowpass';
    sweepFilter.frequency.setValueAtTime(1400, now);
    sweepFilter.frequency.exponentialRampToValueAtTime(3200, now + 0.22);

    sweepGain.gain.setValueAtTime(0.0001, now);
    sweepGain.gain.linearRampToValueAtTime(0.065, now + 0.03);
    sweepGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

    osc.connect(sweepFilter);
    sweepFilter.connect(sweepGain);
    sweepGain.connect(ctx.destination);

    // Filtered noise shockwave whoosh
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * 0.32));
    const noiseBuffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.24);
    filter.Q.value = 1.6;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.08, now + 0.04);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);

    osc.onended = () => safeDisconnect([osc, sweepFilter, sweepGain]);
    noise.onended = () => safeDisconnect([noise, filter, noiseGain]);

    osc.start(now);
    noise.start(now);
    osc.stop(now + 0.33);
    noise.stop(now + 0.33);
  } catch {
    // Gracefully ignore audio errors
  }
}

export function playGameOver(): void {
  try {
    const ctx = getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(520, now);
    osc1.frequency.exponentialRampToValueAtTime(140, now + 0.33);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(390, now);
    osc2.frequency.exponentialRampToValueAtTime(105, now + 0.33);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.33);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.onended = () => safeDisconnect([osc1, osc2, filter, gain]);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.35);
    osc2.stop(now + 0.35);
  } catch {
    // Gracefully ignore audio errors
  }
}

export function playFocusComplete(): void {
  try {
    const ctx = getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.09;
      const stop = start + 0.56;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, start);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2, start);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.value = 0.22;

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.05, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);

      osc1.connect(gain);
      osc2.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(ctx.destination);

      osc1.onended = () => safeDisconnect([osc1, osc2, overtoneGain, gain]);
      osc1.start(start);
      osc2.start(start);
      osc1.stop(stop);
      osc2.stop(stop);
    });
  } catch {
    // Gracefully ignore audio errors
  }
}
