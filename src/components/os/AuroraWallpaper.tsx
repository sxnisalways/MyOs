import { useEffect, useRef } from 'react';
import {
  AURORA_CANVAS_MAX_HEIGHT,
  AURORA_CANVAS_MAX_WIDTH,
  AURORA_TARGET_FPS,
  THEMES,
  type ThemeDefinition,
} from '../../constants/osConstants';
import { useOSStore, type AuroraPauseReason } from '../../store/useOSStore';

interface StarPoint {
  x: number;
  y: number;
  r: number;
  speed: number;
  offset: number;
}

// Deterministic lightweight starfield (zero heap churn per frame)
const STARS: StarPoint[] = Array.from({ length: 42 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898) * 43758.5453;
  const s2 = Math.sin(i * 78.233) * 19341.1234;
  const x = s1 - Math.floor(s1);
  const y = (s2 - Math.floor(s2)) * 0.85;
  return {
    x,
    y,
    r: 0.35 + (i % 3) * 0.16,
    speed: 0.75 + (i % 5) * 0.28,
    offset: i * 1.17,
  };
});

/**
 * Draws a silky zero-edge aurora ribbon by stamping overlapping soft radial glows
 * along a sinusoidal path — completely avoids hard polygon edges at any aspect ratio
 * and stays super fast on low-end iPad GPUs (no ctx.filter blur pass required).
 */
function drawSilkyRibbon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  yStart: number,
  yEnd: number,
  radius: number,
  color: string,
  alphaScale: number
) {
  const steps = 12;
  const peakColor = color.replace(/[\d.]+\)$/, `${(0.28 * alphaScale).toFixed(3)})`);
  const midColor = color.replace(/[\d.]+\)$/, `${(0.11 * alphaScale).toFixed(3)})`);

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = width * (-0.08 + t * 1.16);
    const baseY = height * (yStart + (yEnd - yStart) * t);
    const y =
      baseY +
      Math.sin(t * Math.PI * 2.1 + phase) * height * 0.085 +
      Math.cos(t * Math.PI * 3.0 - phase * 0.6) * height * 0.03;
    const r = radius * (0.78 + 0.36 * Math.sin(t * Math.PI));

    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, peakColor);
    grad.addColorStop(0.45, midColor);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawAuroraFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  theme: ThemeDefinition
) {
  ctx.clearRect(0, 0, width, height);

  // Deep luminous midnight sapphire base matching SxnOS_VISUAL_REFERENCE.jpg
  const baseGrad = ctx.createLinearGradient(0, 0, width * 0.5, height);
  baseGrad.addColorStop(0, theme.baseColor);
  baseGrad.addColorStop(0.5, theme.baseMidColor);
  baseGrad.addColorStop(1, theme.baseColor);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.globalCompositeOperation = 'screen';

  // Soft wide ambient nebula washes (zero hard edges)
  const anchors = [
    [0.2, 0.28, 0.56],
    [0.62, 0.22, 0.48],
    [0.78, 0.68, 0.52],
    [0.28, 0.78, 0.46],
  ];
  theme.ribbonColors.forEach((color, idx) => {
    const [ax, ay, rr] = anchors[idx % anchors.length];
    const cx = width * ax + Math.sin(phase * (0.38 + idx * 0.1) + idx * 1.7) * width * 0.08;
    const cy = height * ay + Math.cos(phase * (0.32 + idx * 0.09) + idx * 1.2) * height * 0.07;
    const rx = Math.max(width, height) * rr;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
    grad.addColorStop(0, color.replace(/[\d.]+\)$/, '0.32)'));
    grad.addColorStop(0.42, color.replace(/[\d.]+\)$/, '0.12)'));
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  });

  // Silky sweeping diagonal aurora ribbons (zero polygon seam!)
  drawSilkyRibbon(ctx, width, height, phase * 0.68, 0.68, 0.16, height * 0.44, theme.ribbonColors[0], 1.15);
  drawSilkyRibbon(ctx, width, height, phase * 0.52 + 1.5, 0.76, 0.34, height * 0.38, theme.ribbonColors[1], 0.92);
  drawSilkyRibbon(ctx, width, height, phase * 0.6 + 2.9, 0.42, 0.84, height * 0.46, theme.ribbonColors[2], 1.0);
  drawSilkyRibbon(ctx, width, height, phase * 0.44 + 4.2, 0.82, 0.58, height * 0.40, theme.ribbonColors[3], 0.88);

  // Subtle luminous twinkling starlight dots
  ctx.fillStyle = '#e0f2fe';
  for (let i = 0; i < STARS.length; i += 1) {
    const s = STARS[i];
    const twinkle = 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(phase * s.speed + s.offset));
    ctx.globalAlpha = twinkle * 0.48;
    ctx.beginPath();
    ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

