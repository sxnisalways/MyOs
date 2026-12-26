import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  ARCADE_SKINS,
  type ArcadeSkinDefinition,
  type ArcadeSkinId,
} from '../constants/osConstants';
import { useOSStore } from '../store/useOSStore';
import {
  playGameOver,
  playNovaPulse,
  playOrbPickup,
  playTap,
} from '../utils/uiSoundFx';

type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

interface Star {
  x: number;
  y: number;
  z: number;
  speed: number;
}

interface Orb {
  x: number;
  y: number;
  r: number;
  vy: number;
  phase: number;
}

interface HazardDrone {
  x: number;
  y: number;
  vx: number;
  r: number;
  vy: number;
  phase: number;
}

interface BarrierGate {
  y: number;
  gapX: number;
  gapW: number;
  vx: number;
  vy: number;
  h: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  life: number;
  text: string;
  color: string;
}

interface TrailPoint {
  x: number;
  y: number;
}

interface GameSim {
  w: number;
  h: number;
  shipX: number;
  shipY: number;
  targetX: number;
  bank: number;
  score: number;
  combo: number;
  maxCombo: number;
  comboTimer: number;
  novaCharge: number; // 0..100
  novaWaveRadius: number; // >0 while expanding
  novaWaveOriginX: number;
  novaWaveOriginY: number;
  elapsed: number;
  distanceAcc: number;
  gridOffset: number;
  shake: number;
  orbSpawnTimer: number;
  droneSpawnTimer: number;
  gateSpawnTimer: number;
  stars: Star[];
  orbs: Orb[];
  drones: HazardDrone[];
  gates: BarrierGate[];
  particles: Particle[];
  floats: FloatingText[];
  trail: TrailPoint[];
  keys: { left: boolean; right: boolean };
  pointerActive: boolean;
}

const MAX_PARTICLES = 80;
const SHIP_RADIUS = 14;

function getComboMultiplier(combo: number): number {
  if (combo >= 10) return 5;
  if (combo >= 6) return 3;
  if (combo >= 3) return 2;
  return 1;
}

function getSkin(skinId: ArcadeSkinId): ArcadeSkinDefinition {
  return ARCADE_SKINS.find((s) => s.id === skinId) ?? ARCADE_SKINS[0];
}

function makeStars(count: number): Star[] {
  const out: Star[] = [];
  for (let i = 0; i < count; i += 1) {
    out.push({
      x: Math.random() * 2 - 1,
      y: Math.random() * 2 - 1,
      z: Math.random() * 0.9 + 0.1,
      speed: Math.random() * 0.35 + 0.25,
    });
  }
  return out;
}

function createInitialSim(w: number, h: number, starCount: number): GameSim {
  const cx = w / 2;
  const cy = h * 0.78;
  return {
    w,
    h,
    shipX: cx,
    shipY: cy,
    targetX: cx,
    bank: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    comboTimer: 0,
    novaCharge: 25,
    novaWaveRadius: 0,
    novaWaveOriginX: cx,
    novaWaveOriginY: cy,
    elapsed: 0,
    distanceAcc: 0,
    gridOffset: 0,
    shake: 0,
    orbSpawnTimer: 0.35,
    droneSpawnTimer: 1.45,
    gateSpawnTimer: 3.1,
    stars: makeStars(starCount),
    orbs: [],
    drones: [],
    gates: [],
    particles: [],
    floats: [],
    trail: [],
    keys: { left: false, right: false },
    pointerActive: false,
  };
}

function pushParticles(
  sim: GameSim,
  x: number,
  y: number,
  color: string,
  count: number,
  speedScale: number
) {
  for (let i = 0; i < count; i += 1) {
    if (sim.particles.length >= MAX_PARTICLES) {
      sim.particles.shift();
    }
    const angle = Math.random() * Math.PI * 2;
    const speed = (0.4 + Math.random() * 1.1) * speedScale;
    const life = 0.28 + Math.random() * 0.34;
    sim.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life,
      maxLife: life,
      color,
      size: 2 + Math.random() * 2.4,
    });
  }
}

