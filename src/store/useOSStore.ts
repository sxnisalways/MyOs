import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  DOCK_CLEARANCE_PX,
  MAX_CONCURRENT_WINDOWS,
  MIN_WINDOW_HEIGHT_PX,
  MIN_WINDOW_WIDTH_PX,
  MOBILE_BREAKPOINT_PX,
  STORAGE_KEYS,
  TOP_BAR_HEIGHT_PX,
  isValidThemeId,
  type ThemeId,
} from '../constants/osConstants';
import { getAppById, type AppDefinition } from '../registry/appsRegistry';

export interface WindowState {
  windowId: string;
  appId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  isMinimized: boolean;
  isMaximized: boolean;
  lastFocusedAt: number;
  prevBounds?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface ViewportState {
  width: number;
  height: number;
}

export interface PointerTelemetry {
  lastPointerType: string;
  maxTouchPoints: number;
  activePointers: number;
}

export type AuroraPauseReason =
  | 'running'
  | 'eco-mode'
  | 'window-maximized'
  | 'mobile-sheet-open'
  | 'tab-hidden'
  | 'reduced-motion';

interface PersistedOSState {
  version: 1;
  theme: ThemeId;
  ecoMode: boolean;
  windows: WindowState[];
  activeWindowId: string | null;
  activeIframeWindowId: string | null;
  hasVisited: boolean;
}

export interface OSBackupResult {
  ok: boolean;
  message: string;
}

interface OSStoreValue {
  theme: ThemeId;
  ecoMode: boolean;
  windows: WindowState[];
  activeWindowId: string | null;
  activeIframeWindowId: string | null;
  activeMobileAppId: string | null;
  isInteracting: boolean;
  spotlightOpen: boolean;
  viewport: ViewportState;
  isMobile: boolean;
  hasMaximizedWindow: boolean;
  visibleWindowCount: number;
  minimizedWindowCount: number;
  liveIframeCount: number;
  pointerTelemetry: PointerTelemetry;
  auroraPauseReason: AuroraPauseReason;
  lastGuardrailNotice: string | null;
  hasVisited: boolean;
  setTheme: (theme: ThemeId) => void;
  setEcoMode: (value: boolean) => void;
  toggleEcoMode: () => void;
  openApp: (appId: string) => void;
  handleDockClick: (appId: string) => void;
  focusWindow: (windowId: string) => void;
  minimizeWindow: (windowId: string) => void;
  toggleMaximizeWindow: (windowId: string) => void;
  closeWindow: (windowId: string) => void;
  updateWindowBounds: (
    windowId: string,
    bounds: { x: number; y: number; width: number; height: number }
  ) => void;
  resumeIframeWindow: (windowId: string) => void;
  closeMobileAppSheet: () => void;
  setIsInteracting: (interacting: boolean) => void;
  setSpotlightOpen: (open: boolean) => void;
  toggleSpotlight: () => void;
  setAuroraPauseReason: (reason: AuroraPauseReason) => void;
  resetLayout: () => void;
  exportBackupJson: () => string;
  importBackupJson: (raw: string) => OSBackupResult;
  clearGuardrailNotice: () => void;
}

const OSStoreContext = createContext<OSStoreValue | null>(null);

function getInitialViewport(): ViewportState {
  if (typeof window === 'undefined') {
    return { width: 1024, height: 768 };
  }
  return {
    width: window.innerWidth,
    height: window.innerHeight,
  };
}

function getSafeMaxTouchPoints(): number {
  if (typeof navigator === 'undefined') return 0;
  return navigator.maxTouchPoints ?? 0;
}

function clampWindowBounds(
  bounds: { x: number; y: number; width: number; height: number },
  viewport: ViewportState
): { x: number; y: number; width: number; height: number } {
  const maxWidth = Math.max(MIN_WINDOW_WIDTH_PX, viewport.width - 24);
  const maxHeight = Math.max(
    MIN_WINDOW_HEIGHT_PX,
    viewport.height - TOP_BAR_HEIGHT_PX - DOCK_CLEARANCE_PX
  );

  const width = Math.min(Math.max(bounds.width, MIN_WINDOW_WIDTH_PX), maxWidth);
  const height = Math.min(Math.max(bounds.height, MIN_WINDOW_HEIGHT_PX), maxHeight);

  const minX = 12;
  const maxX = Math.max(minX, viewport.width - width - 12);
  const minY = TOP_BAR_HEIGHT_PX + 10;
  const maxY = Math.max(minY, viewport.height - DOCK_CLEARANCE_PX - 44);

  const x = Math.min(Math.max(bounds.x, minX), maxX);
  const y = Math.min(Math.max(bounds.y, minY), maxY);

  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height),
  };
}

