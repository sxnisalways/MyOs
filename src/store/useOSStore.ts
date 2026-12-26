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
  ARCADE_SKINS,
  CORES_3D,
  DEFAULT_ARCADE_STATS,
  DEFAULT_FOCUS_DATA,
  DOCK_CLEARANCE_PX,
  MAX_CONCURRENT_WINDOWS,
  MAX_PINNED_DOCK_APPS,
  MIN_WINDOW_HEIGHT_PX,
  MIN_WINDOW_WIDTH_PX,
  MOBILE_BREAKPOINT_PX,
  STORAGE_KEYS,
  WALLPAPER_MAX_BYTES,
  WINDOW_MIN_Y_PX,
  getWindowMinY,
  isValidArcadeSkinId,
  isValidCore3DId,
  isValidThemeId,
  type ArcadeSkinId,
  type ArcadeStats,
  type Core3DId,
  type FocusData,
  type FocusTodoItem,
  type ThemeId,
} from '../constants/osConstants';
import {
  DEFAULT_PINNED_DOCK_IDS,
  getGradientPreset,
  isSafeHttpUrl,
  resolveAppById,
  type AppCategory,
  type AppDefinition,
  type CustomWebAppInput,
} from '../registry/appsRegistry';
import {
  playTap,
  playToggle,
  playWindowClose,
  playWindowOpen,
  setUiSfxEnabled as setUiSfxModuleEnabled,
} from '../utils/uiSoundFx';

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

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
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
  | '3d-backdrop'
  | 'eco-mode'
  | 'custom-wallpaper'
  | 'window-maximized'
  | 'mobile-sheet-open'
  | 'tab-hidden'
  | 'reduced-motion';

export type Backdrop3DStatus =
  | 'active'
  | 'paused-holo-lab'
  | 'paused-eco'
  | 'paused-wallpaper'
  | 'paused-disabled'
  | 'paused-maximized'
  | 'paused-mobile-sheet'
  | 'paused-hidden'
  | 'fallback-webgl';

interface PersistedOSState {
  version: 3;
  theme: ThemeId;
  ecoMode: boolean;
  uiSfxEnabled: boolean;
  active3DCore: Core3DId;
  backdrop3DEnabled: boolean;
  pinnedDockIds: string[];
  windows: WindowState[];
  activeWindowId: string | null;
  activeIframeWindowId: string | null;
  hasVisited: boolean;
}

interface OSBackupPayload extends PersistedOSState {
  customApps: AppDefinition[];
  notes: NoteItem[];
  arcade: ArcadeStats;
  focus: FocusData;
}

export interface OSBackupResult {
  ok: boolean;
  message: string;
}

interface OSStoreValue {
  theme: ThemeId;
  ecoMode: boolean;
  uiSfxEnabled: boolean;
  active3DCore: Core3DId;
  backdrop3DEnabled: boolean;
  backdrop3DStatus: Backdrop3DStatus;
  isHoloLabOpen: boolean;
  shouldRender3DBackdrop: boolean;
  arcadeStats: ArcadeStats;
  focusData: FocusData;
  customWallpaper: string | null;
  pinnedDockIds: string[];
  windows: WindowState[];
  customApps: AppDefinition[];
  notes: NoteItem[];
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
  setUiSfxEnabled: (value: boolean) => void;
  toggleUiSfx: () => void;
  setActive3DCore: (core: Core3DId) => void;
  setBackdrop3DEnabled: (value: boolean) => void;
  toggleBackdrop3D: () => void;
  setBackdrop3DStatus: (status: Backdrop3DStatus) => void;
  recordArcadeRun: (score: number, maxCombo: number) => void;
  selectArcadeSkin: (skinId: ArcadeSkinId) => void;
  addFocusTodo: (text: string) => FocusTodoItem | null;
  toggleFocusTodo: (id: string) => void;
  deleteFocusTodo: (id: string) => void;
  clearCompletedFocusTodos: () => void;
  incrementFocusSessions: () => void;
  setCustomWallpaper: (dataUrl: string | null) => OSBackupResult;
  clearCustomWallpaper: () => void;
  toggleDockPin: (appId: string) => { ok: boolean; message?: string };
  resetPinnedDock: () => void;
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
  addCustomApp: (input: CustomWebAppInput) => { ok: boolean; message: string; app?: AppDefinition };
  removeCustomApp: (appId: string) => void;
  addNote: (title?: string, content?: string) => NoteItem;
  updateNote: (noteId: string, patch: { title?: string; content?: string }) => void;
  deleteNote: (noteId: string) => void;
  exportBackupJson: () => string;
  importBackupJson: (raw: string) => OSBackupResult;
  clearGuardrailNotice: () => void;
  getResolvedApp: (appId: string) => AppDefinition | undefined;
}

const OSStoreContext = createContext<OSStoreValue | null>(null);

const SEED_NOTES: NoteItem[] = [
  {
    id: 'note-welcome',
    title: 'ยินดีต้อนรับสู่ SxnOS',
    content:
      'จดไอเดีย ลิงก์ หรือรายการสิ่งที่ต้องทำไว้ที่นี่ได้เลย\nทุกข้อความจะถูกบันทึกอัตโนมัติในเครื่องของคุณ และสำรองข้อมูลเป็น JSON ได้ในหน้าตั้งค่า',
    updatedAt: Date.now(),
  },
];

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

