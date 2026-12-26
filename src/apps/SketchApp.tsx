import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Download, Eraser, Trash2, Undo2 } from 'lucide-react';
import {
  SKETCH_CANVAS_DPR_CAP,
  SKETCH_MAX_BYTES,
  STORAGE_KEYS,
} from '../constants/osConstants';
import { playTap, playToggle } from '../utils/uiSoundFx';

interface InkColor {
  id: string;
  label: string;
  hex: string;
}

interface StrokeSize {
  id: 'sm' | 'md' | 'lg';
  label: string;
  px: number;
}

interface StrokePoint {
  nx: number;
  ny: number;
}

interface SketchStroke {
  color: string;
  width: number;
  isEraser: boolean;
  points: StrokePoint[];
}

interface SketchSnapshot {
  baseDataUrl: string | null;
  strokes: SketchStroke[];
}

const INK_COLORS: readonly InkColor[] = [
  { id: 'white', label: 'ขาว', hex: '#f8fafc' },
  { id: 'cyan', label: 'ไซแอน', hex: '#22d3ee' },
  { id: 'violet', label: 'ม่วงนีออน', hex: '#c084fc' },
  { id: 'pink', label: 'ชมพู', hex: '#f472b6' },
  { id: 'gold', label: 'ทอง', hex: '#fbbf24' },
  { id: 'emerald', label: 'มรกต', hex: '#34d399' },
] as const;

const STROKE_SIZES: readonly StrokeSize[] = [
  { id: 'sm', label: 'เล็ก', px: 2.5 },
  { id: 'md', label: 'กลาง', px: 5.5 },
  { id: 'lg', label: 'ใหญ่', px: 10 },
] as const;

const MAX_UNDO_STEPS = 15;

function loadStoredSketch(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.SKETCH);
    if (!raw || !raw.startsWith('data:image/') || raw.length > SKETCH_MAX_BYTES) {
      return null;
    }
    return raw;
  } catch {
    return null;
  }
}

function drawStrokeOnCtx(
  ctx: CanvasRenderingContext2D,
  stroke: SketchStroke,
  cssWidth: number,
  cssHeight: number
) {
  if (stroke.points.length === 0) return;

  ctx.save();
  ctx.globalCompositeOperation = stroke.isEraser ? 'destination-out' : 'source-over';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke.isEraser ? 'rgba(0,0,0,1)' : stroke.color;
  ctx.fillStyle = stroke.isEraser ? 'rgba(0,0,0,1)' : stroke.color;
  ctx.lineWidth = stroke.isEraser ? stroke.width * 2.4 : stroke.width;

  const pts = stroke.points;
  if (pts.length === 1) {
    const x = pts[0].nx * cssWidth;
    const y = pts[0].ny * cssHeight;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1, ctx.lineWidth / 2), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(pts[0].nx * cssWidth, pts[0].ny * cssHeight);
  for (let i = 1; i < pts.length - 1; i += 1) {
    const cx = pts[i].nx * cssWidth;
    const cy = pts[i].ny * cssHeight;
    const nx = ((pts[i].nx + pts[i + 1].nx) / 2) * cssWidth;
    const ny = ((pts[i].ny + pts[i + 1].ny) / 2) * cssHeight;
    ctx.quadraticCurveTo(cx, cy, nx, ny);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.nx * cssWidth, last.ny * cssHeight);
  ctx.stroke();
  ctx.restore();
}