function createWindowForApp(
  app: AppDefinition,
  viewport: ViewportState,
  zIndex: number,
  cascadeIndex: number,
  now: number
): WindowState {
  const offset = (cascadeIndex % 5) * 26;
  const centeredX = Math.round((viewport.width - app.defaultSize.width) / 2) + offset - 20;
  const usableHeight = viewport.height - TOP_BAR_HEIGHT_PX - DOCK_CLEARANCE_PX;
  const centeredY =
    TOP_BAR_HEIGHT_PX + Math.max(16, Math.round((usableHeight - app.defaultSize.height) / 2)) + offset - 16;

  const clamped = clampWindowBounds(
    {
      x: centeredX,
      y: centeredY,
      width: app.defaultSize.width,
      height: app.defaultSize.height,
    },
    viewport
  );

  return {
    windowId: `win-${app.id}`,
    appId: app.id,
    x: clamped.x,
    y: clamped.y,
    width: clamped.width,
    height: clamped.height,
    zIndex,
    isMinimized: false,
    isMaximized: false,
    lastFocusedAt: now,
  };
}

function getNextZIndex(windows: WindowState[]): number {
  return windows.reduce((max, win) => Math.max(max, win.zIndex), 10) + 1;
}

function sanitizeWindow(candidate: unknown, viewport: ViewportState): WindowState | null {
  if (!candidate || typeof candidate !== 'object') return null;
  const w = candidate as Partial<WindowState>;
  if (typeof w.appId !== 'string' || typeof w.windowId !== 'string') return null;
  if (!getAppById(w.appId)) return null;

  const clamped = clampWindowBounds(
    {
      x: typeof w.x === 'number' && Number.isFinite(w.x) ? w.x : 80,
      y: typeof w.y === 'number' && Number.isFinite(w.y) ? w.y : 64,
      width: typeof w.width === 'number' && Number.isFinite(w.width) ? w.width : 580,
      height: typeof w.height === 'number' && Number.isFinite(w.height) ? w.height : 420,
    },
    viewport
  );

  const prev =
    w.prevBounds &&
    typeof w.prevBounds.x === 'number' &&
    typeof w.prevBounds.y === 'number' &&
    typeof w.prevBounds.width === 'number' &&
    typeof w.prevBounds.height === 'number'
      ? clampWindowBounds(w.prevBounds, viewport)
      : undefined;

  return {
    windowId: w.windowId,
    appId: w.appId,
    x: clamped.x,
    y: clamped.y,
    width: clamped.width,
    height: clamped.height,
    zIndex: typeof w.zIndex === 'number' && Number.isFinite(w.zIndex) ? w.zIndex : 11,
    isMinimized: Boolean(w.isMinimized),
    isMaximized: Boolean(w.isMaximized),
    lastFocusedAt:
      typeof w.lastFocusedAt === 'number' && Number.isFinite(w.lastFocusedAt)
        ? w.lastFocusedAt
        : Date.now(),
    prevBounds: prev,
  };
}

