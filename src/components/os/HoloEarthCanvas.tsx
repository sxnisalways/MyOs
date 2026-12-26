import { useEffect, useRef } from 'react';
import { useOSStore } from '../../store/useOSStore';

export type HoloEarthMode = 'hologram' | 'atmosphere' | 'orbit';

interface HoloEarthCanvasProps {
  mode?: HoloEarthMode;
  zoom?: number;
  interactive?: boolean;
  className?: string;
  size?: number;
}

interface GlobePoint {
  lat: number;
  lon: number;
  kind: 'land' | 'city';
}

// Simplified continent blobs in (lat, lon) degrees for crisp, lightweight holographic Earth
const CONTINENT_BLOBS: ReadonlyArray<[number, number, number, number]> = [
  // North America
  [48, -108, 18, 22],
  [36, -96, 13, 18],
  [22, -102, 10, 9],
  [60, -135, 9, 18],
  // Greenland
  [72, -42, 8, 12],
  // South America
  [-8, -60, 14, 15],
  [-24, -58, 14, 11],
  [-42, -68, 10, 6],
  // Europe
  [50, 14, 10, 17],
  [61, 18, 9, 12],
  // Africa
  [18, 14, 15, 22],
  [-4, 24, 15, 13],
  [-22, 24, 12, 9],
  // Asia
  [54, 78, 16, 46],
  [35, 98, 15, 28],
  [22, 78, 11, 11],
  [16, 104, 11, 9],
  [26, 46, 9, 12],
  [37, 138, 6, 4],
  // Australia & SE Islands
  [-25, 134, 11, 17],
  [-2, 114, 6, 14],
];

const CITIES: ReadonlyArray<[number, number]> = [
  [13.75, 100.5], // Bangkok
  [35.68, 139.69], // Tokyo
  [51.5, -0.12], // London
  [40.71, -74.0], // NYC
  [37.77, -122.4], // SF
  [-33.86, 151.2], // Sydney
  [1.35, 103.8], // Singapore
  [-23.55, -46.63], // Sao Paulo
  [30.04, 31.23], // Cairo
  [48.85, 2.35], // Paris
];

function isLand(lat: number, lon: number): boolean {
  for (let i = 0; i < CONTINENT_BLOBS.length; i += 1) {
    const [clat, clon, rlat, rlon] = CONTINENT_BLOBS[i];
    const dy = (lat - clat) / rlat;
    const dx = (lon - clon) / rlon;
    if (dx * dx + dy * dy <= 1.0) return true;
  }
  return false;
}

// Precompute sphere sample points once at module scope (zero GC per frame)
const GLOBE_POINTS: GlobePoint[] = (() => {
  const pts: GlobePoint[] = [];
  for (let lat = -64; lat <= 74; lat += 6) {
    const stepLon = Math.max(6, Math.round(7 / Math.max(0.32, Math.cos((lat * Math.PI) / 180))));
    for (let lon = -180; lon < 180; lon += stepLon) {
      if (isLand(lat, lon)) {
        pts.push({ lat, lon, kind: 'land' });
      }
    }
  }
  CITIES.forEach(([lat, lon]) => pts.push({ lat, lon, kind: 'city' }));
  return pts;
})();

const DEG = Math.PI / 180;

function projectPoint(
  latDeg: number,
  lonDeg: number,
  rotY: number,
  rotX: number,
  radius: number,
  cx: number,
  cy: number
) {
  const lat = latDeg * DEG;
  const lon = lonDeg * DEG + rotY;

  const cosLat = Math.cos(lat);
  const x0 = cosLat * Math.sin(lon);
  const y0 = Math.sin(lat);
  const z0 = cosLat * Math.cos(lon);

  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const y1 = y0 * cosX - z0 * sinX;
  const z1 = y0 * sinX + z0 * cosX;

  return {
    x: cx + x0 * radius,
    y: cy - y1 * radius,
    z: z1,
  };
}

function drawOrbitalRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tilt: number,
  color: string,
  dotAngle: number,
  dotColor: string,
  dashed = false
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);

  ctx.beginPath();
  if (dashed) ctx.setLineDash([4, 4]);
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.setLineDash([]);

  // Orbiting glowing satellite dot
  const dx = Math.cos(dotAngle) * rx;
  const dy = Math.sin(dotAngle) * ry;
  const glow = ctx.createRadialGradient(dx, dy, 0.5, dx, dy, 8);
  glow.addColorStop(0, dotColor);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(dx, dy, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(dx, dy, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function HoloEarthCanvas({
  mode = 'hologram',
  zoom = 1,
  interactive = false,
  className = '',
}: HoloEarthCanvasProps) {
  const { ecoMode } = useOSStore();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rotRef = useRef({ y: -1.65, x: 0.24 }); // Start centered near Southeast Asia / Pacific glow
  const dragRef = useRef<{ active: boolean; px: number; py: number; vx: number; vy: number }>({
    active: false,
    px: 0,
    py: 0,
    vx: 0,
    vy: 0,
  });
  const orbitPhaseRef = useRef(0.6);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId: number | null = null;
    let lastTime = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(120, Math.round(rect.width));
      const h = Math.max(120, Math.round(rect.height));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, h };
    };

    const drawFrame = () => {
      const { w, h } = resize();
      const cx = w / 2;
      const cy = h / 2;
      const baseR = Math.min(w, h) * 0.34;
      const radius = baseR * Math.max(0.7, Math.min(1.38, zoom));

      ctx.clearRect(0, 0, w, h);

      // Outer atmospheric bloom halo
      const haloColor =
        mode === 'atmosphere'
          ? 'rgba(56, 189, 248, 0.44)'
          : mode === 'orbit'
            ? 'rgba(168, 85, 247, 0.36)'
            : 'rgba(34, 211, 238, 0.36)';
      const outerHalo = ctx.createRadialGradient(cx, cy, radius * 0.72, cx, cy, radius * 1.48);
      outerHalo.addColorStop(0, haloColor);
      outerHalo.addColorStop(0.5, 'rgba(14, 165, 233, 0.14)');
      outerHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = outerHalo;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.48, 0, Math.PI * 2);
      ctx.fill();

      // Rear half of orbital rings
      if (mode !== 'atmosphere') {
        drawOrbitalRing(
          ctx,
          cx,
          cy,
          radius * 1.32,
          radius * 0.38,
          -0.38,
          'rgba(56, 189, 248, 0.48)',
          orbitPhaseRef.current,
          '#67e8f9'
        );
        drawOrbitalRing(
          ctx,
          cx,
          cy,
          radius * 1.24,
          radius * 0.44,
          0.48,
          mode === 'orbit' ? 'rgba(244, 114, 182, 0.65)' : 'rgba(251, 191, 36, 0.42)',
          -orbitPhaseRef.current * 0.72 + 2.1,
          mode === 'orbit' ? '#f472b6' : '#fcd34d',
          true
        );
      }

      // Globe sphere fill
      const sphereGrad = ctx.createRadialGradient(
        cx - radius * 0.32,
        cy - radius * 0.34,
        radius * 0.08,
        cx,
        cy,
        radius
      );
      if (mode === 'atmosphere') {
        sphereGrad.addColorStop(0, 'rgba(56, 189, 248, 0.72)');
        sphereGrad.addColorStop(0.45, 'rgba(14, 116, 144, 0.78)');
        sphereGrad.addColorStop(1, 'rgba(6, 20, 52, 0.94)');
      } else if (mode === 'orbit') {
        sphereGrad.addColorStop(0, 'rgba(129, 140, 248, 0.58)');
        sphereGrad.addColorStop(0.55, 'rgba(30, 58, 138, 0.76)');
        sphereGrad.addColorStop(1, 'rgba(9, 14, 38, 0.95)');
      } else {
        sphereGrad.addColorStop(0, 'rgba(34, 211, 238, 0.56)');
        sphereGrad.addColorStop(0.48, 'rgba(15, 76, 129, 0.78)');
        sphereGrad.addColorStop(1, 'rgba(5, 16, 42, 0.94)');
      }

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = sphereGrad;
      ctx.fill();

      // Wireframe latitude/longitude lines
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      ctx.strokeStyle =
        mode === 'orbit' ? 'rgba(196, 181, 253, 0.24)' : 'rgba(125, 211, 252, 0.22)';
      ctx.lineWidth = 0.85;

      const { x: rotX, y: rotY } = rotRef.current;

      // Latitudes
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        let started = false;
        for (let lon = -180; lon <= 180; lon += 12) {
          const p = projectPoint(lat, lon, rotY, rotX, radius, cx, cy);
          if (p.z > -0.05) {
            if (!started) {
              ctx.moveTo(p.x, p.y);
              started = true;
            } else {
              ctx.lineTo(p.x, p.y);
            }
          } else {
            started = false;
          }
        }
        ctx.stroke();
      }

      // Longitudes
      for (let lon = -180; lon < 180; lon += 30) {
        ctx.beginPath();
        let started = false;
        for (let lat = -85; lat <= 85; lat += 10) {
          const p = projectPoint(lat, lon, rotY, rotX, radius, cx, cy);
          if (p.z > -0.05) {
            if (!started) {
              ctx.moveTo(p.x, p.y);
              started = true;
            } else {
              ctx.lineTo(p.x, p.y);
            }
          } else {
            started = false;
          }
        }
        ctx.stroke();
      }

      // Dotted continents & luminous city beacons
      for (let i = 0; i < GLOBE_POINTS.length; i += 1) {
        const pt = GLOBE_POINTS[i];
        const p = projectPoint(pt.lat, pt.lon, rotY, rotX, radius, cx, cy);
        if (p.z <= 0) continue;

        const alpha = 0.28 + 0.72 * p.z;
        if (pt.kind === 'city') {
          ctx.fillStyle = `rgba(253, 224, 71, ${Math.min(1, alpha + 0.2)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.2 + p.z * 1.1, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle =
            mode === 'atmosphere'
              ? `rgba(110, 231, 183, ${alpha})`
              : mode === 'orbit'
                ? `rgba(165, 243, 252, ${alpha * 0.92})`
                : `rgba(103, 232, 249, ${alpha})`;
          const dotSize = radius > 90 ? 2.1 : 1.55;
          ctx.beginPath();
          ctx.arc(p.x, p.y, dotSize * (0.65 + p.z * 0.55), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();

      // Luminous specular rim stroke
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle =
        mode === 'atmosphere'
          ? 'rgba(186, 230, 253, 0.75)'
          : mode === 'orbit'
            ? 'rgba(216, 180, 254, 0.7)'
            : 'rgba(165, 243, 252, 0.68)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Orbit mode extra equatorial radar ring
      if (mode === 'orbit') {
        drawOrbitalRing(
          ctx,
          cx,
          cy,
          radius * 1.14,
          radius * 0.22,
          0.08,
          'rgba(52, 211, 153, 0.65)',
          orbitPhaseRef.current * 1.35 + 1.1,
          '#6ee7b7',
          true
        );
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const shouldAnimate = () => !document.hidden && !ecoMode && !motionQuery.matches;

    const tick = (now: number) => {
      if (!shouldAnimate()) {
        stopLoop();
        return;
      }

      if (now - lastTime >= 33) {
        lastTime = now;
        if (!dragRef.current.active) {
          rotRef.current.y += 0.009 + dragRef.current.vx;
          rotRef.current.x = Math.max(
            -0.85,
            Math.min(0.85, rotRef.current.x + dragRef.current.vy)
          );
          dragRef.current.vx *= 0.92;
          dragRef.current.vy *= 0.92;
        }
        orbitPhaseRef.current += 0.025;
        drawFrame();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const sync = () => {
      drawFrame();
      stopLoop();
      if (shouldAnimate()) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    sync();

    const onVisibility = () => sync();
    const onMotion = () => sync();
    document.addEventListener('visibilitychange', onVisibility);
    motionQuery.addEventListener('change', onMotion);

    const ro = new ResizeObserver(() => drawFrame());
    ro.observe(canvas);

    return () => {
      stopLoop();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      motionQuery.removeEventListener('change', onMotion);
    };
  }, [mode, zoom, ecoMode]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { active: true, px: e.clientX, py: e.clientY, vx: 0, vy: 0 };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive || !dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.px;
    const dy = e.clientY - dragRef.current.py;
    dragRef.current.px = e.clientX;
    dragRef.current.py = e.clientY;
    rotRef.current.y += dx * 0.011;
    rotRef.current.x = Math.max(-0.85, Math.min(0.85, rotRef.current.x + dy * 0.008));
    dragRef.current.vx = dx * 0.0025;
    dragRef.current.vy = dy * 0.0018;
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`block w-full h-full ${interactive ? 'cursor-grab active:cursor-grabbing touch-none' : ''} ${className}`}
      aria-label="ลูกโลกโฮโลแกรม 3 มิติ"
    />
  );
}