export function clampWindowBounds(
  bounds: { x: number; y: number; width: number; height: number },
  viewport: ViewportState
): { x: number; y: number; width: number; height: number } {
  const minY = Math.max(WINDOW_MIN_Y_PX, getWindowMinY());
  const maxWidth = Math.max(MIN_WINDOW_WIDTH_PX, viewport.width - 24);
  const maxHeight = Math.max(
    MIN_WINDOW_HEIGHT_PX,
    viewport.height - minY - DOCK_CLEARANCE_PX
  );

  const width = Math.min(Math.max(bounds.width, MIN_WINDOW_WIDTH_PX), maxWidth);
  const height = Math.min(Math.max(bounds.height, MIN_WINDOW_HEIGHT_PX), maxHeight);

  const minX = 12;
  const maxX = Math.max(minX, viewport.width - width - 12);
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
  const minY = Math.max(WINDOW_MIN_Y_PX, getWindowMinY());
  const offset = (cascadeIndex % 5) * 24;
  const centeredX = Math.round((viewport.width - app.defaultSize.width) / 2) + offset - 20;
  const usableHeight = Math.max(MIN_WINDOW_HEIGHT_PX, viewport.height - minY - DOCK_CLEARANCE_PX);
  const centeredY =
    minY + Math.max(0, Math.round((usableHeight - app.defaultSize.height) / 2)) + offset - 12;

  const clamped = clampWindowBounds(
    {
      x: centeredX,
      y: Math.max(minY, centeredY),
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
  return windows.reduce((max, win) => Math.max(max, win.zIndex), 20) + 1;
}

function sanitizeCustomApp(candidate: unknown): AppDefinition | null {
  if (!candidate || typeof candidate !== 'object') return null;
  const raw = candidate as Partial<AppDefinition>;
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null;
  if (typeof raw.title !== 'string' || !raw.title.trim()) return null;
  if (typeof raw.url !== 'string' || !isSafeHttpUrl(raw.url)) return null;

  const category: AppCategory =
    raw.category === 'game' || raw.category === 'world' || raw.category === 'tool'
      ? raw.category
      : 'tool';
  const preset = getGradientPreset('aurora-cyan');

  return {
    id: raw.id.trim(),
    title: raw.title.trim().slice(0, 40),
    shortTitle: (raw.shortTitle || raw.title).trim().slice(0, 18),
    kind: 'iframe',
    category,
    iconName: raw.iconName ?? 'compass',
    accentGradient:
      typeof raw.accentGradient === 'string' && raw.accentGradient.includes('gradient')
        ? raw.accentGradient
        : preset.gradient,
    glowColor: typeof raw.glowColor === 'string' ? raw.glowColor : preset.glow,
    url: raw.url.trim(),
    defaultSize: { width: 780, height: 540 },
    pinnedToDock: false,
    isCustom: true,
    showInHub: true,
  };
}

function sanitizeNote(candidate: unknown): NoteItem | null {
  if (!candidate || typeof candidate !== 'object') return null;
  const raw = candidate as Partial<NoteItem>;
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null;
  return {
    id: raw.id.trim(),
    title: typeof raw.title === 'string' ? raw.title : 'โน้ตใหม่',
    content: typeof raw.content === 'string' ? raw.content : '',
    updatedAt:
      typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt)
        ? raw.updatedAt
        : Date.now(),
  };
}

function loadCustomApps(): AppDefinition[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.CUSTOM_APPS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => sanitizeCustomApp(item))
      .filter((item): item is AppDefinition => item !== null);
  } catch {
    return [];
  }
}

function loadNotes(): NoteItem[] {
  if (typeof window === 'undefined') return SEED_NOTES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.NOTES);
    if (!raw) return SEED_NOTES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return SEED_NOTES;
    const notes = parsed
      .map((item) => sanitizeNote(item))
      .filter((item): item is NoteItem => item !== null);
    return notes;
  } catch {
    return SEED_NOTES;
  }
}