function enforceWindowCap(
  windows: WindowState[],
  keepWindowId: string
): { windows: WindowState[]; evictedTitle: string | null } {
  const visible = windows.filter((w) => !w.isMinimized);
  if (visible.length <= MAX_CONCURRENT_WINDOWS) {
    return { windows, evictedTitle: null };
  }

  const candidates = visible
    .filter((w) => w.windowId !== keepWindowId)
    .sort((a, b) => a.lastFocusedAt - b.lastFocusedAt);

  if (candidates.length === 0) {
    return { windows, evictedTitle: null };
  }

  const toMinimizeIds = new Set<string>();
  let excess = visible.length - MAX_CONCURRENT_WINDOWS;
  let lastEvictedTitle: string | null = null;

  for (const candidate of candidates) {
    if (excess <= 0) break;
    toMinimizeIds.add(candidate.windowId);
    const app = getAppById(candidate.appId);
    lastEvictedTitle = app ? app.shortTitle : candidate.appId;
    excess -= 1;
  }

  return {
    windows: windows.map((w) =>
      toMinimizeIds.has(w.windowId) ? { ...w, isMinimized: true, isMaximized: false } : w
    ),
    evictedTitle: lastEvictedTitle,
  };
}

function loadInitialState(viewport: ViewportState): PersistedOSState {
  const welcomeApp = getAppById('welcome')!;
  const isDesktop = viewport.width >= MOBILE_BREAKPOINT_PX;
  const fallbackWindows = isDesktop
    ? [createWindowForApp(welcomeApp, viewport, 11, 0, Date.now())]
    : [];

  const fallback: PersistedOSState = {
    version: 1,
    theme: 'midnight-aurora',
    ecoMode: false,
    windows: fallbackWindows,
    activeWindowId: fallbackWindows[0]?.windowId ?? null,
    activeIframeWindowId: null,
    hasVisited: true,
  };

  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.STATE);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedOSState>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const theme: ThemeId = isValidThemeId(parsed.theme) ? parsed.theme : 'midnight-aurora';
    const ecoMode = typeof parsed.ecoMode === 'boolean' ? parsed.ecoMode : false;
    const rawWindows = Array.isArray(parsed.windows) ? parsed.windows : [];
    const seen = new Set<string>();
    const sanitizedWindows: WindowState[] = [];

    for (const item of rawWindows) {
      const win = sanitizeWindow(item, viewport);
      if (win && !seen.has(win.windowId)) {
        seen.add(win.windowId);
        sanitizedWindows.push(win);
      }
    }

    const activeWindowId =
      typeof parsed.activeWindowId === 'string' &&
      sanitizedWindows.some((w) => w.windowId === parsed.activeWindowId && !w.isMinimized)
        ? parsed.activeWindowId
        : sanitizedWindows.find((w) => !w.isMinimized)?.windowId ?? null;

    const activeIframeWindowId =
      typeof parsed.activeIframeWindowId === 'string' &&
      sanitizedWindows.some((w) => w.windowId === parsed.activeIframeWindowId)
        ? parsed.activeIframeWindowId
        : null;

    const capped = enforceWindowCap(sanitizedWindows, activeWindowId ?? '').windows;

    return {
      version: 1,
      theme,
      ecoMode,
      windows: capped,
      activeWindowId,
      activeIframeWindowId,
      hasVisited: true,
    };
  } catch {
    return fallback;
  }
}

