import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { Maximize2, Minimize2, Minus, X } from 'lucide-react';
import {
  DOCK_CLEARANCE_PX,
  MIN_WINDOW_HEIGHT_PX,
  MIN_WINDOW_WIDTH_PX,
  TOP_BAR_HEIGHT_PX,
} from '../../constants/osConstants';
import type { AppDefinition } from '../../registry/appsRegistry';
import { useOSStore, type WindowState } from '../../store/useOSStore';
import { AppIcon } from './AppIcon';
import { WindowErrorBoundary } from './WindowErrorBoundary';

type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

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

  const gestureRef = useRef<GestureState | null>(null);
  const isActive = activeWindowId === win.windowId;

  if (win.isMinimized) {
    return null;
  }

  const endGesture = (target: HTMLElement, pointerId: number) => {
    if (gestureRef.current && gestureRef.current.pointerId === pointerId) {
      try {
        if (target.hasPointerCapture(pointerId)) {
          target.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore release race on detached nodes
      }
      gestureRef.current = null;
      setIsInteracting(false);
    }
  };

  const handleTitlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const targetEl = event.target as HTMLElement;
    if (targetEl.closest('[data-window-control="true"]')) return;

    focusWindow(win.windowId);
    if (win.isMaximized) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    gestureRef.current = {
      mode: 'drag',
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: win.x,
      startY: win.y,
      startWidth: win.width,
      startHeight: win.height,
    };
    setIsInteracting(true);
  };

  const handleTitlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.mode !== 'drag' || gesture.pointerId !== event.pointerId) return;

    const dx = event.clientX - gesture.startClientX;
    const dy = event.clientY - gesture.startClientY;

    updateWindowBounds(win.windowId, {
      x: gesture.startX + dx,
      y: gesture.startY + dy,
      width: gesture.startWidth,
      height: gesture.startHeight,
    });
  };

  const handleResizePointerDown =
    (direction: ResizeDirection) => (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      if (win.isMaximized) return;

      event.stopPropagation();
      focusWindow(win.windowId);
      event.currentTarget.setPointerCapture(event.pointerId);

      gestureRef.current = {
        mode: 'resize',
        direction,
        pointerId: event.pointerId,
        startClientX: event.clientX,
        startClientY: event.clientY,
        startX: win.x,
        startY: win.y,
        startWidth: win.width,
        startHeight: win.height,
      };
      setIsInteracting(true);
    };

  const handleResizePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.mode !== 'resize' || gesture.pointerId !== event.pointerId) return;

    event.stopPropagation();
    const dx = event.clientX - gesture.startClientX;
    const dy = event.clientY - gesture.startClientY;
    const dir = gesture.direction ?? 'se';

    let nextX = gesture.startX;
    let nextY = gesture.startY;
    let nextWidth = gesture.startWidth;
    let nextHeight = gesture.startHeight;

    if (dir.includes('e')) {
      nextWidth = Math.max(MIN_WINDOW_WIDTH_PX, gesture.startWidth + dx);
    }
    if (dir.includes('s')) {
      nextHeight = Math.max(MIN_WINDOW_HEIGHT_PX, gesture.startHeight + dy);
    }
    if (dir.includes('w')) {
      const candidate = gesture.startWidth - dx;
      if (candidate >= MIN_WINDOW_WIDTH_PX) {
        nextWidth = candidate;
        nextX = gesture.startX + dx;
      } else {
        nextWidth = MIN_WINDOW_WIDTH_PX;
        nextX = gesture.startX + (gesture.startWidth - MIN_WINDOW_WIDTH_PX);
      }
    }
    if (dir.includes('n')) {
      const candidate = gesture.startHeight - dy;
      const minY = TOP_BAR_HEIGHT_PX + 10;
      if (candidate >= MIN_WINDOW_HEIGHT_PX && gesture.startY + dy >= minY) {
        nextHeight = candidate;
        nextY = gesture.startY + dy;
      }
    }

    updateWindowBounds(win.windowId, {
      x: nextX,
      y: nextY,
      width: nextWidth,
      height: nextHeight,
    });
  };

  const handlePointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    endGesture(event.currentTarget, event.pointerId);
  };

  const maximizedStyle = {
    transform: `translate3d(10px, ${TOP_BAR_HEIGHT_PX + 8}px, 0)`,
    width: `${Math.max(MIN_WINDOW_WIDTH_PX, viewport.width - 20)}px`,
    height: `${Math.max(MIN_WINDOW_HEIGHT_PX, viewport.height - TOP_BAR_HEIGHT_PX - DOCK_CLEARANCE_PX)}px`,
    zIndex: win.zIndex,
  };

  const floatingStyle = {
    transform: `translate3d(${win.x}px, ${win.y}px, 0)`,
    width: `${win.width}px`,
    height: `${win.height}px`,
    zIndex: win.zIndex,
  };

  return (
    <section
      aria-label={app.title}
      data-testid={`window-${app.id}`}
      data-window-id={win.windowId}
      data-maximized={win.isMaximized ? 'true' : 'false'}
      data-active={isActive ? 'true' : 'false'}
      onPointerDown={() => {
        if (!isActive) focusWindow(win.windowId);
      }}
      className={`sxn-window-enter fixed top-0 left-0 flex flex-col rounded-2xl overflow-hidden sxn-glass ${
        isActive ? 'sxn-window-shadow-active border-sky-200/30' : 'opacity-[0.94]'
      }`}
      style={win.isMaximized ? maximizedStyle : floatingStyle}
    >
      {/* Title Bar — Pointer Events + touch-action: none prevent Safari pull-to-refresh */}
      <div
        className="sxn-os-chrome shrink-0 flex items-center justify-between gap-2 px-3 h-11 border-b border-sky-100/12 bg-slate-950/35 cursor-grab active:cursor-grabbing touch-none"
        data-testid={`win-titlebar-${app.id}`}
        onPointerDown={handleTitlePointerDown}
        onPointerMove={handleTitlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onDoubleClick={(event) => {
          if ((event.target as HTMLElement).closest('[data-window-control="true"]')) return;
          toggleMaximizeWindow(win.windowId);
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0 pointer-events-none">
          <span
            className="w-6 h-6 shrink-0 rounded-lg flex items-center justify-center text-white shadow-sm"
            style={{ background: app.accentGradient }}
          >
            <AppIcon name={app.iconName} className="w-3.5 h-3.5" />
          </span>
          <span className="text-sm font-medium text-slate-100 truncate">{app.title}</span>
        </div>

        {/* Touch-friendly window controls (>= 32x32 hit areas) */}
        <div className="flex items-center gap-1 shrink-0" data-window-control="true">
          <button
            type="button"
            data-window-control="true"
            data-testid={`win-min-${app.id}`}
            aria-label={`Minimize ${app.title}`}
            onClick={() => minimizeWindow(win.windowId)}
            className="sxn-pressable min-w-[32px] min-h-[32px] w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-200/15"
          >
            <Minus className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-window-control="true"
            data-testid={`win-max-${app.id}`}
            aria-label={win.isMaximized ? `Restore ${app.title}` : `Maximize ${app.title}`}
            onClick={() => toggleMaximizeWindow(win.windowId)}
            className="sxn-pressable min-w-[32px] min-h-[32px] w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-200/15"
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
            aria-label={`Close ${app.title}`}
            onClick={() => closeWindow(win.windowId)}
            className="sxn-pressable min-w-[32px] min-h-[32px] w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-rose-100 hover:bg-rose-500/35"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* App Content Body wrapped in isolated Error Boundary */}
      <div className="flex-1 min-h-0 min-w-0 relative overflow-hidden">
        <WindowErrorBoundary appTitle={app.title}>{children}</WindowErrorBoundary>
      </div>

      {/* 8-direction Resize Handles (disabled when maximized) */}
      {!win.isMaximized ? (
        <>
          <div
            aria-hidden="true"
            onPointerDown={handleResizePointerDown('n')}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            className="absolute top-0 left-3 right-3 h-1.5 cursor-ns-resize touch-none"
          />
          <div
            aria-hidden="true"
            onPointerDown={handleResizePointerDown('s')}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            className="absolute bottom-0 left-3 right-3 h-1.5 cursor-ns-resize touch-none"
          />
          <div
            aria-hidden="true"
            onPointerDown={handleResizePointerDown('w')}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            className="absolute left-0 top-3 bottom-3 w-1.5 cursor-ew-resize touch-none"
          />
          <div
            aria-hidden="true"
            onPointerDown={handleResizePointerDown('e')}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            className="absolute right-0 top-3 bottom-3 w-1.5 cursor-ew-resize touch-none"
          />
          <div
            aria-hidden="true"
            onPointerDown={handleResizePointerDown('nw')}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            className="absolute top-0 left-0 w-3.5 h-3.5 cursor-nwse-resize touch-none"
          />
          <div
            aria-hidden="true"
            onPointerDown={handleResizePointerDown('ne')}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            className="absolute top-0 right-0 w-3.5 h-3.5 cursor-nesw-resize touch-none"
          />
          <div
            aria-hidden="true"
            onPointerDown={handleResizePointerDown('sw')}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            className="absolute bottom-0 left-0 w-3.5 h-3.5 cursor-nesw-resize touch-none"
          />
          <div
            aria-hidden="true"
            data-testid={`win-resize-se-${app.id}`}
            onPointerDown={handleResizePointerDown('se')}
            onPointerMove={handleResizePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            className="absolute bottom-0 right-0 w-5 h-5 cursor-nwse-resize touch-none flex items-end justify-end p-1"
          >
            <span className="w-2.5 h-2.5 border-r-2 border-b-2 border-sky-200/45 rounded-br-sm pointer-events-none" />
          </div>
        </>
      ) : null}
    </section>
  );
}
