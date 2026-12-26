import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { ExternalLink, Maximize2, Minimize2, Minus, X } from 'lucide-react';
import {
  DOCK_CLEARANCE_PX,
  MIN_WINDOW_HEIGHT_PX,
  MIN_WINDOW_WIDTH_PX,
  WINDOW_MIN_Y_PX,
  getWindowMinY,
} from '../../constants/osConstants';
import type { AppDefinition } from '../../registry/appsRegistry';
import { clampWindowBounds, useOSStore, type WindowState } from '../../store/useOSStore';
import { SquircleIcon } from './AppIcon';
import { WindowErrorBoundary } from './WindowErrorBoundary';

type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

interface WindowBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface WindowFrameProps {
  win: WindowState;
  app: AppDefinition;
  children: ReactNode;
}

interface GestureState {
  mode: 'drag' | 'resize';
  pointerId: number;
  direction?: ResizeDirection;
  startClientX: number;
  startClientY: number;
  startX: number;
  startY: number;
  startWidth: number;
  startHeight: number;
}

export function WindowFrame({ win, app, children }: WindowFrameProps) {
  const {
    activeWindowId,
    viewport,
    focusWindow,
    minimizeWindow,
    toggleMaximizeWindow,
    closeWindow,
    updateWindowBounds,
    setIsInteracting,
  } = useOSStore();

  const sectionRef = useRef<HTMLElement | null>(null);
  const gestureRef = useRef<GestureState | null>(null);
  const liveBoundsRef = useRef<WindowBounds | null>(null);
  const isActive = activeWindowId === win.windowId;

  if (win.isMinimized) {
    return null;
  }

  const minY = Math.max(WINDOW_MIN_Y_PX, getWindowMinY());
  const safeY = Math.max(minY, win.y);

  const applyLiveDomBounds = (bounds: WindowBounds, mode: 'drag' | 'resize') => {
    const el = sectionRef.current;
    if (!el) return;
    el.style.transform = `translate3d(${bounds.x}px, ${bounds.y}px, 0)`;
    if (mode === 'resize') {
      el.style.width = `${bounds.width}px`;
      el.style.height = `${bounds.height}px`;
    }
  };

  const endGesture = (target: HTMLElement | null, pointerId: number) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== pointerId) return;

    if (target) {
      try {
        if (target.hasPointerCapture(pointerId)) {
          target.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore release race
      }
    }

    const finalBounds = liveBoundsRef.current;
    gestureRef.current = null;
    liveBoundsRef.current = null;

    if (sectionRef.current) {
      sectionRef.current.style.willChange = '';
    }

    if (finalBounds) {
      updateWindowBounds(win.windowId, finalBounds);
    }
    setIsInteracting(false);
  };

  const handleTitlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const targetEl = event.target as HTMLElement;
    if (targetEl.closest('[data-window-control="true"]')) return;

    if (!isActive) {
      focusWindow(win.windowId);
    }
    if (win.isMaximized) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    const startBounds: WindowBounds = {
      x: win.x,
      y: safeY,
      width: win.width,
      height: win.height,
    };
    gestureRef.current = {
      mode: 'drag',
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: startBounds.x,
      startY: startBounds.y,
      startWidth: startBounds.width,
      startHeight: startBounds.height,
    };
    liveBoundsRef.current = startBounds;
    if (sectionRef.current) {
      sectionRef.current.style.willChange = 'transform';
    }
    setIsInteracting(true);
  };

  const handleTitlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.mode !== 'drag' || gesture.pointerId !== event.pointerId) return;

    const dx = event.clientX - gesture.startClientX;
    const dy = event.clientY - gesture.startClientY;

    const clamped = clampWindowBounds(
      {
        x: gesture.startX + dx,
        y: Math.max(minY, gesture.startY + dy),
        width: gesture.startWidth,
        height: gesture.startHeight,
      },
      viewport
    );
    liveBoundsRef.current = clamped;
    applyLiveDomBounds(clamped, 'drag');
  };

  const handleResizePointerDown =
    (direction: ResizeDirection) => (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      if (win.isMaximized) return;

      event.stopPropagation();
      if (!isActive) {
        focusWindow(win.windowId);
      }
      event.currentTarget.setPointerCapture(event.pointerId);

      const startBounds: WindowBounds = {
        x: win.x,
        y: safeY,
        width: win.width,
        height: win.height,
      };
      gestureRef.current = {
        mode: 'resize',
        direction,
        pointerId: event.pointerId,
        startClientX: event.clientX,
        startClientY: event.clientY,
        startX: startBounds.x,
        startY: startBounds.y,
        startWidth: startBounds.width,
        startHeight: startBounds.height,
      };
      liveBoundsRef.current = startBounds;
      if (sectionRef.current) {
        sectionRef.current.style.willChange = 'transform, width, height';
      }
      setIsInteracting(true);
    };

  const handleResizePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.mode !== 'resize' || gesture.pointerId !== event.pointerId) return;

    event.stopPropagation();
    const dx = event.clientX - gesture.startClientX;
    const dy = event.clientY - gesture.startClientY;
    const dir = gesture.direction ?? 'se';

    const minX = 12;
    const maxRight = Math.max(minX + MIN_WINDOW_WIDTH_PX, viewport.width - 12);
    const maxBottom = Math.max(minY + MIN_WINDOW_HEIGHT_PX, viewport.height - DOCK_CLEARANCE_PX);

    let nextX = gesture.startX;
    let nextY = gesture.startY;
    let nextWidth = gesture.startWidth;
    let nextHeight = gesture.startHeight;

    if (dir.includes('e')) {
      const rightEdge = Math.min(maxRight, gesture.startX + gesture.startWidth + dx);
      nextWidth = Math.max(MIN_WINDOW_WIDTH_PX, rightEdge - gesture.startX);
    }
    if (dir.includes('s')) {
      const bottomEdge = Math.min(maxBottom, gesture.startY + gesture.startHeight + dy);
      nextHeight = Math.max(MIN_WINDOW_HEIGHT_PX, bottomEdge - gesture.startY);
    }
    if (dir.includes('w')) {
      const rightEdge = gesture.startX + gesture.startWidth;
      const desiredLeft = Math.max(minX, gesture.startX + dx);
      const maxLeft = rightEdge - MIN_WINDOW_WIDTH_PX;
      nextX = Math.min(desiredLeft, maxLeft);
      nextWidth = rightEdge - nextX;
    }
    if (dir.includes('n')) {
      const bottomEdge = gesture.startY + gesture.startHeight;
      const desiredTop = Math.max(minY, gesture.startY + dy);
      const maxTop = bottomEdge - MIN_WINDOW_HEIGHT_PX;
      nextY = Math.min(desiredTop, maxTop);
      nextHeight = bottomEdge - nextY;
    }

    const clamped = clampWindowBounds(
      {
        x: nextX,
        y: Math.max(minY, nextY),
        width: nextWidth,
        height: nextHeight,
      },
      viewport
    );
    liveBoundsRef.current = clamped;
    applyLiveDomBounds(clamped, 'resize');
  };

  const handlePointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    endGesture(event.currentTarget, event.pointerId);
  };

  const maximizedStyle = {
    transform: `translate3d(12px, ${minY}px, 0)`,
    width: `${Math.max(MIN_WINDOW_WIDTH_PX, viewport.width - 24)}px`,
    height: `${Math.max(MIN_WINDOW_HEIGHT_PX, viewport.height - minY - DOCK_CLEARANCE_PX)}px`,
    zIndex: win.zIndex,
  };

  const floatingStyle = {
    transform: `translate3d(${win.x}px, ${safeY}px, 0)`,
    width: `${win.width}px`,
    height: `${win.height}px`,
    zIndex: win.zIndex,
  };

  return (
    <section
      ref={sectionRef}
      aria-label={app.title}
      data-testid={`window-${app.id}`}
      data-window-id={win.windowId}
      data-maximized={win.isMaximized ? 'true' : 'false'}
      data-active={isActive ? 'true' : 'false'}
      onPointerDown={() => {
        if (!isActive) focusWindow(win.windowId);
      }}
      className={`sxn-window-enter sxn-hud-panel fixed top-0 left-0 flex flex-col rounded-[26px] overflow-hidden sxn-glass ${
        isActive ? 'sxn-window-shadow-active' : 'opacity-95'
      }`}
      style={win.isMaximized ? maximizedStyle : floatingStyle}
    >
      {/* Precision HUD Corner Ticks */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t border-l border-cyan-300/60 rounded-tl-sm z-20"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 right-1.5 w-2.5 h-2.5 border-t border-r border-cyan-300/60 rounded-tr-sm z-20"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1.5 left-1.5 w-2.5 h-2.5 border-b border-l border-cyan-300/50 rounded-bl-sm z-20"
      />

      {/* Glowing Header Accent Line */}
      <span
        aria-hidden="true"
        className={`sxn-plasma-rule pointer-events-none absolute inset-x-0 top-0 h-[1.5px] z-20 transition-opacity ${
          isActive ? 'opacity-100' : 'opacity-40'
        }`}
      />

      {/* Title Bar */}
      <div
        className="sxn-os-chrome relative shrink-0 flex items-center justify-between gap-2 px-3.5 h-11 border-b border-cyan-200/15 bg-white/5 cursor-grab active:cursor-grabbing touch-none"
        data-testid={`win-titlebar-${app.id}`}
        onPointerDown={handleTitlePointerDown}
        onPointerMove={handleTitlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onLostPointerCapture={handlePointerEnd}
        onDoubleClick={(event) => {
          if ((event.target as HTMLElement).closest('[data-window-control="true"]')) return;
          toggleMaximizeWindow(win.windowId);
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0 pointer-events-none">
          <SquircleIcon
            name={app.iconName}
            gradient={app.accentGradient}
            glowColor={app.glowColor}
            sizeClass="w-6 h-6 rounded-lg"
            iconClass="w-3.5 h-3.5"
          />
          <span className="text-sm font-semibold text-white truncate">{app.title}</span>
        </div>

        {/* External open button for iframe web apps + >= 32x32 touch window controls */}
        <div className="flex items-center gap-1.5 shrink-0" data-window-control="true">
          {app.kind === 'iframe' && app.url ? (
            <a
              href={app.url}
              target="_blank"
              rel="noopener noreferrer"
              data-window-control="true"
              data-testid={`win-external-${app.id}`}
              className="sxn-pressable inline-flex items-center gap-1 h-7 px-2.5 rounded-full text-[11px] font-semibold text-cyan-50 bg-cyan-400/22 hover:bg-cyan-400/35 border border-cyan-200/40 mr-1"
            >
              <span>เปิดเต็มแท็บ ↗</span>
              <ExternalLink className="w-3 h-3 sr-only" aria-hidden="true" />
            </a>
          ) : null}

          <button
            type="button"
            data-window-control="true"
            data-testid={`win-min-${app.id}`}
            aria-label={`ย่อ ${app.title}`}
            onClick={() => minimizeWindow(win.windowId)}
            className="sxn-pressable min-w-[32px] min-h-[32px] w-8 h-8 rounded-full flex items-center justify-center text-slate-100/85 hover:text-white hover:bg-white/18"
          >
            <Minus className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-window-control="true"
            data-testid={`win-max-${app.id}`}
            aria-label={win.isMaximized ? `คืนขนาด ${app.title}` : `ขยาย ${app.title}`}
            onClick={() => toggleMaximizeWindow(win.windowId)}
            className="sxn-pressable min-w-[32px] min-h-[32px] w-8 h-8 rounded-full flex items-center justify-center text-slate-100/85 hover:text-white hover:bg-white/18"
          >
            {win.isMaximized ? (
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            data-window-control="true"
            data-testid={`win-close-${app.id}`}
            aria-label={`ปิด ${app.title}`}
            onClick={() => closeWindow(win.windowId)}
            className="sxn-pressable min-w-[32px] min-h-[32px] w-8 h-8 rounded-full flex items-center justify-center text-slate-100/85 hover:text-rose-50 hover:bg-rose-500/40"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* App Content Body */}
      <div className="flex-1 min-h-0 min-w-0 relative overflow-hidden">
        <WindowErrorBoundary appTitle={app.title}>{children}</WindowErrorBoundary>
      </div>

      {/* 8-direction Resize Handles */}
      {!win.isMaximized ? (
        <>
          <div
            aria-hidden="true"
            onPointerDown={handleResizePointerDown('n')}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onLostPointerCapture={handlePointerEnd}
            className="absolute top-0 left-3 right-3 h-1.5 cursor-ns-resize touch-none"
          />
          <div
            aria-hidden="true"
            onPointerDown={handleResizePointerDown('s')}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onLostPointerCapture={handlePointerEnd}
            className="absolute bottom-0 left-3 right-3 h-1.5 cursor-ns-resize touch-none"
          />
          <div
            aria-hidden="true"
            onPointerDown={handleResizePointerDown('w')}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onLostPointerCapture={handlePointerEnd}
            className="absolute left-0 top-3 bottom-3 w-1.5 cursor-ew-resize touch-none"
          />
          <div
            aria-hidden="true"
            onPointerDown={handleResizePointerDown('e')}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onLostPointerCapture={handlePointerEnd}
            className="absolute right-0 top-3 bottom-3 w-1.5 cursor-ew-resize touch-none"
          />
          <div
            aria-hidden="true"
            onPointerDown={handleResizePointerDown('nw')}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onLostPointerCapture={handlePointerEnd}
            className="absolute top-0 left-0 w-3.5 h-3.5 cursor-nwse-resize touch-none"
          />
          <div
            aria-hidden="true"
            onPointerDown={handleResizePointerDown('ne')}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onLostPointerCapture={handlePointerEnd}
            className="absolute top-0 right-0 w-3.5 h-3.5 cursor-nesw-resize touch-none"
          />
          <div
            aria-hidden="true"
            onPointerDown={handleResizePointerDown('sw')}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onLostPointerCapture={handlePointerEnd}
            className="absolute bottom-0 left-0 w-3.5 h-3.5 cursor-nesw-resize touch-none"
          />
          <div
            aria-hidden="true"
            data-testid={`win-resize-se-${app.id}`}
            onPointerDown={handleResizePointerDown('se')}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onLostPointerCapture={handlePointerEnd}
            className="absolute bottom-0 right-0 w-5 h-5 cursor-nwse-resize touch-none flex items-end justify-end p-1.5"
          >
            <span className="w-2.5 h-2.5 border-r-2 border-b-2 border-white/45 rounded-br-sm pointer-events-none" />
          </div>
        </>
      ) : null}
    </section>
  );
}
