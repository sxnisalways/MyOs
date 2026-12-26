import { useEffect, useRef } from 'react';
import {
  AURORA_CANVAS_MAX_HEIGHT,
  AURORA_CANVAS_MAX_WIDTH,
  AURORA_TARGET_FPS,
  THEMES,
  type ThemeDefinition,
} from '../../constants/osConstants';
import { useOSStore, type AuroraPauseReason } from '../../store/useOSStore';

function drawAuroraFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  phase: number,
  theme: ThemeDefinition
) {
  ctx.clearRect(0, 0, width, height);

  // Base deep gradient
  const baseGrad = ctx.createLinearGradient(0, 0, width, height);
  baseGrad.addColorStop(0, theme.baseColor);
  baseGrad.addColorStop(0.55, '#071226');
  baseGrad.addColorStop(1, theme.baseColor);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  // Iridescent low-resolution aurora ribbons
  ctx.globalCompositeOperation = 'screen';
  theme.ribbonColors.forEach((color, idx) => {
    const cx = width * (0.28 + idx * 0.24) + Math.sin(phase * (0.55 + idx * 0.17) + idx * 2.1) * (width * 0.18);
    const cy = height * (0.26 + idx * 0.22) + Math.cos(phase * (0.45 + idx * 0.14) + idx * 1.4) * (height * 0.16);
    const rx = width * (0.44 + (idx % 2) * 0.14);

    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    grad.addColorStop(0, color);
    grad.addColorStop(0.52, color.replace(/[\d.]+\)$/, '0.14)'));
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  });

  // Soft horizon wave sweep
  ctx.beginPath();
  ctx.moveTo(0, height * 0.62);
  for (let x = 0; x <= width; x += 24) {
    const norm = x / width;
    const wave =
      Math.sin(norm * Math.PI * 2.2 + phase * 0.7) * (height * 0.08) +
      Math.cos(norm * Math.PI * 3.4 - phase * 0.4) * (height * 0.04);
    ctx.lineTo(x, height * 0.56 + wave);
  }
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();

  const horizonGrad = ctx.createLinearGradient(0, height * 0.42, 0, height);
  horizonGrad.addColorStop(0, theme.ribbonColors[1].replace(/[\d.]+\)$/, '0.18)'));
  horizonGrad.addColorStop(0.65, 'rgba(2, 8, 22, 0.08)');
  horizonGrad.addColorStop(1, 'rgba(2, 6, 20, 0.0)');
  ctx.fillStyle = horizonGrad;
  ctx.fill();

  ctx.globalCompositeOperation = 'source-over';
}

export function AuroraWallpaper() {
  const { theme, ecoMode, hasMaximizedWindow, activeMobileAppId, isMobile, setAuroraPauseReason } =
    useOSStore();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const parallaxRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<number>(0.8);
  const themeDef = THEMES[theme];

  useEffect(() => {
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
      if (document.hidden) return 'tab-hidden';
      if (ecoMode) return 'eco-mode';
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
        phaseRef.current += 0.018;
        drawAuroraFrame(ctx, canvas.width, canvas.height, phaseRef.current, themeDef);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const syncLoop = () => {
      // Always render one crisp frame immediately on mount, theme switch, or resume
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

    // Subtle pointer parallax (disabled while paused or in reduced motion)
    let parallaxRaf: number | null = null;
    const onPointerMove = (event: PointerEvent) => {
      if (!parallaxRef.current) return;
      if (computePauseReason() !== 'running') return;
      const nx = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      const ny = (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
      const tx = (-nx * 12).toFixed(2);
      const ty = (-ny * 10).toFixed(2);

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
  }, [themeDef, ecoMode, hasMaximizedWindow, activeMobileAppId, isMobile, setAuroraPauseReason]);

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
      style={{ backgroundColor: themeDef.baseColor }}
      aria-hidden="true"
    >
      <div
        ref={parallaxRef}
        className="absolute inset-0 will-change-transform"
        style={{
          transform: 'translate3d(0, 0, 0) scale(1.06)',
          backgroundImage: [
            `radial-gradient(62% 52% at 22% 18%, ${themeDef.radialPrimary} 0%, transparent 72%)`,
            `radial-gradient(56% 50% at 80% 76%, ${themeDef.radialSecondary} 0%, transparent 74%)`,
            `radial-gradient(48% 48% at 54% 46%, ${themeDef.radialTertiary} 0%, transparent 72%)`,
          ].join(', '),
        }}
      >
        <canvas
          ref={canvasRef}
          className="w-full h-full object-cover opacity-90"
          style={{ display: 'block' }}
        />
      </div>
      {/* Subtle dark vignette for legible glass surfaces */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 42%, rgba(2, 6, 20, 0.52) 100%)',
        }}
      />
    </div>
  );
}