export function ArcadeGameApp() {
  const { arcadeStats, ecoMode, recordArcadeRun, selectArcadeSkin } = useOSStore();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [hud, setHud] = useState({
    score: 0,
    combo: 0,
    multiplier: 1,
    novaCharge: 25,
  });
  const [lastRun, setLastRun] = useState({
    score: 0,
    maxCombo: 0,
    isNewRecord: false,
  });

  const phaseRef = useRef<GamePhase>('title');
  const ecoRef = useRef<boolean>(ecoMode);
  const skinRef = useRef<ArcadeSkinDefinition>(getSkin(arcadeStats.selectedSkin));
  const highScoreRef = useRef<number>(arcadeStats.highScore);
  const recordRunRef = useRef(recordArcadeRun);
  const simRef = useRef<GameSim>(createInitialSim(560, 400, ecoMode ? 26 : 52));
  const lastHudSyncRef = useRef<number>(0);

  phaseRef.current = phase;
  ecoRef.current = ecoMode;
  skinRef.current = getSkin(arcadeStats.selectedSkin);
  highScoreRef.current = arcadeStats.highScore;
  recordRunRef.current = recordArcadeRun;

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const syncHud = useCallback((sim: GameSim, force = false) => {
    const now = performance.now();
    if (!force && now - lastHudSyncRef.current < 85) return;
    lastHudSyncRef.current = now;
    setHud({
      score: Math.floor(sim.score),
      combo: sim.combo,
      multiplier: getComboMultiplier(sim.combo),
      novaCharge: Math.min(100, Math.round(sim.novaCharge)),
    });
  }, []);

  const drawFrame = useCallback((sim: GameSim) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = sim.w;
    const h = sim.h;
    const skin = skinRef.current;
    const eco = ecoRef.current;

    ctx.save();

    // Subtle screen shake (disabled in Eco Mode)
    if (!eco && sim.shake > 0.2) {
      const sx = (Math.random() * 2 - 1) * sim.shake;
      const sy = (Math.random() * 2 - 1) * sim.shake;
      ctx.translate(sx, sy);
    }

    // Background deep cosmic gradient
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#04081a');
    bg.addColorStop(0.5, '#0b102d');
    bg.addColorStop(1, '#130c2e');
    ctx.fillStyle = bg;
    ctx.fillRect(-10, -10, w + 20, h + 20);

    // Horizon neon glow
    const horizonY = h * 0.22;
    const horizonGlow = ctx.createRadialGradient(
      w * 0.5,
      horizonY,
      8,
      w * 0.5,
      horizonY,
      Math.max(w, h) * 0.58
    );
    horizonGlow.addColorStop(0, 'rgba(168, 85, 247, 0.24)');
    horizonGlow.addColorStop(0.45, 'rgba(34, 211, 238, 0.10)');
    horizonGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = horizonGlow;
    ctx.fillRect(0, 0, w, h);

    // Perspective star-tunnel rays & stars
    const cx = w * 0.5;
    const cy = h * 0.28;
    for (let i = 0; i < sim.stars.length; i += 1) {
      const s = sim.stars[i];
      const invZ = 1 / Math.max(0.08, s.z);
      const px = cx + s.x * (w * 0.34) * invZ;
      const py = cy + s.y * (h * 0.42) * invZ;
      if (px < -10 || px > w + 10 || py < -10 || py > h + 10) continue;
      const alpha = Math.min(0.92, (1 - s.z) * 1.15);
      const size = Math.min(3.2, 0.9 + (1 - s.z) * 2.2);
      ctx.fillStyle =
        i % 4 === 0
          ? `rgba(103, 232, 249, ${alpha})`
          : i % 4 === 1
            ? `rgba(244, 114, 182, ${alpha * 0.85})`
            : `rgba(226, 232, 240, ${alpha * 0.85})`;
      ctx.fillRect(px - size / 2, py - size / 2, size, size);
    }

    // Perspective tunnel side grid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 1;
    const cols = 6;
    for (let i = 0; i <= cols; i += 1) {
      const t = i / cols;
      const topX = w * (0.28 + t * 0.44);
      const botX = w * (-0.08 + t * 1.16);
      ctx.beginPath();
      ctx.moveTo(topX, horizonY);
      ctx.lineTo(botX, h);
      ctx.stroke();
    }
    const rows = 6;
    for (let r = 0; r < rows; r += 1) {
      const p = ((r / rows) + sim.gridOffset) % 1;
      const eased = p * p;
      const y = horizonY + eased * (h - horizonY);
      ctx.strokeStyle = `rgba(168, 85, 247, ${0.06 + eased * 0.22})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Barrier Gates (moving neon energy bars with wide safe gap)
    for (let i = 0; i < sim.gates.length; i += 1) {
      const g = sim.gates[i];
      const leftEnd = Math.max(0, g.gapX - g.gapW / 2);
      const rightStart = Math.min(w, g.gapX + g.gapW / 2);

      // Left bar
      if (leftEnd > 2) {
        ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
        ctx.fillRect(0, g.y - g.h / 2 - 3, leftEnd, g.h + 6);
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(0, g.y - g.h / 2, leftEnd, g.h);
        ctx.fillStyle = '#ffe4e6';
        ctx.fillRect(Math.max(0, leftEnd - 4), g.y - g.h / 2 - 1, 4, g.h + 2);
      }

      // Right bar
      if (w - rightStart > 2) {
        ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
        ctx.fillRect(rightStart, g.y - g.h / 2 - 3, w - rightStart, g.h + 6);
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(rightStart, g.y - g.h / 2, w - rightStart, g.h);
        ctx.fillStyle = '#ffe4e6';
        ctx.fillRect(rightStart, g.y - g.h / 2 - 1, 4, g.h + 2);
      }

      // Subtle safe-gap shimmer guide
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.22)';
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(leftEnd, g.y);
      ctx.lineTo(rightStart, g.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Hazard Drones (sweeping neon diamonds)
    for (let i = 0; i < sim.drones.length; i += 1) {
      const d = sim.drones[i];
      const halo = ctx.createRadialGradient(d.x, d.y, 2, d.x, d.y, d.r * 2.1);
      halo.addColorStop(0, 'rgba(244, 63, 94, 0.65)');
      halo.addColorStop(0.55, 'rgba(217, 70, 239, 0.22)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(sim.elapsed * 2.6 + d.phase);
      ctx.beginPath();
      ctx.moveTo(0, -d.r);
      ctx.lineTo(d.r, 0);
      ctx.lineTo(0, d.r);
      ctx.lineTo(-d.r, 0);
      ctx.closePath();
      ctx.fillStyle = '#f43f5e';
      ctx.fill();
      ctx.strokeStyle = '#fecdd3';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    // Luminous Energy Orbs
    for (let i = 0; i < sim.orbs.length; i += 1) {
      const o = sim.orbs[i];
      const pulse = 1 + Math.sin(sim.elapsed * 6 + o.phase) * 0.14;
      const r = o.r * pulse;
      const halo = ctx.createRadialGradient(o.x, o.y, 1, o.x, o.y, r * 2.4);
      halo.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      halo.addColorStop(0.35, 'rgba(34, 211, 238, 0.72)');
      halo.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(o.x, o.y, r * 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(o.x, o.y, r * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }

    // Nova Pulse Shockwave Ring
    if (sim.novaWaveRadius > 0) {
      const maxR = Math.hypot(w, h) * 0.9;
      const alpha = Math.max(0, 1 - sim.novaWaveRadius / maxR);
      ctx.beginPath();
      ctx.arc(sim.novaWaveOriginX, sim.novaWaveOriginY, sim.novaWaveRadius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(103, 232, 249, ${alpha * 0.95})`;
      ctx.lineWidth = 10 * alpha + 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(
        sim.novaWaveOriginX,
        sim.novaWaveOriginY,
        Math.max(4, sim.novaWaveRadius * 0.84),
        0,
        Math.PI * 2
      );
      ctx.strokeStyle = `rgba(217, 70, 239, ${alpha * 0.7})`;
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Glowing Ship Trail
    for (let i = 0; i < sim.trail.length; i += 1) {
      const pt = sim.trail[i];
      const t = (i + 1) / sim.trail.length;
      const radius = 2 + t * 7;
      ctx.globalAlpha = t * 0.55;
      ctx.fillStyle = skin.trail;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y + (sim.trail.length - i) * 3.1, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Spatial Ship
    if (phaseRef.current !== 'gameover') {
      const shipGlow = ctx.createRadialGradient(
        sim.shipX,
        sim.shipY + 2,
        2,
        sim.shipX,
        sim.shipY + 2,
        36
      );
      shipGlow.addColorStop(0, skin.glow);
      shipGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = shipGlow;
      ctx.beginPath();
      ctx.arc(sim.shipX, sim.shipY + 2, 36, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(sim.shipX, sim.shipY);
      ctx.rotate(sim.bank);

      // Engine core flame
      const flameH = 12 + Math.sin(sim.elapsed * 28) * 3;
      ctx.beginPath();
      ctx.moveTo(-6, 10);
      ctx.lineTo(0, 12 + flameH);
      ctx.lineTo(6, 10);
      ctx.closePath();
      ctx.fillStyle = skin.trail;
      ctx.fill();

      // Ship wings & fuselage
      ctx.beginPath();
      ctx.moveTo(0, -19);
      ctx.lineTo(16, 11);
      ctx.lineTo(5, 7);
      ctx.lineTo(0, 12);
      ctx.lineTo(-5, 7);
      ctx.lineTo(-16, 11);
      ctx.closePath();
      ctx.fillStyle = skin.primary;
      ctx.fill();
      ctx.strokeStyle = skin.secondary;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Cockpit highlight
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(4.5, 2);
      ctx.lineTo(0, 5);
      ctx.lineTo(-4.5, 2);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      ctx.restore();
    }

    // Particles
    for (let i = 0; i < sim.particles.length; i += 1) {
      const p = sim.particles[i];
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + alpha * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating Combo / Bonus Texts
    ctx.font = '700 13px "IBM Plex Sans Thai", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < sim.floats.length; i += 1) {
      const f = sim.floats[i];
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.4));
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }, []);

  const triggerGameOver = useCallback(
    (sim: GameSim) => {
      stopLoop();
      const finalScore = Math.floor(sim.score);
      const isNewRecord = finalScore > highScoreRef.current;
      pushParticles(sim, sim.shipX, sim.shipY, '#fb7185', 22, 190);
      pushParticles(sim, sim.shipX, sim.shipY, skinRef.current.primary, 16, 140);
      if (!ecoRef.current) {
        sim.shake = 9;
      }
      playGameOver();
      recordRunRef.current(finalScore, sim.maxCombo);
      setLastRun({
        score: finalScore,
        maxCombo: sim.maxCombo,
        isNewRecord,
      });
      phaseRef.current = 'gameover';
      setPhase('gameover');
      syncHud(sim, true);
      drawFrame(sim);
    },
    [drawFrame, stopLoop, syncHud]
  );

  const triggerNovaPulse = useCallback(() => {
    const sim = simRef.current;
    if (phaseRef.current !== 'playing') return;
    if (sim.novaCharge < 100 || sim.novaWaveRadius > 0) return;

    sim.novaCharge = 0;
    sim.novaWaveRadius = 12;
    sim.novaWaveOriginX = sim.shipX;
    sim.novaWaveOriginY = sim.shipY;
    if (!ecoRef.current) {
      sim.shake = 6;
    }

    let cleared = 0;
    for (let i = 0; i < sim.drones.length; i += 1) {
      pushParticles(sim, sim.drones[i].x, sim.drones[i].y, '#22d3ee', 8, 150);
      cleared += 1;
    }
    sim.drones = [];

    if (sim.gates.length > 0) {
      cleared += sim.gates.length;
      for (let i = 0; i < sim.gates.length; i += 1) {
        pushParticles(sim, sim.w * 0.5, sim.gates[i].y, '#d946ef', 10, 140);
      }
      sim.gates = [];
    }

    const bonus = Math.max(150, cleared * 150);
    sim.score += bonus;
    sim.floats.push({
      x: sim.shipX,
      y: Math.max(40, sim.shipY - 36),
      vy: -55,
      life: 0.95,
      text: `โนวา! +${bonus}`,
      color: '#67e8f9',
    });

    playNovaPulse();
    syncHud(sim, true);
  }, [syncHud]);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const w = Math.max(260, Math.round(rect.width));
    const h = Math.max(220, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const targetW = Math.round(w * dpr);
    const targetH = Math.round(h * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const sim = simRef.current;
    const prevW = sim.w || w;
    sim.w = w;
    sim.h = h;
    sim.shipY = h * 0.78;
    sim.shipX = Math.min(w - 22, Math.max(22, (sim.shipX / prevW) * w));
    sim.targetX = Math.min(w - 22, Math.max(22, (sim.targetX / prevW) * w));
    drawFrame(sim);
  }, [drawFrame]);

  const stepSimulation = useCallback(
    (sim: GameSim, dt: number) => {
      sim.elapsed += dt;
      const speedFactor = 1 + Math.min(1.65, sim.elapsed * 0.022);
      const baseScroll = 175 * speedFactor;

      sim.gridOffset = (sim.gridOffset + dt * (0.55 + speedFactor * 0.25)) % 1;
      sim.distanceAcc += dt * 16 * speedFactor;
      if (sim.distanceAcc >= 1) {
        const add = Math.floor(sim.distanceAcc);
        sim.score += add;
        sim.distanceAcc -= add;
      }

      if (sim.shake > 0) {
        sim.shake = Math.max(0, sim.shake - dt * 24);
      }

      // Keyboard steering
      const keySpeed = 380;
      if (sim.keys.left) sim.targetX -= keySpeed * dt;
      if (sim.keys.right) sim.targetX += keySpeed * dt;
      sim.targetX = Math.min(sim.w - 22, Math.max(22, sim.targetX));

      const prevX = sim.shipX;
      const lerp = 1 - Math.exp(-16 * dt);
      sim.shipX += (sim.targetX - sim.shipX) * lerp;
      const vx = (sim.shipX - prevX) / Math.max(0.001, dt);
      sim.bank += (Math.max(-0.36, Math.min(0.36, vx * 0.00095)) - sim.bank) * Math.min(1, dt * 14);

      // Update trail
      sim.trail.push({ x: sim.shipX, y: sim.shipY + 8 });
      if (sim.trail.length > 14) {
        sim.trail.shift();
      }

      // Update stars
      for (let i = 0; i < sim.stars.length; i += 1) {
        const s = sim.stars[i];
        s.z -= dt * s.speed * speedFactor * 0.65;
        if (s.z <= 0.08) {
          s.x = Math.random() * 2 - 1;
          s.y = Math.random() * 2 - 1;
          s.z = 1;
        }
      }

      // Combo decay
      if (sim.combo > 0) {
        sim.comboTimer -= dt;
        if (sim.comboTimer <= 0) {
          sim.combo = 0;
        }
      }

      // Expanding Nova Pulse wave
      if (sim.novaWaveRadius > 0) {
        sim.novaWaveRadius += dt * 760;
        const maxR = Math.hypot(sim.w, sim.h) * 0.92;
        if (sim.novaWaveRadius > maxR) {
          sim.novaWaveRadius = 0;
        }
      }

      // Spawn orbs in rewarding arcs
      sim.orbSpawnTimer -= dt;
      if (sim.orbSpawnTimer <= 0) {
        sim.orbSpawnTimer = Math.max(0.55, 1.05 - sim.elapsed * 0.008);
        const laneX = 36 + Math.random() * Math.max(40, sim.w - 72);
        const count = Math.random() < 0.35 ? 3 : 1;
        for (let k = 0; k < count; k += 1) {
          sim.orbs.push({
            x: Math.min(sim.w - 28, Math.max(28, laneX + Math.sin(k * 0.9) * 26)),
            y: -18 - k * 34,
            r: 9.5,
            vy: baseScroll * 0.88,
            phase: Math.random() * Math.PI * 2,
          });
        }
      }

      // Spawn sweeping hazard drones
      sim.droneSpawnTimer -= dt;
      if (sim.droneSpawnTimer <= 0) {
        sim.droneSpawnTimer = Math.max(0.62, 1.55 - sim.elapsed * 0.014);
        const droneR = 13 + Math.random() * 3;
        const dir = Math.random() < 0.5 ? -1 : 1;
        sim.drones.push({
          x: 28 + Math.random() * Math.max(40, sim.w - 56),
          y: -24,
          vx: dir * (55 + Math.random() * 75) * Math.min(1.5, speedFactor * 0.85),
          r: droneR,
          vy: baseScroll * (0.98 + Math.random() * 0.16),
          phase: Math.random() * Math.PI * 2,
        });
      }

      // Spawn moving barrier gates with guaranteed safe gap
      sim.gateSpawnTimer -= dt;
      if (sim.gateSpawnTimer <= 0) {
        sim.gateSpawnTimer = Math.max(2.35, 3.8 - sim.elapsed * 0.018);
        const safeGap = Math.max(SHIP_RADIUS * 5.6, Math.min(138, sim.w * 0.3));
        const halfGap = safeGap / 2;
        const minCenter = halfGap + 18;
        const maxCenter = Math.max(minCenter + 10, sim.w - halfGap - 18);
        sim.gates.push({
          y: -16,
          gapX: minCenter + Math.random() * (maxCenter - minCenter),
          gapW: safeGap,
          vx: (Math.random() < 0.5 ? -1 : 1) * (42 + Math.min(55, sim.elapsed * 1.1)),
          vy: baseScroll * 0.78,
          h: 10,
        });
      }

      // Update orbs + pickup collision
      for (let i = sim.orbs.length - 1; i >= 0; i -= 1) {
        const o = sim.orbs[i];
        o.y += o.vy * dt;
        const dist = Math.hypot(o.x - sim.shipX, o.y - sim.shipY);
        if (dist < o.r + SHIP_RADIUS + 8) {
          sim.combo += 1;
          if (sim.combo > sim.maxCombo) sim.maxCombo = sim.combo;
          sim.comboTimer = 3.2;
          const mult = getComboMultiplier(sim.combo);
          const pts = 50 * mult;
          sim.score += pts;
          sim.novaCharge = Math.min(100, sim.novaCharge + 20);
          pushParticles(sim, o.x, o.y, '#67e8f9', 8, 125);
          sim.floats.push({
            x: o.x,
            y: o.y - 10,
            vy: -48,
            life: 0.7,
            text: mult > 1 ? `+${pts} x${mult}` : `+${pts}`,
            color: mult >= 3 ? '#fde047' : '#a5f3fc',
          });
          playOrbPickup(sim.combo);
          sim.orbs.splice(i, 1);
          continue;
        }
        if (o.y > sim.h + 36) {
          sim.orbs.splice(i, 1);
        }
      }

      // Update drones + collision
      for (let i = sim.drones.length - 1; i >= 0; i -= 1) {
        const d = sim.drones[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.x < d.r + 12) {
          d.x = d.r + 12;
          d.vx = Math.abs(d.vx);
        } else if (d.x > sim.w - d.r - 12) {
          d.x = sim.w - d.r - 12;
          d.vx = -Math.abs(d.vx);
        }
        if (Math.hypot(d.x - sim.shipX, d.y - sim.shipY) < d.r + SHIP_RADIUS - 4) {
          triggerGameOver(sim);
          return;
        }
        if (d.y > sim.h + 36) {
          sim.drones.splice(i, 1);
        }
      }

      // Update barrier gates + collision
      for (let i = sim.gates.length - 1; i >= 0; i -= 1) {
        const g = sim.gates[i];
        g.y += g.vy * dt;
        g.gapX += g.vx * dt;
        const halfGap = g.gapW / 2;
        if (g.gapX < halfGap + 14) {
          g.gapX = halfGap + 14;
          g.vx = Math.abs(g.vx);
        } else if (g.gapX > sim.w - halfGap - 14) {
          g.gapX = sim.w - halfGap - 14;
          g.vx = -Math.abs(g.vx);
        }
        const shipTop = sim.shipY - SHIP_RADIUS + 4;
        const shipBot = sim.shipY + SHIP_RADIUS - 4;
        if (shipBot >= g.y - g.h / 2 && shipTop <= g.y + g.h / 2) {
          const safeLeft = g.gapX - halfGap + 6;
          const safeRight = g.gapX + halfGap - 6;
          if (sim.shipX < safeLeft || sim.shipX > safeRight) {
            triggerGameOver(sim);
            return;
          }
        }
        if (g.y > sim.h + 32) {
          sim.gates.splice(i, 1);
        }
      }

      // Update particles
      for (let i = sim.particles.length - 1; i >= 0; i -= 1) {
        const p = sim.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) {
          sim.particles.splice(i, 1);
        }
      }

      // Update floating texts
      for (let i = sim.floats.length - 1; i >= 0; i -= 1) {
        const f = sim.floats[i];
        f.y += f.vy * dt;
        f.life -= dt;
        if (f.life <= 0) {
          sim.floats.splice(i, 1);
        }
      }

      syncHud(sim);
    },
    [syncHud, triggerGameOver]
  );

  const startLoop = useCallback(() => {
    stopLoop();
    lastFrameRef.current = performance.now();

    const tick = (now: number) => {
      if (phaseRef.current !== 'playing' || document.hidden) {
        stopLoop();
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      const sim = simRef.current;
      stepSimulation(sim, dt);
      if (phaseRef.current === 'playing') {
        drawFrame(sim);
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [drawFrame, stepSimulation, stopLoop]);

  const startRun = useCallback(() => {
    playTap();
    const sim = simRef.current;
    const prevW = sim.w;
    const prevH = sim.h;
    const nextSim = createInitialSim(prevW, prevH, ecoRef.current ? 26 : 52);
    simRef.current = nextSim;
    phaseRef.current = 'playing';
    setPhase('playing');
    syncHud(nextSim, true);
    drawFrame(nextSim);
    startLoop();
  }, [drawFrame, startLoop, syncHud]);

  const handleRestart = useCallback(() => {
    const sim = simRef.current;
    if (phaseRef.current === 'playing' || phaseRef.current === 'paused') {
      const partialScore = Math.floor(sim.score);
      if (partialScore > 0) {
        recordRunRef.current(partialScore, sim.maxCombo);
      }
    }
    startRun();
  }, [startRun]);

  const togglePause = useCallback(() => {
    playTap();
    if (phaseRef.current === 'playing') {
      stopLoop();
      phaseRef.current = 'paused';
      setPhase('paused');
      drawFrame(simRef.current);
    } else if (phaseRef.current === 'paused') {
      phaseRef.current = 'playing';
      setPhase('playing');
      startLoop();
    }
  }, [drawFrame, startLoop, stopLoop]);

  // ResizeObserver + visibilitychange auto-pause + strict unmount cleanup
  useEffect(() => {
    resizeCanvas();
    const container = containerRef.current;
    const ro = container ? new ResizeObserver(() => resizeCanvas()) : null;
    if (container && ro) {
      ro.observe(container);
    }

    const onVisibility = () => {
      if (document.hidden && phaseRef.current === 'playing') {
        stopLoop();
        phaseRef.current = 'paused';
        setPhase('paused');
      } else if (!document.hidden) {
        drawFrame(simRef.current);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stopLoop();
      ro?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [drawFrame, resizeCanvas, stopLoop]);

  // Keyboard controls (Arrow / A-D, Space for Nova, P for Pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const sim = simRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        sim.keys.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        sim.keys.right = true;
      } else if (e.key === ' ' && phaseRef.current === 'playing') {
        e.preventDefault();
        triggerNovaPulse();
      } else if ((e.key === 'p' || e.key === 'P') && (phaseRef.current === 'playing' || phaseRef.current === 'paused')) {
        togglePause();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const sim = simRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        sim.keys.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        sim.keys.right = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [togglePause, triggerNovaPulse]);

  // Redraw when skin or ecoMode updates while idle
  useEffect(() => {
    drawFrame(simRef.current);
  }, [arcadeStats.selectedSkin, ecoMode, drawFrame]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phaseRef.current !== 'playing') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    simRef.current.pointerActive = true;
    simRef.current.targetX = e.clientX - rect.left;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!simRef.current.pointerActive || phaseRef.current !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    simRef.current.targetX = e.clientX - rect.left;
  };

  const handlePointerUp = () => {
    simRef.current.pointerActive = false;
  };

  const handleSkinSelect = (skin: ArcadeSkinDefinition) => {
    if (arcadeStats.highScore < skin.unlockScore) return;
    playTap();
    selectArcadeSkin(skin.id);
  };

  const renderSkinSelector = () => (
    <div className="space-y-1 w-full">
      <div className="text-[11px] font-medium text-cyan-100/90 text-left">เลือกยานอวกาศ</div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
        {ARCADE_SKINS.map((skin) => {
          const unlocked = arcadeStats.highScore >= skin.unlockScore;
          const active = arcadeStats.selectedSkin === skin.id;
          return (
            <button
              key={skin.id}
              type="button"
              data-testid={`arcade-skin-${skin.id}`}
              aria-pressed={active}
              disabled={!unlocked}
              onClick={() => handleSkinSelect(skin)}
              className={`sxn-pressable flex flex-col items-center gap-0.5 p-1.5 sm:p-2 rounded-xl border text-center transition-colors ${
                active
                  ? 'bg-white/22 border-cyan-200/75 text-white'
                  : unlocked
                    ? 'bg-white/10 border-white/18 text-slate-100 hover:bg-white/18'
                    : 'bg-slate-950/40 border-white/10 text-slate-400 cursor-not-allowed opacity-75'
              }`}
            >
              <span
                className="w-6 h-6 rounded-full border border-white/35 flex items-center justify-center shadow-md"
                style={{ background: skin.swatch }}
              >
                {active ? (
                  <Check className="w-3 h-3 text-white" aria-hidden="true" />
                ) : !unlocked ? (
                  <Lock className="w-2.5 h-2.5 text-white/90" aria-hidden="true" />
                ) : null}
              </span>
              <span className="text-[11px] font-semibold leading-tight truncate max-w-full">
                {skin.name}
              </span>
              <span className="text-[10px] text-slate-300/85 tabular-nums leading-tight">
                {unlocked ? (active ? 'ใช้งานอยู่' : 'ปลดล็อก') : `${skin.unlockScore.toLocaleString('th-TH')} แต้ม`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  const novaReady = hud.novaCharge >= 100;

  return (
    <div className="relative h-full w-full flex flex-col bg-[#05091d] overflow-hidden select-none">
      {/* Top Translucent HUD */}
      <div
        data-testid="arcade-hud"
        className="shrink-0 z-20 flex items-center justify-between gap-2 px-3 py-2 border-b border-white/14 bg-slate-950/55"
      >
        <div className="flex items-center gap-3 sm:gap-4 min-w-0 tabular-nums">
          <div className="flex flex-col leading-tight">
            <span className="text-[10px] text-slate-300/80">คะแนน</span>
            <span className="text-sm font-bold text-white" data-testid="arcade-score">
              {hud.score.toLocaleString('th-TH')}
            </span>
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-[10px] text-slate-300/80">คอมโบ</span>
            <span
              className={`text-sm font-bold ${
                hud.multiplier >= 3 ? 'text-amber-300' : 'text-cyan-200'
              }`}
              data-testid="arcade-combo"
            >
              x{hud.multiplier}
            </span>
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-[10px] text-slate-300/80">สูงสุด</span>
            <span className="text-sm font-semibold text-emerald-200" data-testid="arcade-highscore">
              {arcadeStats.highScore.toLocaleString('th-TH')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="arcade-pause-btn"
            aria-label={phase === 'paused' ? 'เล่นต่อ' : 'พักเกม'}
            disabled={phase !== 'playing' && phase !== 'paused'}
            onClick={togglePause}
            className="sxn-pressable min-w-[36px] min-h-[36px] px-2.5 rounded-full bg-white/12 hover:bg-white/22 disabled:opacity-40 border border-white/20 text-white inline-flex items-center justify-center gap-1 text-xs font-medium"
          >
            {phase === 'paused' ? (
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{phase === 'paused' ? 'เล่นต่อ' : 'พัก'}</span>
          </button>
          <button
            type="button"
            data-testid="arcade-restart-btn"
            aria-label="เริ่มรอบใหม่"
            onClick={handleRestart}
            className="sxn-pressable min-w-[36px] min-h-[36px] px-2.5 rounded-full bg-white/12 hover:bg-white/22 border border-white/20 text-white inline-flex items-center justify-center gap-1 text-xs font-medium"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">เริ่มใหม่</span>
          </button>
        </div>
      </div>

      {/* Main Playfield Canvas */}
      <div ref={containerRef} className="relative flex-1 min-h-0 w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          data-testid="arcade-canvas"
          aria-label="พื้นที่เล่นเกมนีออนอาร์เคด"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block w-full h-full touch-none select-none cursor-crosshair"
          style={{ WebkitUserSelect: 'none' }}
        />

        {/* Title Overlay */}
        {phase === 'title' ? (
          <div
            data-testid="arcade-title-overlay"
            className="absolute inset-0 z-10 flex items-center justify-center p-2.5 sm:p-3 bg-slate-950/50"
          >
            <div className="sxn-scroll sxn-glass-strong w-full max-w-[460px] max-h-full rounded-[22px] p-3 sm:p-3.5 flex flex-col items-center gap-2 sm:gap-2.5 text-center">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-fuchsia-500/22 border border-fuchsia-300/35 text-[10px] font-semibold text-fuchsia-100">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                <span>บินไร้ขีดจำกัด 60 FPS</span>
              </div>
              <div className="space-y-0.5">
                <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">นีออนอาร์เคด</h2>
                <p className="text-[11px] sm:text-xs text-slate-200/85 leading-snug">
                  ลากนิ้วซ้าย-ขวา (หรือปุ่ม A/D, ลูกศร) เก็บลูกแก้วพลังงาน ชาร์จคลื่นโนวา (Space) เพื่อล้างอุปสรรค
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 w-full text-center tabular-nums">
                <div className="rounded-xl bg-white/10 border border-white/15 py-1 px-2">
                  <div className="text-[10px] text-slate-300/80">สถิติสูงสุด</div>
                  <div className="text-sm font-bold text-emerald-200">
                    {arcadeStats.highScore.toLocaleString('th-TH')}
                  </div>
                </div>
                <div className="rounded-xl bg-white/10 border border-white/15 py-1 px-2">
                  <div className="text-[10px] text-slate-300/80">คอมโบสูงสุด</div>
                  <div className="text-sm font-bold text-amber-200">{arcadeStats.bestCombo}</div>
                </div>
                <div className="rounded-xl bg-white/10 border border-white/15 py-1 px-2">
                  <div className="text-[10px] text-slate-300/80">รอบที่เล่น</div>
                  <div className="text-sm font-bold text-cyan-200">{arcadeStats.totalRuns}</div>
                </div>
              </div>

              {renderSkinSelector()}

              <button
                type="button"
                data-testid="arcade-start-btn"
                onClick={startRun}
                className="sxn-pressable shrink-0 w-full min-h-[44px] rounded-full font-semibold text-sm text-white border border-white/35 shadow-[0_0_24px_rgba(236,72,153,0.45)] flex items-center justify-center gap-2"
                style={{
                  background: 'linear-gradient(135deg, #ec4899 0%, #a855f7 50%, #06b6d4 100%)',
                }}
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>เริ่มบิน</span>
              </button>
            </div>
          </div>
        ) : null}

        {/* Pause Overlay */}
        {phase === 'paused' ? (
          <div
            data-testid="arcade-pause-overlay"
            className="absolute inset-0 z-10 flex items-center justify-center p-4 bg-slate-950/60"
          >
            <div className="sxn-glass-strong w-full max-w-[300px] rounded-[24px] p-5 flex flex-col items-center gap-3 text-center">
              <h2 className="text-lg font-bold text-white">พักเกมชั่วคราว</h2>
              <p className="text-xs text-slate-200/80 tabular-nums">
                คะแนนปัจจุบัน: {hud.score.toLocaleString('th-TH')} · คอมโบ x{hud.multiplier}
              </p>
              <button
                type="button"
                data-testid="arcade-resume-btn"
                onClick={togglePause}
                className="sxn-pressable w-full min-h-[44px] rounded-full text-sm font-semibold text-white bg-gradient-to-r from-cyan-400 to-indigo-500 border border-white/30 flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>เล่นต่อ</span>
              </button>
              <button
                type="button"
                data-testid="arcade-paused-restart-btn"
                onClick={handleRestart}
                className="sxn-pressable w-full min-h-[40px] rounded-full text-xs font-semibold text-slate-100 bg-white/12 hover:bg-white/22 border border-white/20 flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>เริ่มรอบใหม่</span>
              </button>
            </div>
          </div>
        ) : null}

        {/* Game Over Overlay */}
        {phase === 'gameover' ? (
          <div
            data-testid="arcade-gameover-overlay"
            className="absolute inset-0 z-10 flex items-center justify-center p-2.5 sm:p-3 bg-slate-950/65"
          >
            <div className="sxn-scroll sxn-glass-strong w-full max-w-[460px] max-h-full rounded-[22px] p-3 sm:p-3.5 flex flex-col items-center gap-2 sm:gap-2.5 text-center">
              <div className="flex flex-col items-center gap-0.5">
                {lastRun.isNewRecord ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/25 border border-amber-200/50 text-[10px] font-semibold text-amber-100">
                    <Trophy className="w-3 h-3" aria-hidden="true" />
                    <span>สถิติใหม่!</span>
                  </span>
                ) : null}
                <h2 className="text-lg sm:text-xl font-bold text-white">จบการบิน</h2>
              </div>

              <div className="grid grid-cols-3 gap-2 w-full tabular-nums">
                <div className="rounded-xl bg-white/10 border border-white/15 py-1 px-2">
                  <div className="text-[10px] text-slate-300/80">คะแนนรอบนี้</div>
                  <div className="text-sm font-bold text-white">
                    {lastRun.score.toLocaleString('th-TH')}
                  </div>
                </div>
                <div className="rounded-xl bg-white/10 border border-white/15 py-1 px-2">
                  <div className="text-[10px] text-slate-300/80">คอมโบสูงสุด</div>
                  <div className="text-sm font-bold text-amber-200">{lastRun.maxCombo}</div>
                </div>
                <div className="rounded-xl bg-white/10 border border-white/15 py-1 px-2">
                  <div className="text-[10px] text-slate-300/80">สถิติสูงสุด</div>
                  <div className="text-sm font-bold text-emerald-200">
                    {arcadeStats.highScore.toLocaleString('th-TH')}
                  </div>
                </div>
              </div>

              {renderSkinSelector()}

              <button
                type="button"
                data-testid="arcade-play-again-btn"
                onClick={startRun}
                className="sxn-pressable shrink-0 w-full min-h-[44px] rounded-full font-semibold text-sm text-white border border-white/35 shadow-[0_0_24px_rgba(34,211,238,0.42)] flex items-center justify-center gap-2"
                style={{
                  background: 'linear-gradient(135deg, #22d3ee 0%, #a855f7 52%, #ec4899 100%)',
                }}
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>เล่นอีกครั้ง</span>
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Bottom Nova Pulse Gauge & Touch Action Bar */}
      <div className="shrink-0 z-20 flex items-center gap-3 px-3 py-2 border-t border-white/14 bg-slate-950/60">
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-medium">
            <span className="text-cyan-100">พลังคลื่นโนวา</span>
            <span className="text-slate-200/85 tabular-nums">{hud.novaCharge}%</span>
          </div>
          <div className="h-2 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-150"
              style={{
                width: `${hud.novaCharge}%`,
                background: novaReady
                  ? 'linear-gradient(90deg, #22d3ee 0%, #fde047 50%, #ec4899 100%)'
                  : 'linear-gradient(90deg, #06b6d4 0%, #a855f7 100%)',
              }}
            />
          </div>
        </div>

        <button
          type="button"
          data-testid="arcade-nova-btn"
          aria-label="ปล่อยคลื่นโนวา"
          disabled={!novaReady || phase !== 'playing'}
          onClick={triggerNovaPulse}
          className={`sxn-pressable shrink-0 min-h-[44px] px-4 rounded-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold border transition-all ${
            novaReady && phase === 'playing'
              ? 'bg-gradient-to-r from-cyan-400 via-fuchsia-500 to-amber-400 text-white border-white/50 shadow-[0_0_20px_rgba(34,211,238,0.55)]'
              : 'bg-white/10 text-slate-300/75 border-white/15 cursor-not-allowed'
          }`}
        >
          <Zap className="w-4 h-4" aria-hidden="true" />
          <span>คลื่นโนวา</span>
        </button>
      </div>
    </div>
  );
}