export function SketchApp() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [color, setColor] = useState<string>(INK_COLORS[1].hex);
  const [sizeId, setSizeId] = useState<StrokeSize['id']>('md');
  const [isEraser, setIsEraser] = useState<boolean>(false);
  const [strokeCount, setStrokeCount] = useState<number>(0);
  const [canUndo, setCanUndo] = useState<boolean>(false);
  const [statusText, setStatusText] = useState<string>('พร้อมวาด');

  const sizePx = STROKE_SIZES.find((s) => s.id === sizeId)?.px ?? 5.5;
  const activeColorRef = useRef(color);
  const activeSizeRef = useRef(sizePx);
  const activeEraserRef = useRef(isEraser);
  activeColorRef.current = color;
  activeSizeRef.current = sizePx;
  activeEraserRef.current = isEraser;

  const baseDataUrlRef = useRef<string | null>(null);
  const baseImageRef = useRef<HTMLImageElement | null>(null);
  const strokesRef = useRef<SketchStroke[]>([]);
  const undoStackRef = useRef<SketchSnapshot[]>([]);
  const currentStrokeRef = useRef<SketchStroke | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const cssSizeRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = cssSizeRef.current;
    if (width <= 0 || height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, SKETCH_CANVAS_DPR_CAP);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    if (baseImageRef.current && baseImageRef.current.complete) {
      ctx.drawImage(baseImageRef.current, 0, 0, width, height);
    }

    for (const stroke of strokesRef.current) {
      drawStrokeOnCtx(ctx, stroke, width, height);
    }
    if (currentStrokeRef.current) {
      drawStrokeOnCtx(ctx, currentStrokeRef.current, width, height);
    }
  }, []);

  const syncMetrics = useCallback(() => {
    setStrokeCount(strokesRef.current.length + (baseDataUrlRef.current ? 1 : 0));
    setCanUndo(undoStackRef.current.length > 0);
  }, []);

  const persistCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const hasContent = strokesRef.current.length > 0 || Boolean(baseDataUrlRef.current);
    if (!hasContent) {
      try {
        window.localStorage.removeItem(STORAGE_KEYS.SKETCH);
      } catch {
        // Ignore removal errors
      }
      setStatusText('กระดานว่าง');
      return;
    }

    try {
      let dataUrl = canvas.toDataURL('image/webp', 0.8);
      if (!dataUrl.startsWith('data:image/webp')) {
        dataUrl = canvas.toDataURL('image/png');
      }

      if (dataUrl.length > SKETCH_MAX_BYTES) {
        const off = document.createElement('canvas');
        off.width = Math.max(1, Math.round(canvas.width * 0.72));
        off.height = Math.max(1, Math.round(canvas.height * 0.72));
        const offCtx = off.getContext('2d');
        if (offCtx) {
          offCtx.drawImage(canvas, 0, 0, off.width, off.height);
          dataUrl = off.toDataURL('image/webp', 0.65);
        }
      }

      if (dataUrl.length > SKETCH_MAX_BYTES) {
        setStatusText('เกิน 350 KB — ข้ามการบันทึกอัตโนมัติ');
        return;
      }

      window.localStorage.setItem(STORAGE_KEYS.SKETCH, dataUrl);
      setStatusText(`บันทึกแล้ว (${Math.round(dataUrl.length / 1024)} KB)`);
    } catch {
      setStatusText('ข้ามการบันทึกอัตโนมัติ');
    }
  }, []);

  const loadBaseImage = useCallback(
    (dataUrl: string | null) => {
      baseDataUrlRef.current = dataUrl;
      if (!dataUrl) {
        baseImageRef.current = null;
        redrawCanvas();
        return;
      }
      const img = new Image();
      img.onload = () => {
        if (baseDataUrlRef.current === dataUrl) {
          baseImageRef.current = img;
          redrawCanvas();
        }
      };
      img.src = dataUrl;
    },
    [redrawCanvas]
  );

  // Load saved sketch on initial mount
  useEffect(() => {
    const saved = loadStoredSketch();
    if (saved) {
      loadBaseImage(saved);
      setStrokeCount(1);
      setStatusText('โหลดภาพล่าสุดแล้ว');
    }
  }, [loadBaseImage]);

  // ResizeObserver keeps canvas sharp with DPR <= 1.5 and preserves strokes
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, SKETCH_CANVAS_DPR_CAP);
      cssSizeRef.current = { width, height };
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      redrawCanvas();
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    return () => observer.disconnect();
  }, [redrawCanvas]);

  const getNormalizedPoint = (event: ReactPointerEvent<HTMLCanvasElement>): StrokePoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const nx = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const ny = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    return { nx, ny };
  };

  const pushUndoSnapshot = () => {
    const snapshot: SketchSnapshot = {
      baseDataUrl: baseDataUrlRef.current,
      strokes: strokesRef.current.map((s) => ({
        ...s,
        points: s.points.slice(),
      })),
    };
    undoStackRef.current.push(snapshot);
    if (undoStackRef.current.length > MAX_UNDO_STEPS) {
      undoStackRef.current.shift();
    }
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const pt = getNormalizedPoint(event);
    if (!pt) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    activePointerIdRef.current = event.pointerId;

    const pressureScale =
      event.pointerType === 'pen' && event.pressure > 0 ? 0.65 + event.pressure * 0.75 : 1;

    currentStrokeRef.current = {
      color: activeColorRef.current,
      width: activeSizeRef.current * pressureScale,
      isEraser: activeEraserRef.current,
      points: [pt],
    };
    redrawCanvas();
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== event.pointerId || !currentStrokeRef.current) return;
    const pt = getNormalizedPoint(event);
    if (!pt) return;

    const pts = currentStrokeRef.current.points;
    const prev = pts[pts.length - 1];
    if (prev && Math.hypot(pt.nx - prev.nx, pt.ny - prev.ny) < 0.002) {
      return;
    }
    pts.push(pt);
    redrawCanvas();
  };

  const finishStroke = (target: HTMLCanvasElement, pointerId: number) => {
    if (activePointerIdRef.current !== pointerId) return;
    try {
      if (target.hasPointerCapture(pointerId)) {
        target.releasePointerCapture(pointerId);
      }
    } catch {
      // Ignore release errors
    }
    activePointerIdRef.current = null;

    const stroke = currentStrokeRef.current;
    currentStrokeRef.current = null;
    if (!stroke || stroke.points.length === 0) return;

    pushUndoSnapshot();
    strokesRef.current.push(stroke);
    redrawCanvas();
    syncMetrics();
    persistCanvas();
  };

  const handleUndo = () => {
    const prev = undoStackRef.current.pop();
    if (!prev) return;
    playTap();
    strokesRef.current = prev.strokes;
    loadBaseImage(prev.baseDataUrl);
    redrawCanvas();
    syncMetrics();
    persistCanvas();
  };

  const handleClear = () => {
    if (strokesRef.current.length === 0 && !baseDataUrlRef.current) return;
    playTap();
    pushUndoSnapshot();
    strokesRef.current = [];
    loadBaseImage(null);
    redrawCanvas();
    syncMetrics();
    persistCanvas();
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    playToggle();

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    // Dark luminous glass backdrop matching the whiteboard surface
    const grad = ctx.createLinearGradient(0, 0, exportCanvas.width, exportCanvas.height);
    grad.addColorStop(0, '#071129');
    grad.addColorStop(1, '#101836');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    // Subtle grid dots
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    const gap = 28;
    for (let y = gap / 2; y < exportCanvas.height; y += gap) {
      for (let x = gap / 2; x < exportCanvas.width; x += gap) {
        ctx.beginPath();
        ctx.arc(x, y, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.drawImage(canvas, 0, 0);

    const link = document.createElement('a');
    link.download = 'sxnos-whiteboard.png';
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
    setStatusText('ส่งออก PNG แล้ว');
  };

  return (
    <div className="h-full w-full flex flex-col overflow-hidden bg-[#060f24]/82">
      {/* Compact Wrapping Thai Toolbar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-white/14 bg-slate-950/35">
        {/* Ink Colors */}
        <div className="flex items-center gap-1.5" role="group" aria-label="เลือกสีหมึก">
          {INK_COLORS.map((ink) => {
            const active = !isEraser && color === ink.hex;
            return (
              <button
                key={ink.id}
                type="button"
                data-testid={`sketch-color-${ink.id}`}
                aria-label={`สี${ink.label}`}
                title={ink.label}
                aria-pressed={active}
                onClick={() => {
                  playTap();
                  setIsEraser(false);
                  setColor(ink.hex);
                }}
                className={`sxn-pressable w-7 h-7 rounded-full border-2 transition-transform ${
                  active ? 'border-cyan-200 scale-110 shadow-[0_0_10px_rgba(34,211,238,0.55)]' : 'border-white/30'
                }`}
                style={{ backgroundColor: ink.hex }}
              />
            );
          })}
        </div>

        {/* Stroke Widths */}
        <div
          className="inline-flex items-center gap-1 p-0.5 rounded-full bg-white/8 border border-white/14"
          role="group"
          aria-label="ขนาดเส้น"
        >
          {STROKE_SIZES.map((s) => {
            const active = sizeId === s.id;
            return (
              <button
                key={s.id}
                type="button"
                data-testid={`sketch-size-${s.id}`}
                aria-pressed={active}
                onClick={() => {
                  playTap();
                  setSizeId(s.id);
                }}
                className={`sxn-pressable px-2.5 h-7 rounded-full text-[11px] font-medium transition-colors ${
                  active ? 'bg-white/24 text-white' : 'text-slate-200/80 hover:text-white'
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        {/* Action Tools */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="sketch-eraser"
            aria-pressed={isEraser}
            aria-label="ยางลบ"
            onClick={() => {
              playToggle();
              setIsEraser((prev) => !prev);
            }}
            className={`sxn-pressable inline-flex items-center gap-1 h-8 px-2.5 rounded-full text-[11px] font-medium border ${
              isEraser
                ? 'bg-pink-500/30 border-pink-200/55 text-pink-50'
                : 'bg-white/10 border-white/18 text-slate-100 hover:bg-white/18'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
            <span>ยางลบ</span>
          </button>

          <button
            type="button"
            data-testid="sketch-undo"
            disabled={!canUndo}
            aria-label="ย้อนกลับ"
            onClick={handleUndo}
            className="sxn-pressable inline-flex items-center gap-1 h-8 px-2.5 rounded-full text-[11px] font-medium bg-white/10 hover:bg-white/18 disabled:opacity-40 disabled:pointer-events-none border border-white/18 text-slate-100"
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>ย้อนกลับ</span>
          </button>

          <button
            type="button"
            data-testid="sketch-clear"
            aria-label="ล้างกระดาน"
            onClick={handleClear}
            className="sxn-pressable inline-flex items-center gap-1 h-8 px-2.5 rounded-full text-[11px] font-medium bg-white/10 hover:bg-rose-500/25 border border-white/18 text-slate-100"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>ล้างกระดาน</span>
          </button>

          <button
            type="button"
            data-testid="sketch-export-png"
            aria-label="บันทึก PNG"
            onClick={handleExportPng}
            className="sxn-pressable inline-flex items-center gap-1 h-8 px-3 rounded-full text-[11px] font-semibold bg-cyan-400/25 hover:bg-cyan-400/35 border border-cyan-200/45 text-white"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>บันทึก PNG</span>
          </button>
        </div>
      </div>

      {/* Drawing Surface */}
      <div
        ref={containerRef}
        className="relative flex-1 min-h-0 w-full overflow-hidden"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.14) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      >
        <canvas
          ref={canvasRef}
          data-testid="sketch-canvas"
          data-stroke-count={strokeCount}
          aria-label="พื้นที่วาดไวท์บอร์ดกระจก"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(e) => finishStroke(e.currentTarget, e.pointerId)}
          onPointerCancel={(e) => finishStroke(e.currentTarget, e.pointerId)}
          onLostPointerCapture={(e) => finishStroke(e.currentTarget, e.pointerId)}
          className="block w-full h-full touch-none cursor-crosshair"
        />

        <span
          data-testid="sketch-status"
          data-stroke-count={strokeCount}
          className="pointer-events-none absolute bottom-2.5 right-3 px-2.5 py-1 rounded-full text-[10px] font-medium bg-slate-950/60 border border-white/15 text-slate-200/85"
        >
          {statusText} · เส้น {strokeCount}
        </span>
      </div>
    </div>
  );
}

export default SketchApp;
