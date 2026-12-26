import { useState } from 'react';
import { Activity, AlertTriangle, Hand, Layers, Monitor, PauseCircle, Shield } from 'lucide-react';
import {
  MAX_BACKDROP_BLUR_PX,
  MAX_CONCURRENT_WINDOWS,
  MAX_LIVE_IFRAMES,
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
    auroraPauseReason,
    pointerTelemetry,
    isInteracting,
    theme,
  } = useOSStore();

  const [shouldCrash, setShouldCrash] = useState(false);

  if (shouldCrash) {
    throw new Error('Simulated app crash for Error Boundary verification.');
  }

  const blurLabel = ecoMode ? '0px (Eco fallback)' : `${MAX_BACKDROP_BLUR_PX}px cap`;
  const auroraLabel = auroraPauseReason === 'running' ? 'Active (30 FPS cap)' : `Paused (${auroraPauseReason})`;

  return (
    <div className="sxn-scroll h-full w-full p-4 sm:p-5 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="rounded-xl p-3.5 bg-slate-900/50 border border-sky-100/12 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-sky-300 font-medium">
            <Monitor className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Viewport Mode
          </div>
          <div className="text-sm font-semibold text-slate-100">
            {isMobile ? 'iPhone / Mobile Portrait' : 'Desktop / iPad Landscape'}
          </div>
          <div
            className="text-xs font-mono text-slate-400 tabular-nums"
            data-testid="monitor-viewport"
          >
            {viewport.width} × {viewport.height}
          </div>
        </div>

        <div className="rounded-xl p-3.5 bg-slate-900/50 border border-sky-100/12 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-teal-300 font-medium">
            <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Window Stack
          </div>
          <div
            className="text-sm font-semibold text-slate-100 tabular-nums"
            data-testid="monitor-window-count"
          >
            {visibleWindowCount} / {MAX_CONCURRENT_WINDOWS} visible
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            {minimizedWindowCount} minimized · {liveIframeCount} / {MAX_LIVE_IFRAMES} live iframe
          </div>
        </div>

        <div className="rounded-xl p-3.5 bg-slate-900/50 border border-sky-100/12 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-emerald-300 font-medium">
            <PauseCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Aurora & Blur Guard
          </div>
          <div className="text-sm font-semibold text-slate-100" data-testid="monitor-aurora-state">
            {auroraLabel}
          </div>
          <div className="text-xs text-slate-400">
            Blur: {blurLabel} · Theme: {theme}
          </div>
        </div>

        <div className="rounded-xl p-3.5 bg-slate-900/50 border border-sky-100/12 space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-sky-200 font-medium">
            <Hand className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Touch & Pointer Telemetry
          </div>
          <div className="text-sm font-semibold text-slate-100">
            Pointer: {pointerTelemetry.lastPointerType}
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
            maxTouchPoints: {pointerTelemetry.maxTouchPoints} · active: {pointerTelemetry.activePointers} · shield: {isInteracting ? 'ON' : 'OFF'}
          </div>
        </div>
      </div>

      {/* RAM-Safe Guardrail Badges */}
      <section className="rounded-xl p-3.5 bg-slate-900/45 border border-sky-100/12 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
          <Shield className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
          3 GB RAM-Safe Guardrails
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="px-2.5 py-1 rounded-full text-xs bg-emerald-500/15 border border-emerald-400/35 text-emerald-100">
            Low-Res 2D Canvas
          </span>
          <span className="px-2.5 py-1 rounded-full text-xs bg-sky-500/15 border border-sky-400/35 text-sky-100">
            No Heavy 3D Runtime
          </span>
          <span className="px-2.5 py-1 rounded-full text-xs bg-teal-500/15 border border-teal-400/35 text-teal-100">
            Pointer Events + Capture
          </span>
          <span className="px-2.5 py-1 rounded-full text-xs bg-slate-700/60 border border-slate-500/40 text-slate-100">
            ErrorBoundary Isolated
          </span>
        </div>
      </section>

      {/* Isolated Crash Test */}
      <section className="rounded-xl p-3.5 bg-amber-500/10 border border-amber-400/25 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <Activity className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-amber-100">Crash Isolation Diagnostic</h3>
            <p className="text-xs text-slate-300">
              Triggers a scoped React render error to verify per-window ErrorBoundary recovery.
            </p>
          </div>
        </div>
        <button
          type="button"
          data-testid="trigger-crash-test"
          onClick={() => setShouldCrash(true)}
          className="sxn-pressable shrink-0 inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-medium text-amber-100"
        >
          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
          Test Crash Isolation
        </button>
      </section>
    </div>
  );
}