function sanitizeWindow(
  candidate: unknown,
  viewport: ViewportState,
  customApps: readonly AppDefinition[]
): WindowState | null {
  if (!candidate || typeof candidate !== 'object') return null;
  const w = candidate as Partial<WindowState>;
  if (typeof w.appId !== 'string' || typeof w.windowId !== 'string') return null;
  if (!resolveAppById(w.appId, customApps)) return null;

  const clamped = clampWindowBounds(
    {
      x: typeof w.x === 'number' && Number.isFinite(w.x) ? w.x : 80,
      y: typeof w.y === 'number' && Number.isFinite(w.y) ? w.y : WINDOW_MIN_Y_PX + 12,
      width: typeof w.width === 'number' && Number.isFinite(w.width) ? w.width : 600,
      height: typeof w.height === 'number' && Number.isFinite(w.height) ? w.height : 440,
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
    zIndex: typeof w.zIndex === 'number' && Number.isFinite(w.zIndex) ? w.zIndex : 21,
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
  keepWindowId: string,
  customApps: readonly AppDefinition[]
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
    const app = resolveAppById(candidate.appId, customApps);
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

function sanitizeArcadeStats(candidate: unknown): ArcadeStats {
  if (!candidate || typeof candidate !== 'object') return DEFAULT_ARCADE_STATS;
  const raw = candidate as Partial<ArcadeStats>;
  const highScore =
    typeof raw.highScore === 'number' && Number.isFinite(raw.highScore) && raw.highScore >= 0
      ? Math.floor(raw.highScore)
      : 0;
  const bestCombo =
    typeof raw.bestCombo === 'number' && Number.isFinite(raw.bestCombo) && raw.bestCombo >= 0
      ? Math.floor(raw.bestCombo)
      : 0;
  const totalRuns =
    typeof raw.totalRuns === 'number' && Number.isFinite(raw.totalRuns) && raw.totalRuns >= 0
      ? Math.floor(raw.totalRuns)
      : 0;

  let selectedSkin: ArcadeSkinId = isValidArcadeSkinId(raw.selectedSkin)
    ? raw.selectedSkin
    : 'aurora-cyan';
  const skinDef = ARCADE_SKINS.find((s) => s.id === selectedSkin);
  if (!skinDef || highScore < skinDef.unlockScore) {
    selectedSkin = 'aurora-cyan';
  }

  return { highScore, bestCombo, totalRuns, selectedSkin };
}

function loadArcadeStats(): ArcadeStats {
  if (typeof window === 'undefined') return DEFAULT_ARCADE_STATS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.ARCADE);
    if (!raw) return DEFAULT_ARCADE_STATS;
    return sanitizeArcadeStats(JSON.parse(raw));
  } catch {
    return DEFAULT_ARCADE_STATS;
  }
}

function sanitizeFocusData(candidate: unknown): FocusData {
  if (!candidate || typeof candidate !== 'object') return DEFAULT_FOCUS_DATA;
  const raw = candidate as Partial<FocusData>;
  const completedSessions =
    typeof raw.completedSessions === 'number' &&
    Number.isFinite(raw.completedSessions) &&
    raw.completedSessions >= 0
      ? Math.floor(raw.completedSessions)
      : 0;
  const rawTodos = Array.isArray(raw.todos) ? raw.todos : [];
  const todos: FocusTodoItem[] = [];
  const seen = new Set<string>();
  for (const item of rawTodos) {
    if (!item || typeof item !== 'object') continue;
    const t = item as Partial<FocusTodoItem>;
    if (typeof t.id !== 'string' || !t.id.trim() || seen.has(t.id.trim())) continue;
    if (typeof t.text !== 'string' || !t.text.trim()) continue;
    seen.add(t.id.trim());
    todos.push({
      id: t.id.trim(),
      text: t.text.trim().slice(0, 200),
      done: Boolean(t.done),
      createdAt:
        typeof t.createdAt === 'number' && Number.isFinite(t.createdAt)
          ? t.createdAt
          : Date.now(),
    });
  }
  return { todos, completedSessions };
}

function loadFocusData(): FocusData {
  if (typeof window === 'undefined') return DEFAULT_FOCUS_DATA;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.FOCUS);
    if (!raw) return DEFAULT_FOCUS_DATA;
    return sanitizeFocusData(JSON.parse(raw));
  } catch {
    return DEFAULT_FOCUS_DATA;
  }
}

function loadCustomWallpaper(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.WALLPAPER);
    if (!raw) return null;
    if (!raw.startsWith('data:image/') || raw.length > WALLPAPER_MAX_BYTES) {
      return null;
    }
    return raw;
  } catch {
    return null;
  }
}

function sanitizePinnedDockIds(
  candidate: unknown,
  customApps: readonly AppDefinition[]
): string[] {
  if (!Array.isArray(candidate)) return [...DEFAULT_PINNED_DOCK_IDS];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const id of candidate) {
    if (typeof id !== 'string' || seen.has(id)) continue;
    if (resolveAppById(id, customApps)) {
      seen.add(id);
      result.push(id);
      if (result.length >= MAX_PINNED_DOCK_APPS) break;
    }
  }
  return result.length > 0 ? result : [...DEFAULT_PINNED_DOCK_IDS];
}