export function OSStoreProvider({ children }: { children: ReactNode }) {
  const [viewport, setViewport] = useState<ViewportState>(() => getInitialViewport());
  const [initialState] = useState<PersistedOSState>(() => loadInitialState(getInitialViewport()));

  const [theme, setThemeState] = useState<ThemeId>(initialState.theme);
  const [ecoMode, setEcoModeState] = useState<boolean>(initialState.ecoMode);
  const [windows, setWindows] = useState<WindowState[]>(initialState.windows);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(initialState.activeWindowId);
  const [activeIframeWindowId, setActiveIframeWindowId] = useState<string | null>(
    initialState.activeIframeWindowId
  );
  const [activeMobileAppId, setActiveMobileAppId] = useState<string | null>(null);
  const [isInteracting, setIsInteracting] = useState<boolean>(false);
  const [spotlightOpen, setSpotlightOpen] = useState<boolean>(false);
  const [auroraPauseReason, setAuroraPauseReason] = useState<AuroraPauseReason>('running');
  const [lastGuardrailNotice, setLastGuardrailNotice] = useState<string | null>(null);
  const [hasVisited] = useState<boolean>(initialState.hasVisited);
  const [pointerTelemetry, setPointerTelemetry] = useState<PointerTelemetry>(() => ({
    lastPointerType: 'none',
    maxTouchPoints: getSafeMaxTouchPoints(),
    activePointers: 0,
  }));

  const noticeTimerRef = useRef<number | null>(null);
  const activePointerIdsRef = useRef<Set<number>>(new Set());
  const isMobile = viewport.width < MOBILE_BREAKPOINT_PX;

  const showGuardrailNotice = useCallback((message: string) => {
    setLastGuardrailNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setLastGuardrailNotice(null);
      noticeTimerRef.current = null;
    }, 3600);
  }, []);

  const clearGuardrailNotice = useCallback(() => {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
    setLastGuardrailNotice(null);
  }, []);

  // Sync theme and Eco Mode attributes on <html> for CSS tokens and instant blur cutoff
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.ecoMode = ecoMode ? 'true' : 'false';
  }, [theme, ecoMode]);

  // Persist OS state to localStorage
  useEffect(() => {
    try {
      const payload: PersistedOSState = {
        version: 1,
        theme,
        ecoMode,
        windows,
        activeWindowId,
        activeIframeWindowId,
        hasVisited,
      };
      window.localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(payload));
    } catch {
      // Ignore quota / privacy mode storage errors gracefully
    }
  }, [theme, ecoMode, windows, activeWindowId, activeIframeWindowId, hasVisited]);

  // Viewport listener & safe window clamping
  useEffect(() => {
    const handleResize = () => {
      const next = { width: window.innerWidth, height: window.innerHeight };
      setViewport(next);
      if (next.width >= MOBILE_BREAKPOINT_PX) {
        setWindows((prev) =>
          prev.map((win) => {
            if (win.isMaximized) return win;
            const clamped = clampWindowBounds(win, next);
            return { ...win, ...clamped };
          })
        );
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  // Global pointer telemetry for iPad/iPhone touch diagnostics
  useEffect(() => {
    const updateActiveCount = (pointerType?: string) => {
      setPointerTelemetry((prev) => ({
        lastPointerType: pointerType ?? prev.lastPointerType,
        maxTouchPoints: getSafeMaxTouchPoints(),
        activePointers: activePointerIdsRef.current.size,
      }));
    };

    const onDown = (event: PointerEvent) => {
      activePointerIdsRef.current.add(event.pointerId);
      updateActiveCount(event.pointerType);
    };

    const onMove = (event: PointerEvent) => {
      setPointerTelemetry((prev) =>
        prev.lastPointerType === event.pointerType
          ? prev
          : {
              ...prev,
              lastPointerType: event.pointerType,
              maxTouchPoints: getSafeMaxTouchPoints(),
            }
      );
    };

    const onUp = (event: PointerEvent) => {
      activePointerIdsRef.current.delete(event.pointerId);
      updateActiveCount(event.pointerType);
    };

    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  // Global Cmd+K / Ctrl+K Spotlight shortcut
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSpotlightOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const setTheme = useCallback((nextTheme: ThemeId) => {
    setThemeState(nextTheme);
  }, []);

  const setEcoMode = useCallback((value: boolean) => {
    setEcoModeState(value);
  }, []);

  const toggleEcoMode = useCallback(() => {
    setEcoModeState((prev) => !prev);
  }, []);

  const openApp = useCallback(
    (appId: string) => {
      const app = getAppById(appId);
      if (!app) return;

      if (app.kind === 'external' && app.url) {
        window.open(app.url, '_blank', 'noopener,noreferrer');
        return;
      }

      if (isMobile) {
        setActiveMobileAppId(app.id);
        if (app.kind === 'iframe') {
          setActiveIframeWindowId(`win-${app.id}`);
        }
        return;
      }

      const now = Date.now();
      const targetWindowId = `win-${app.id}`;

      setWindows((prev) => {
        const nextZ = getNextZIndex(prev);
        const existing = prev.find((w) => w.windowId === targetWindowId);

        let updated: WindowState[];
        if (existing) {
          updated = prev.map((w) =>
            w.windowId === targetWindowId
              ? { ...w, isMinimized: false, zIndex: nextZ, lastFocusedAt: now }
              : w
          );
        } else {
          const created = createWindowForApp(app, viewport, nextZ, prev.length, now);
          updated = [...prev, created];
        }

        const capped = enforceWindowCap(updated, targetWindowId);
        if (capped.evictedTitle) {
          showGuardrailNotice(
            `RAM Guard: Auto-minimized ${capped.evictedTitle} (max ${MAX_CONCURRENT_WINDOWS} windows)`
          );
        }
        return capped.windows;
      });

      setActiveWindowId(targetWindowId);
      if (app.kind === 'iframe') {
        setActiveIframeWindowId(targetWindowId);
      }
    },
    [isMobile, viewport, showGuardrailNotice]
  );

  const focusWindow = useCallback((windowId: string) => {
    const now = Date.now();
    setWindows((prev) => {
      if (!prev.some((w) => w.windowId === windowId)) return prev;
      const nextZ = getNextZIndex(prev);
      return prev.map((w) =>
        w.windowId === windowId ? { ...w, isMinimized: false, zIndex: nextZ, lastFocusedAt: now } : w
      );
    });
    setActiveWindowId(windowId);
  }, []);

  const minimizeWindow = useCallback((windowId: string) => {
    setWindows((prev) => {
      const updated = prev.map((w) =>
        w.windowId === windowId ? { ...w, isMinimized: true, isMaximized: false } : w
      );
      setActiveWindowId((currentActive) => {
        if (currentActive !== windowId) return currentActive;
        const remaining = updated
          .filter((w) => !w.isMinimized)
          .sort((a, b) => b.zIndex - a.zIndex);
        return remaining[0]?.windowId ?? null;
      });
      return updated;
    });
  }, []);

  const handleDockClick = useCallback(
    (appId: string) => {
      if (isMobile) {
        openApp(appId);
        return;
      }

      const targetWindowId = `win-${appId}`;
      const existing = windows.find((w) => w.windowId === targetWindowId);
      if (!existing || existing.isMinimized) {
        openApp(appId);
        return;
      }
      if (activeWindowId === targetWindowId) {
        minimizeWindow(targetWindowId);
        return;
      }
      focusWindow(targetWindowId);
    },
    [isMobile, windows, activeWindowId, openApp, minimizeWindow, focusWindow]
  );

  const toggleMaximizeWindow = useCallback(
    (windowId: string) => {
      const now = Date.now();
      setWindows((prev) => {
        const nextZ = getNextZIndex(prev);
        return prev.map((w) => {
          if (w.windowId !== windowId) return w;
          if (w.isMaximized) {
            const restored = w.prevBounds
              ? clampWindowBounds(w.prevBounds, viewport)
              : clampWindowBounds({ x: w.x, y: w.y, width: 600, height: 440 }, viewport);
            return {
              ...w,
              ...restored,
              isMaximized: false,
              prevBounds: undefined,
              zIndex: nextZ,
              lastFocusedAt: now,
            };
          }
          return {
            ...w,
            isMaximized: true,
            isMinimized: false,
            prevBounds: { x: w.x, y: w.y, width: w.width, height: w.height },
            zIndex: nextZ,
            lastFocusedAt: now,
          };
        });
      });
      setActiveWindowId(windowId);
    },
    [viewport]
  );

  const closeWindow = useCallback((windowId: string) => {
    setWindows((prev) => {
      const remaining = prev.filter((w) => w.windowId !== windowId);
      setActiveWindowId((currentActive) => {
        if (currentActive !== windowId) return currentActive;
        const visible = remaining
          .filter((w) => !w.isMinimized)
          .sort((a, b) => b.zIndex - a.zIndex);
        return visible[0]?.windowId ?? null;
      });
      return remaining;
    });
    setActiveIframeWindowId((current) => (current === windowId ? null : current));
  }, []);

  const updateWindowBounds = useCallback(
    (windowId: string, bounds: { x: number; y: number; width: number; height: number }) => {
      const clamped = clampWindowBounds(bounds, viewport);
      setWindows((prev) =>
        prev.map((w) => (w.windowId === windowId ? { ...w, ...clamped } : w))
      );
    },
    [viewport]
  );

  const resumeIframeWindow = useCallback((windowId: string) => {
    setActiveIframeWindowId(windowId);
  }, []);

  const closeMobileAppSheet = useCallback(() => {
    setActiveMobileAppId(null);
  }, []);

  const toggleSpotlight = useCallback(() => {
    setSpotlightOpen((prev) => !prev);
  }, []);

  const resetLayout = useCallback(() => {
    const welcomeApp = getAppById('welcome')!;
    const currentViewport = getInitialViewport();
    const isDesktopNow = currentViewport.width >= MOBILE_BREAKPOINT_PX;

    if (isDesktopNow) {
      const fresh = createWindowForApp(welcomeApp, currentViewport, 11, 0, Date.now());
      setWindows([fresh]);
      setActiveWindowId(fresh.windowId);
    } else {
      setWindows([]);
      setActiveWindowId(null);
      setActiveMobileAppId(null);
    }
    setActiveIframeWindowId(null);
    setSpotlightOpen(false);
    showGuardrailNotice('Workspace layout reset');
  }, [showGuardrailNotice]);

  const exportBackupJson = useCallback(() => {
    const snapshot: PersistedOSState = {
      version: 1,
      theme,
      ecoMode,
      windows,
      activeWindowId,
      activeIframeWindowId,
      hasVisited: true,
    };
    return JSON.stringify(snapshot, null, 2);
  }, [theme, ecoMode, windows, activeWindowId, activeIframeWindowId]);

  const importBackupJson = useCallback(
    (raw: string): OSBackupResult => {
      try {
        const parsed = JSON.parse(raw) as Partial<PersistedOSState>;
        if (!parsed || typeof parsed !== 'object') {
          return { ok: false, message: 'Invalid JSON payload: expected an object.' };
        }
        if (parsed.theme !== undefined && !isValidThemeId(parsed.theme)) {
          return { ok: false, message: 'Unknown theme ID in backup JSON.' };
        }
        if (parsed.ecoMode !== undefined && typeof parsed.ecoMode !== 'boolean') {
          return { ok: false, message: 'Invalid ecoMode flag in backup JSON.' };
        }

        const nextTheme: ThemeId = parsed.theme ?? theme;
        const nextEco: boolean = parsed.ecoMode ?? ecoMode;
        const rawWindows = Array.isArray(parsed.windows) ? parsed.windows : [];
        const seen = new Set<string>();
        const sanitized: WindowState[] = [];

        for (const item of rawWindows) {
          const win = sanitizeWindow(item, viewport);
          if (win && !seen.has(win.windowId)) {
            seen.add(win.windowId);
            sanitized.push(win);
          }
        }

        const nextActive =
          typeof parsed.activeWindowId === 'string' &&
          sanitized.some((w) => w.windowId === parsed.activeWindowId && !w.isMinimized)
            ? parsed.activeWindowId
            : sanitized.find((w) => !w.isMinimized)?.windowId ?? null;

        const capped = enforceWindowCap(sanitized, nextActive ?? '').windows;

        setThemeState(nextTheme);
        setEcoModeState(nextEco);
        setWindows(capped);
        setActiveWindowId(nextActive);
        setActiveIframeWindowId(
          typeof parsed.activeIframeWindowId === 'string' &&
            capped.some((w) => w.windowId === parsed.activeIframeWindowId)
            ? parsed.activeIframeWindowId
            : null
        );
        showGuardrailNotice('Imported SxnOS backup configuration');
        return {
          ok: true,
          message: `Restored theme "${nextTheme}", Eco Mode ${nextEco ? 'ON' : 'OFF'}, and ${capped.length} window(s).`,
        };
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? `Parse error: ${err.message}` : 'Invalid JSON backup.',
        };
      }
    },
    [theme, ecoMode, viewport, showGuardrailNotice]
  );

  const hasMaximizedWindow = useMemo(
    () => windows.some((w) => !w.isMinimized && w.isMaximized),
    [windows]
  );

  const visibleWindowCount = useMemo(
    () => windows.filter((w) => !w.isMinimized).length,
    [windows]
  );

  const minimizedWindowCount = useMemo(
    () => windows.filter((w) => w.isMinimized).length,
    [windows]
  );

  const liveIframeCount = useMemo(() => {
    if (!activeIframeWindowId) return 0;
    const activeWin = windows.find((w) => w.windowId === activeIframeWindowId && !w.isMinimized);
    return activeWin ? 1 : 0;
  }, [activeIframeWindowId, windows]);

  const value = useMemo<OSStoreValue>(
    () => ({
      theme,
      ecoMode,
      windows,
      activeWindowId,
      activeIframeWindowId,
      activeMobileAppId,
      isInteracting,
      spotlightOpen,
      viewport,
      isMobile,
      hasMaximizedWindow,
      visibleWindowCount,
      minimizedWindowCount,
      liveIframeCount,
      pointerTelemetry,
      auroraPauseReason,
      lastGuardrailNotice,
      hasVisited,
      setTheme,
      setEcoMode,
      toggleEcoMode,
      openApp,
      handleDockClick,
      focusWindow,
      minimizeWindow,
      toggleMaximizeWindow,
      closeWindow,
      updateWindowBounds,
      resumeIframeWindow,
      closeMobileAppSheet,
      setIsInteracting,
      setSpotlightOpen,
      toggleSpotlight,
      setAuroraPauseReason,
      resetLayout,
      exportBackupJson,
      importBackupJson,
      clearGuardrailNotice,
    }),
    [
      theme,
      ecoMode,
      windows,
      activeWindowId,
      activeIframeWindowId,
      activeMobileAppId,
      isInteracting,
      spotlightOpen,
      viewport,
      isMobile,
      hasMaximizedWindow,
      visibleWindowCount,
      minimizedWindowCount,
      liveIframeCount,
      pointerTelemetry,
      auroraPauseReason,
      lastGuardrailNotice,
      hasVisited,
      setTheme,
      setEcoMode,
      toggleEcoMode,
      openApp,
      handleDockClick,
      focusWindow,
      minimizeWindow,
      toggleMaximizeWindow,
      closeWindow,
      updateWindowBounds,
      resumeIframeWindow,
      closeMobileAppSheet,
      toggleSpotlight,
      resetLayout,
      exportBackupJson,
      importBackupJson,
      clearGuardrailNotice,
    ]
  );

  return createElement(OSStoreContext.Provider, { value }, children);
}

export function useOSStore(): OSStoreValue {
  const ctx = useContext(OSStoreContext);
  if (!ctx) {
    throw new Error('useOSStore must be used inside OSStoreProvider');
  }
  return ctx;
}