export function AuroraWallpaper() {
  const {
    theme,
    ecoMode,
    customWallpaper,
    backdrop3DStatus,
    hasMaximizedWindow,
    activeMobileAppId,
    isMobile,
    setAuroraPauseReason,
  } = useOSStore();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const parallaxRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<number>(1.35);
  const themeDef = THEMES[theme];

  useEffect(() => {
    if (customWallpaper) {
      setAuroraPauseReason('custom-wallpaper');
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    canvas.width = AURORA_CANVAS_MAX_WIDTH;
    canvas.height = AURORA_CANVAS_MAX_HEIGHT;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId: number | null = null;
    let lastDrawTime = 0;
    const minFrameInterval = 1000 / AURORA_TARGET_FPS;

    const computePauseReason = (): AuroraPauseReason => {
      if (customWallpaper) return 'custom-wallpaper';
      if (document.hidden) return 'tab-hidden';
      if (ecoMode) return 'eco-mode';
      if (backdrop3DStatus === 'active') return '3d-backdrop';
      if (motionQuery.matches) return 'reduced-motion';
      if (isMobile && activeMobileAppId !== null) return 'mobile-sheet-open';
      if (!isMobile && hasMaximizedWindow) return 'window-maximized';
      return 'running';
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const tick = (now: number) => {
      const reason = computePauseReason();
      if (reason !== 'running') {
        setAuroraPauseReason(reason);
        stopLoop();
        return;
      }

      if (now - lastDrawTime >= minFrameInterval) {
        lastDrawTime = now;
        phaseRef.current += 0.015;
        drawAuroraFrame(ctx, canvas.width, canvas.height, phaseRef.current, themeDef);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const syncLoop = () => {
      drawAuroraFrame(ctx, canvas.width, canvas.height, phaseRef.current, themeDef);
      const reason = computePauseReason();
      setAuroraPauseReason(reason);
      stopLoop();
      if (reason === 'running') {
        lastDrawTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    syncLoop();

    const onVisibilityChange = () => syncLoop();
    const onMotionChange = () => syncLoop();

    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery.addEventListener('change', onMotionChange);

    let parallaxRaf: number | null = null;
    const onPointerMove = (event: PointerEvent) => {
      if (!parallaxRef.current) return;
      if (computePauseReason() !== 'running') return;
      const nx = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      const ny = (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
      const tx = (-nx * 10).toFixed(2);
      const ty = (-ny * 8).toFixed(2);

      if (parallaxRaf !== null) window.cancelAnimationFrame(parallaxRaf);
      parallaxRaf = window.requestAnimationFrame(() => {
        if (parallaxRef.current) {
          parallaxRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(1.06)`;
        }
        parallaxRaf = null;
      });
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      stopLoop();
      if (parallaxRaf !== null) window.cancelAnimationFrame(parallaxRaf);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery.removeEventListener('change', onMotionChange);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [
    themeDef,
    ecoMode,
    customWallpaper,
    backdrop3DStatus,
    hasMaximizedWindow,
    activeMobileAppId,
    isMobile,
    setAuroraPauseReason,
  ]);

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
      style={{ backgroundColor: themeDef.baseColor }}
      aria-hidden="true"
    >
      {customWallpaper ? (
        <>
          <img
            src={customWallpaper}
            alt=""
            data-testid="custom-wallpaper-img"
            className="w-full h-full object-cover"
          />
          <div
            data-testid="custom-wallpaper-scrim"
            className="absolute inset-0 bg-[#050a18]/35"
          />
        </>
      ) : (
        <div
          ref={parallaxRef}
          className="absolute inset-0 will-change-transform"
          style={{ transform: 'translate3d(0, 0, 0) scale(1.06)' }}
        >
          <canvas
            ref={canvasRef}
            className="w-full h-full object-cover"
            style={{ display: 'block' }}
          />
        </div>
      )}
      {/* Gentle midnight sapphire edge vignette so luminous glass panels pop */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 36%, rgba(4, 7, 22, 0.58) 100%)',
        }}
      />
    </div>
  );
}
