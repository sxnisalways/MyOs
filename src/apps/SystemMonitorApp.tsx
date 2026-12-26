import { useState } from 'react';
import { Activity, AlertTriangle, Box, Hand, Layers, Monitor, PauseCircle } from 'lucide-react';
import {
  CORES_3D,
  MAX_BACKDROP_BLUR_PX,
  MAX_CONCURRENT_WINDOWS,
  MAX_LIVE_IFRAMES,
  THEMES,
} from '../constants/osConstants';
import { useOSStore } from '../store/useOSStore';

export function SystemMonitorApp() {
  const {
    viewport,
    isMobile,
    visibleWindowCount,
    minimizedWindowCount,
    liveIframeCount,
    ecoMode,
    active3DCore,
    backdrop3DStatus,
    isHoloLabOpen,
    auroraPauseReason,
    pointerTelemetry,
    isInteracting,
    theme,
    customApps,
    notes,
  } = useOSStore();

  const [shouldCrash, setShouldCrash] = useState(false);

  if (shouldCrash) {
    throw new Error('จำลองข้อผิดพลาดเพื่อตรวจสอบ ErrorBoundary แยกรายหน้าต่าง');
  }

  const blurLabel = ecoMode ? '0px (โหมดประหยัด)' : `${MAX_BACKDROP_BLUR_PX}px`;
  const auroraLabel = auroraPauseReason === 'running' ? 'ทำงานอยู่ (30 FPS)' : `พักไว้ (${auroraPauseReason})`;
  const coreDef = CORES_3D[active3DCore];

  return (
    <div className="sxn-scroll h-full w-full p-4 sm:p-5 space-y-3.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="sxn-glass-card rounded-2xl p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-cyan-200 font-medium">
            <Monitor className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            โหมดหน้าจอ (SxnOS v3.0)
          </div>
          <div className="text-sm font-semibold text-white">
            {isMobile ? 'iPhone / แนวตั้ง' : 'iPad / Desktop'}
          </div>
          <div className="text-xs font-mono text-slate-200/80 tabular-nums" data-testid="monitor-viewport">
            {viewport.width} × {viewport.height}
          </div>
        </div>

        <div className="sxn-glass-card rounded-2xl p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-emerald-200 font-medium">
            <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            หน้าต่างที่เปิด
          </div>
          <div className="text-sm font-semibold text-white tabular-nums" data-testid="monitor-window-count">
            {visibleWindowCount} / {MAX_CONCURRENT_WINDOWS} หน้าต่าง
          </div>
          <div className="text-xs text-slate-200/75 tabular-nums">
            ย่อ {minimizedWindowCount} · เว็บแอปสด {liveIframeCount}/{MAX_LIVE_IFRAMES}
          </div>
        </div>

        <div className="sxn-glass-card rounded-2xl p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-cyan-200 font-medium">
            <Box className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            แกน 3 มิติ (Max 1 WebGL)
          </div>
          <div className="text-sm font-semibold text-white" data-testid="monitor-3d-state">
            {coreDef.name} · {backdrop3DStatus}
          </div>
          <div className="text-xs text-slate-200/75">
            ห้องแล็บ 3 มิติ: {isHoloLabOpen ? 'เปิดอยู่ (พักฉากหลัง)' : 'ปิด'}
          </div>
        </div>

        <div className="sxn-glass-card rounded-2xl p-3.5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-purple-200 font-medium">
            <PauseCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ออโรร่า 2 มิติ & กระจก
          </div>
          <div className="text-sm font-semibold text-white" data-testid="monitor-aurora-state">
            {auroraLabel}
          </div>
          <div className="text-xs text-slate-200/75">
            เบลอ {blurLabel} · {THEMES[theme].name}
          </div>
        </div>

        <div className="sxn-glass-card rounded-2xl p-3.5 space-y-1 sm:col-span-2">
          <div className="flex items-center gap-1.5 text-xs text-sky-200 font-medium">
            <Hand className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ข้อมูลการสัมผัส & คลัง
          </div>
          <div className="text-sm font-semibold text-white">
            Pointer: {pointerTelemetry.lastPointerType} · Touch: {pointerTelemetry.maxTouchPoints}
          </div>
          <div className="text-xs text-slate-200/75 tabular-nums">
            โน้ต {notes.length} · เว็บ {customApps.length} · shield {isInteracting ? 'ON' : 'OFF'}
          </div>
        </div>
      </div>

      {/* Isolated Crash Test */}
      <section className="rounded-2xl p-3.5 bg-amber-500/15 border border-amber-300/30 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <Activity className="w-4 h-4 text-amber-200 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-amber-100">ทดสอบแยกข้อผิดพลาด</h3>
            <p className="text-xs text-slate-200/75">
              จำลอง error เฉพาะหน้าต่างนี้เพื่อยืนยันว่า Dock และหน้าต่างอื่นไม่ล่ม
            </p>
          </div>
        </div>
        <button
          type="button"
          data-testid="trigger-crash-test"
          onClick={() => setShouldCrash(true)}
          className="sxn-pressable shrink-0 inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-full bg-amber-400/20 hover:bg-amber-400/30 border border-amber-200/40 text-xs font-medium text-amber-50"
        >
          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>ทดสอบ Crash</span>
        </button>
      </section>
    </div>
  );
}