function loadInitialState(
  viewport: ViewportState,
  customApps: readonly AppDefinition[]
): PersistedOSState {
  // Boot cleanly into the Spatial Desktop Stage (zero auto-opened Welcome window)
  const fallback: PersistedOSState = {
    version: 3,
    theme: 'midnight-aurora',
    ecoMode: false,
    uiSfxEnabled: true,
    active3DCore: 'quantum',
    backdrop3DEnabled: true,
    pinnedDockIds: [...DEFAULT_PINNED_DOCK_IDS],
    windows: [],
    activeWindowId: null,
    activeIframeWindowId: null,
    hasVisited: true,
  };

  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.STATE);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<Omit<PersistedOSState, 'version'> & { version: number }>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const theme: ThemeId = isValidThemeId(parsed.theme) ? parsed.theme : 'midnight-aurora';
    const ecoMode = typeof parsed.ecoMode === 'boolean' ? parsed.ecoMode : false;
    const uiSfxEnabled = typeof parsed.uiSfxEnabled === 'boolean' ? parsed.uiSfxEnabled : true;
    const active3DCore: Core3DId = isValidCore3DId(parsed.active3DCore)
      ? parsed.active3DCore
      : 'quantum';
    const backdrop3DEnabled =
      typeof parsed.backdrop3DEnabled === 'boolean' ? parsed.backdrop3DEnabled : true;

    // Migrate old v1 persisted states cleanly so the old Welcome window doesn't reappear
    if (parsed.version !== 2 && parsed.version !== 3) {
      return {
        ...fallback,
        theme,
        ecoMode,
        uiSfxEnabled,
        active3DCore,
        backdrop3DEnabled,
      };
    }

    const pinnedDockIds =
      parsed.version === 3
        ? sanitizePinnedDockIds(parsed.pinnedDockIds, customApps)
        : [...DEFAULT_PINNED_DOCK_IDS];

    const rawWindows = Array.isArray(parsed.windows) ? parsed.windows : [];
    const seen = new Set<string>();
    const sanitizedWindows: WindowState[] = [];

    for (const item of rawWindows) {
      const win = sanitizeWindow(item, viewport, customApps);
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

    const capped = enforceWindowCap(sanitizedWindows, activeWindowId ?? '', customApps).windows;

    return {
      version: 3,
      theme,
      ecoMode,
      uiSfxEnabled,
      active3DCore,
      backdrop3DEnabled,
      pinnedDockIds,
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
  const [customApps, setCustomApps] = useState<AppDefinition[]>(() => loadCustomApps());
  const [notes, setNotes] = useState<NoteItem[]>(() => loadNotes());
  const [arcadeStats, setArcadeStats] = useState<ArcadeStats>(() => loadArcadeStats());
  const [focusData, setFocusData] = useState<FocusData>(() => loadFocusData());
  const [customWallpaper, setCustomWallpaperState] = useState<string | null>(() =>
    loadCustomWallpaper()
  );
  const [initialState] = useState<PersistedOSState>(() =>
    loadInitialState(getInitialViewport(), loadCustomApps())
  );

  const [theme, setThemeState] = useState<ThemeId>(initialState.theme);
  const [ecoMode, setEcoModeState] = useState<boolean>(initialState.ecoMode);
  const [uiSfxEnabled, setUiSfxEnabledState] = useState<boolean>(initialState.uiSfxEnabled);
  const [active3DCore, setActive3DCoreState] = useState<Core3DId>(initialState.active3DCore);
  const [backdrop3DEnabled, setBackdrop3DEnabledState] = useState<boolean>(
    initialState.backdrop3DEnabled
  );
  const [backdrop3DStatus, setBackdrop3DStatus] = useState<Backdrop3DStatus>(
    initialState.ecoMode ? 'paused-eco' : initialState.backdrop3DEnabled ? 'active' : 'paused-disabled'
  );
  const [pinnedDockIds, setPinnedDockIds] = useState<string[]>(initialState.pinnedDockIds);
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

  const getResolvedApp = useCallback(
    (appId: string) => resolveAppById(appId, customApps),
    [customApps]
  );

  const showGuardrailNotice = useCallback((message: string) => {
    setLastGuardrailNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setLastGuardrailNotice(null);
      noticeTimerRef.current = null;
    }, 3400);
  }, []);

  const clearGuardrailNotice = useCallback(() => {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
    setLastGuardrailNotice(null);
  }, []);

  // Sync theme and Eco Mode attributes on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.ecoMode = ecoMode ? 'true' : 'false';
  }, [theme, ecoMode]);

  // Sync UI SFX module flag
  useEffect(() => {
    setUiSfxModuleEnabled(uiSfxEnabled);
  }, [uiSfxEnabled]);

  // Persist OS state
  useEffect(() => {
    try {
      const payload: PersistedOSState = {
        version: 3,
        theme,
        ecoMode,
        uiSfxEnabled,
        active3DCore,
        backdrop3DEnabled,
        pinnedDockIds,
        windows,
        activeWindowId,
        activeIframeWindowId,
        hasVisited,
      };
      window.localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(payload));
    } catch {
      // Ignore quota / privacy mode storage errors
    }
  }, [
    theme,
    ecoMode,
    uiSfxEnabled,
    active3DCore,
    backdrop3DEnabled,
    pinnedDockIds,
    windows,
    activeWindowId,
    activeIframeWindowId,
    hasVisited,
  ]);

  // Persist arcade stats
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.ARCADE, JSON.stringify(arcadeStats));
    } catch {
      // Ignore storage errors
    }
  }, [arcadeStats]);

  // Persist focus Pomodoro & To-Do data
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.FOCUS, JSON.stringify(focusData));
    } catch {
      // Ignore storage errors
    }
  }, [focusData]);

  // Persist custom web apps
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.CUSTOM_APPS, JSON.stringify(customApps));
    } catch {
      // Ignore storage errors
    }
  }, [customApps]);

  // Persist notes
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes));
    } catch {
      // Ignore storage errors
    }
  }, [notes]);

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

  // Global pointer telemetry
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
    playToggle();
  }, []);

  const setEcoMode = useCallback((value: boolean) => {
    setEcoModeState(value);
    playToggle();
  }, []);

  const toggleEcoMode = useCallback(() => {
    setEcoModeState((prev) => !prev);
    playToggle();
  }, []);

  const setUiSfxEnabled = useCallback((value: boolean) => {
    setUiSfxModuleEnabled(value);
    setUiSfxEnabledState(value);
    if (value) {
      playToggle();
    }
  }, []);

  const toggleUiSfx = useCallback(() => {
    setUiSfxEnabledState((prev) => {
      const next = !prev;
      setUiSfxModuleEnabled(next);
      if (next) {
        playToggle();
      }
      return next;
    });
  }, []);

  const setActive3DCore = useCallback(
    (core: Core3DId) => {
      setActive3DCoreState(core);
      playToggle();
      showGuardrailNotice(`เปลี่ยนฉากหลัง 3 มิติเป็น ${CORES_3D[core].name} แล้ว`);
    },
    [showGuardrailNotice]
  );

  const setBackdrop3DEnabled = useCallback(
    (value: boolean) => {
      setBackdrop3DEnabledState(value);
      playToggle();
      showGuardrailNotice(
        value ? 'เปิดฉากหลัง 3 มิติแล้ว' : 'ปิดฉากหลัง 3 มิติแล้ว (ใช้พื้นหลังออโรร่า 2 มิติ)'
      );
    },
    [showGuardrailNotice]
  );

  const toggleBackdrop3D = useCallback(() => {
    setBackdrop3DEnabledState((prev) => {
      const next = !prev;
      playToggle();
      showGuardrailNotice(
        next ? 'เปิดฉากหลัง 3 มิติแล้ว' : 'ปิดฉากหลัง 3 มิติแล้ว (ใช้พื้นหลังออโรร่า 2 มิติ)'
      );
      return next;
    });
  }, [showGuardrailNotice]);

  const recordArcadeRun = useCallback((score: number, maxCombo: number) => {
    const safeScore = Number.isFinite(score) && score > 0 ? Math.floor(score) : 0;
    const safeCombo = Number.isFinite(maxCombo) && maxCombo > 0 ? Math.floor(maxCombo) : 0;
    setArcadeStats((prev) => ({
      ...prev,
      highScore: Math.max(prev.highScore, safeScore),
      bestCombo: Math.max(prev.bestCombo, safeCombo),
      totalRuns: prev.totalRuns + 1,
    }));
  }, []);

  const selectArcadeSkin = useCallback((skinId: ArcadeSkinId) => {
    setArcadeStats((prev) => {
      const skinDef = ARCADE_SKINS.find((s) => s.id === skinId);
      if (!skinDef || prev.highScore < skinDef.unlockScore) return prev;
      return { ...prev, selectedSkin: skinId };
    });
  }, []);

  const addFocusTodo = useCallback((text: string): FocusTodoItem | null => {
    const trimmed = text.trim().slice(0, 200);
    if (!trimmed) return null;
    const item: FocusTodoItem = {
      id: `todo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      text: trimmed,
      done: false,
      createdAt: Date.now(),
    };
    setFocusData((prev) => ({
      ...prev,
      todos: [item, ...prev.todos],
    }));
    playTap();
    return item;
  }, []);

  const toggleFocusTodo = useCallback((id: string) => {
    setFocusData((prev) => ({
      ...prev,
      todos: prev.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    }));
    playToggle();
  }, []);

  const deleteFocusTodo = useCallback((id: string) => {
    setFocusData((prev) => ({
      ...prev,
      todos: prev.todos.filter((t) => t.id !== id),
    }));
    playTap();
  }, []);

  const clearCompletedFocusTodos = useCallback(() => {
    setFocusData((prev) => ({
      ...prev,
      todos: prev.todos.filter((t) => !t.done),
    }));
    playTap();
  }, []);

  const incrementFocusSessions = useCallback(() => {
    setFocusData((prev) => ({
      ...prev,
      completedSessions: prev.completedSessions + 1,
    }));
  }, []);

  const setCustomWallpaper = useCallback(
    (dataUrl: string | null): OSBackupResult => {
      if (!dataUrl) {
        try {
          window.localStorage.removeItem(STORAGE_KEYS.WALLPAPER);
        } catch {
          // Ignore storage removal errors
        }
        setCustomWallpaperState(null);
        playToggle();
        showGuardrailNotice('กลับไปใช้พื้นหลังออโรร่าแล้ว');
        return { ok: true, message: 'กลับไปใช้พื้นหลังออโรร่าแล้ว' };
      }

      if (!dataUrl.startsWith('data:image/')) {
        return { ok: false, message: 'ไฟล์รูปภาพไม่ถูกต้อง' };
      }
      if (dataUrl.length > WALLPAPER_MAX_BYTES) {
        return { ok: false, message: 'ขนาดภาพเกิน 350 KB หลังบีบอัด กรุณาเลือกรูปอื่น' };
      }

      try {
        window.localStorage.setItem(STORAGE_KEYS.WALLPAPER, dataUrl);
      } catch {
        return { ok: false, message: 'พื้นที่จัดเก็บเต็ม ไม่สามารถบันทึกภาพพื้นหลังได้' };
      }
      setCustomWallpaperState(dataUrl);
      playToggle();
      showGuardrailNotice('อัปเดตภาพพื้นหลังเรียบร้อยแล้ว');
      return { ok: true, message: 'ตั้งค่าภาพพื้นหลังเรียบร้อยแล้ว' };
    },
    [showGuardrailNotice]
  );

  const clearCustomWallpaper = useCallback(() => {
    setCustomWallpaper(null);
  }, [setCustomWallpaper]);

  const toggleDockPin = useCallback(
    (appId: string): { ok: boolean; message?: string } => {
      const app = resolveAppById(appId, customApps);
      if (!app) {
        return { ok: false, message: 'ไม่พบแอปที่ระบุ' };
      }

      let outcome: { ok: boolean; message?: string } = { ok: true };
      setPinnedDockIds((prev) => {
        if (prev.includes(appId)) {
          if (prev.length <= 1) {
            outcome = { ok: false, message: 'ต้องมีแอปปักหมุดอย่างน้อย 1 รายการ' };
            return prev;
          }
          outcome = { ok: true, message: `ถอด ${app.shortTitle} ออกจาก Dock แล้ว` };
          return prev.filter((id) => id !== appId);
        }
        if (prev.length >= MAX_PINNED_DOCK_APPS) {
          outcome = {
            ok: false,
            message: `ปักหมุดบน Dock ได้สูงสุด ${MAX_PINNED_DOCK_APPS} แอป — ถอดแอปเดิมออกก่อน`,
          };
          return prev;
        }
        outcome = { ok: true, message: `ปักหมุด ${app.shortTitle} บน Dock แล้ว` };
        return [...prev, appId];
      });

      if (outcome.ok) {
        playToggle();
      }
      if (outcome.message) {
        showGuardrailNotice(outcome.message);
      }
      return outcome;
    },
    [customApps, showGuardrailNotice]
  );

  const resetPinnedDock = useCallback(() => {
    setPinnedDockIds([...DEFAULT_PINNED_DOCK_IDS]);
    playToggle();
    showGuardrailNotice('คืนค่า Dock เริ่มต้นเรียบร้อยแล้ว');
  }, [showGuardrailNotice]);

  const openApp = useCallback(
    (appId: string) => {
      const app = resolveAppById(appId, customApps);
      if (!app) return;

      if (app.kind === 'external' && app.url) {
        playWindowOpen();
        window.open(app.url, '_blank', 'noopener,noreferrer');
        return;
      }

      if (isMobile) {
        playWindowOpen();
        setActiveMobileAppId(app.id);
        if (app.kind === 'iframe') {
          setActiveIframeWindowId(`win-${app.id}`);
        }
        return;
      }

      const now = Date.now();
      const targetWindowId = `win-${app.id}`;
      playWindowOpen();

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

        const capped = enforceWindowCap(updated, targetWindowId, customApps);
        if (capped.evictedTitle) {
          showGuardrailNotice(
            `ย่อ ${capped.evictedTitle} อัตโนมัติเพื่อประหยัด RAM (สูงสุด ${MAX_CONCURRENT_WINDOWS} หน้าต่าง)`
          );
        }
        return capped.windows;
      });

      setActiveWindowId(targetWindowId);
      if (app.kind === 'iframe') {
        setActiveIframeWindowId(targetWindowId);
      }
    },
    [customApps, isMobile, viewport, showGuardrailNotice]
  );

  const focusWindow = useCallback(
    (windowId: string) => {
      const now = Date.now();
      if (activeWindowId !== windowId) {
        playTap();
      }
      setWindows((prev) => {
        const target = prev.find((w) => w.windowId === windowId);
        if (!target) return prev;
        const maxZ = prev.reduce((m, w) => Math.max(m, w.zIndex), 20);
        if (activeWindowId === windowId && !target.isMinimized && target.zIndex >= maxZ) {
          return prev;
        }
        const nextZ = maxZ + 1;
        return prev.map((w) =>
          w.windowId === windowId
            ? { ...w, isMinimized: false, zIndex: nextZ, lastFocusedAt: now }
            : w
        );
      });
      setActiveWindowId((cur) => (cur === windowId ? cur : windowId));
    },
    [activeWindowId]
  );

  const minimizeWindow = useCallback((windowId: string) => {
    playWindowClose();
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
      playTap();
      setWindows((prev) => {
        const nextZ = getNextZIndex(prev);
        return prev.map((w) => {
          if (w.windowId !== windowId) return w;
          if (w.isMaximized) {
            const restored = w.prevBounds
              ? clampWindowBounds(w.prevBounds, viewport)
              : clampWindowBounds(
                  { x: w.x, y: Math.max(WINDOW_MIN_Y_PX, w.y), width: 620, height: 460 },
                  viewport
                );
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
    playWindowClose();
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
      setWindows((prev) => {
        const target = prev.find((w) => w.windowId === windowId);
        if (!target) return prev;
        if (
          target.x === clamped.x &&
          target.y === clamped.y &&
          target.width === clamped.width &&
          target.height === clamped.height
        ) {
          return prev;
        }
        return prev.map((w) => (w.windowId === windowId ? { ...w, ...clamped } : w));
      });
    },
    [viewport]
  );

  const resumeIframeWindow = useCallback((windowId: string) => {
    playTap();
    setActiveIframeWindowId(windowId);
  }, []);

  const closeMobileAppSheet = useCallback(() => {
    playWindowClose();
    setActiveMobileAppId(null);
  }, []);

  const toggleSpotlight = useCallback(() => {
    playToggle();
    setSpotlightOpen((prev) => !prev);
  }, []);

  const resetLayout = useCallback(() => {
    playWindowClose();
    setWindows([]);
    setActiveWindowId(null);
    setActiveIframeWindowId(null);
    setActiveMobileAppId(null);
    setSpotlightOpen(false);
    showGuardrailNotice('รีเซ็ตหน้าต่างเรียบร้อยแล้ว');
  }, [showGuardrailNotice]);

  const addCustomApp = useCallback(
    (input: CustomWebAppInput) => {
      const title = input.title.trim();
      let url = input.url.trim();
      if (!title) {
        return { ok: false, message: 'กรุณากรอกชื่อเว็บแอป' };
      }
      if (url && !/^https?:\/\//i.test(url)) {
        url = `https://${url}`;
      }
      if (!isSafeHttpUrl(url)) {
        return { ok: false, message: 'กรุณากรอก URL ที่ขึ้นต้นด้วย https:// หรือ http://' };
      }

      const preset = getGradientPreset(input.gradientId);
      const id = `custom-${Date.now().toString(36)}`;
      const app: AppDefinition = {
        id,
        title: title.slice(0, 40),
        shortTitle: title.slice(0, 16),
        kind: 'iframe',
        category: input.category,
        iconName: input.category === 'game' ? 'gamepad' : input.category === 'world' ? 'globe' : 'compass',
        accentGradient: preset.gradient,
        glowColor: preset.glow,
        url,
        defaultSize: { width: 780, height: 540 },
        pinnedToDock: false,
        isCustom: true,
        showInHub: true,
      };

      setCustomApps((prev) => [...prev, app]);
      showGuardrailNotice(`เพิ่ม "${app.title}" แล้ว`);
      return { ok: true, message: `เพิ่ม "${app.title}" เรียบร้อยแล้ว`, app };
    },
    [showGuardrailNotice]
  );

  const removeCustomApp = useCallback(
    (appId: string) => {
      setCustomApps((prev) => prev.filter((a) => a.id !== appId));
      setPinnedDockIds((prev) => {
        const next = prev.filter((id) => id !== appId);
        return next.length > 0 ? next : [...DEFAULT_PINNED_DOCK_IDS];
      });
      const winId = `win-${appId}`;
      setWindows((prev) => prev.filter((w) => w.windowId !== winId));
      setActiveWindowId((cur) => (cur === winId ? null : cur));
      setActiveIframeWindowId((cur) => (cur === winId ? null : cur));
      setActiveMobileAppId((cur) => (cur === appId ? null : cur));
      showGuardrailNotice('ลบเว็บแอปเรียบร้อยแล้ว');
    },
    [showGuardrailNotice]
  );

  const addNote = useCallback((title = 'โน้ตใหม่', content = ''): NoteItem => {
    const item: NoteItem = {
      id: `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      content,
      updatedAt: Date.now(),
    };
    setNotes((prev) => [item, ...prev]);
    return item;
  }, []);

  const updateNote = useCallback((noteId: string, patch: { title?: string; content?: string }) => {
    setNotes((prev) =>
      prev.map((note) =>
        note.id === noteId
          ? {
              ...note,
              title: patch.title !== undefined ? patch.title : note.title,
              content: patch.content !== undefined ? patch.content : note.content,
              updatedAt: Date.now(),
            }
          : note
      )
    );
  }, []);

  const deleteNote = useCallback((noteId: string) => {
    setNotes((prev) => prev.filter((note) => note.id !== noteId));
  }, []);

  const exportBackupJson = useCallback(() => {
    const snapshot: OSBackupPayload = {
      version: 3,
      theme,
      ecoMode,
      uiSfxEnabled,
      active3DCore,
      backdrop3DEnabled,
      pinnedDockIds,
      windows,
      activeWindowId,
      activeIframeWindowId,
      hasVisited: true,
      customApps,
      notes,
      arcade: arcadeStats,
      focus: focusData,
    };
    return JSON.stringify(snapshot, null, 2);
  }, [
    theme,
    ecoMode,
    uiSfxEnabled,
    active3DCore,
    backdrop3DEnabled,
    pinnedDockIds,
    windows,
    activeWindowId,
    activeIframeWindowId,
    customApps,
    notes,
    arcadeStats,
    focusData,
  ]);

  const importBackupJson = useCallback(
    (raw: string): OSBackupResult => {
      try {
        const parsed = JSON.parse(raw) as Partial<OSBackupPayload>;
        if (!parsed || typeof parsed !== 'object') {
          return { ok: false, message: 'รูปแบบ JSON ไม่ถูกต้อง' };
        }
        if (parsed.theme !== undefined && !isValidThemeId(parsed.theme)) {
          return { ok: false, message: 'ไม่พบรหัสธีมที่ระบุในไฟล์สำรอง' };
        }
        if (parsed.ecoMode !== undefined && typeof parsed.ecoMode !== 'boolean') {
          return { ok: false, message: 'ค่า ecoMode ไม่ถูกต้อง' };
        }
        if (parsed.uiSfxEnabled !== undefined && typeof parsed.uiSfxEnabled !== 'boolean') {
          return { ok: false, message: 'ค่า uiSfxEnabled ไม่ถูกต้อง' };
        }
        if (parsed.active3DCore !== undefined && !isValidCore3DId(parsed.active3DCore)) {
          return { ok: false, message: 'ค่า active3DCore ไม่ถูกต้อง' };
        }
        if (
          parsed.backdrop3DEnabled !== undefined &&
          typeof parsed.backdrop3DEnabled !== 'boolean'
        ) {
          return { ok: false, message: 'ค่า backdrop3DEnabled ไม่ถูกต้อง' };
        }

        const nextTheme: ThemeId = parsed.theme ?? theme;
        const nextEco: boolean = parsed.ecoMode ?? ecoMode;
        const nextUiSfx: boolean = parsed.uiSfxEnabled ?? uiSfxEnabled;
        const nextActive3DCore: Core3DId = parsed.active3DCore ?? active3DCore;
        const nextBackdrop3DEnabled: boolean = parsed.backdrop3DEnabled ?? backdrop3DEnabled;
        const nextArcade: ArcadeStats =
          parsed.arcade !== undefined ? sanitizeArcadeStats(parsed.arcade) : arcadeStats;
        const nextFocus: FocusData =
          parsed.focus !== undefined ? sanitizeFocusData(parsed.focus) : focusData;
        const nextCustomApps = Array.isArray(parsed.customApps)
          ? parsed.customApps
              .map((item) => sanitizeCustomApp(item))
              .filter((item): item is AppDefinition => item !== null)
          : customApps;
        const nextNotes = Array.isArray(parsed.notes)
          ? parsed.notes
              .map((item) => sanitizeNote(item))
              .filter((item): item is NoteItem => item !== null)
          : notes;
        const nextPinnedDockIds = Array.isArray(parsed.pinnedDockIds)
          ? sanitizePinnedDockIds(parsed.pinnedDockIds, nextCustomApps)
          : pinnedDockIds;

        const rawWindows = Array.isArray(parsed.windows) ? parsed.windows : [];
        const seen = new Set<string>();
        const sanitized: WindowState[] = [];

        for (const item of rawWindows) {
          const win = sanitizeWindow(item, viewport, nextCustomApps);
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

        const capped = enforceWindowCap(sanitized, nextActive ?? '', nextCustomApps).windows;

        setThemeState(nextTheme);
        setEcoModeState(nextEco);
        setUiSfxModuleEnabled(nextUiSfx);
        setUiSfxEnabledState(nextUiSfx);
        setActive3DCoreState(nextActive3DCore);
        setBackdrop3DEnabledState(nextBackdrop3DEnabled);
        setArcadeStats(nextArcade);
        setFocusData(nextFocus);
        setCustomApps(nextCustomApps);
        setNotes(nextNotes);
        setPinnedDockIds(nextPinnedDockIds);
        setWindows(capped);
        setActiveWindowId(nextActive);
        setActiveIframeWindowId(
          typeof parsed.activeIframeWindowId === 'string' &&
            capped.some((w) => w.windowId === parsed.activeIframeWindowId)
            ? parsed.activeIframeWindowId
            : null
        );
        showGuardrailNotice('กู้คืนข้อมูล SxnOS เรียบร้อยแล้ว');
        return {
          ok: true,
          message: `กู้คืนสำเร็จ: เว็บแอป ${nextCustomApps.length} รายการ, โน้ต ${nextNotes.length} รายการ, งานโฟกัส ${nextFocus.todos.length} รายการ, Dock ${nextPinnedDockIds.length} แอป, สถิติอาร์เคด ${nextArcade.highScore}`,
        };
      } catch (err) {
        return {
          ok: false,
          message:
            err instanceof Error ? `อ่านไฟล์ไม่สำเร็จ: ${err.message}` : 'ข้อมูล JSON ไม่ถูกต้อง',
        };
      }
    },
    [
      theme,
      ecoMode,
      uiSfxEnabled,
      active3DCore,
      backdrop3DEnabled,
      arcadeStats,
      focusData,
      customApps,
      notes,
      pinnedDockIds,
      viewport,
      showGuardrailNotice,
    ]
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

  const isHoloLabOpen = useMemo(() => {
    if (isMobile) return activeMobileAppId === 'holo-earth';
    return windows.some((w) => w.appId === 'holo-earth' && !w.isMinimized);
  }, [isMobile, activeMobileAppId, windows]);

  const shouldRender3DBackdrop =
    backdrop3DEnabled && !ecoMode && !customWallpaper && !isHoloLabOpen;

  // Keep backdrop3DStatus accurate whenever ThreeSpatialBackdrop is unmounted by a guard
  useEffect(() => {
    if (isHoloLabOpen) {
      setBackdrop3DStatus('paused-holo-lab');
    } else if (ecoMode) {
      setBackdrop3DStatus('paused-eco');
    } else if (customWallpaper) {
      setBackdrop3DStatus('paused-wallpaper');
    } else if (!backdrop3DEnabled) {
      setBackdrop3DStatus('paused-disabled');
    }
  }, [isHoloLabOpen, ecoMode, customWallpaper, backdrop3DEnabled]);

  const value = useMemo<OSStoreValue>(
    () => ({
      theme,
      ecoMode,
      uiSfxEnabled,
      active3DCore,
      backdrop3DEnabled,
      backdrop3DStatus,
      isHoloLabOpen,
      shouldRender3DBackdrop,
      arcadeStats,
      focusData,
      customWallpaper,
      pinnedDockIds,
      windows,
      customApps,
      notes,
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
      setUiSfxEnabled,
      toggleUiSfx,
      setActive3DCore,
      setBackdrop3DEnabled,
      toggleBackdrop3D,
      setBackdrop3DStatus,
      recordArcadeRun,
      selectArcadeSkin,
      addFocusTodo,
      toggleFocusTodo,
      deleteFocusTodo,
      clearCompletedFocusTodos,
      incrementFocusSessions,
      setCustomWallpaper,
      clearCustomWallpaper,
      toggleDockPin,
      resetPinnedDock,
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
      addCustomApp,
      removeCustomApp,
      addNote,
      updateNote,
      deleteNote,
      exportBackupJson,
      importBackupJson,
      clearGuardrailNotice,
      getResolvedApp,
    }),
    [
      theme,
      ecoMode,
      uiSfxEnabled,
      active3DCore,
      backdrop3DEnabled,
      backdrop3DStatus,
      isHoloLabOpen,
      shouldRender3DBackdrop,
      arcadeStats,
      focusData,
      customWallpaper,
      pinnedDockIds,
      windows,
      customApps,
      notes,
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
      setUiSfxEnabled,
      toggleUiSfx,
      setActive3DCore,
      setBackdrop3DEnabled,
      toggleBackdrop3D,
      recordArcadeRun,
      selectArcadeSkin,
      addFocusTodo,
      toggleFocusTodo,
      deleteFocusTodo,
      clearCompletedFocusTodos,
      incrementFocusSessions,
      setCustomWallpaper,
      clearCustomWallpaper,
      toggleDockPin,
      resetPinnedDock,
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
      addCustomApp,
      removeCustomApp,
      addNote,
      updateNote,
      deleteNote,
      exportBackupJson,
      importBackupJson,
      clearGuardrailNotice,
      getResolvedApp,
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
