export const MOBILE_BREAKPOINT_PX = 768;
export const MAX_CONCURRENT_WINDOWS = 4;
export const MAX_LIVE_IFRAMES = 1;
export const MAX_BACKDROP_BLUR_PX = 12;
export const MIN_CONTROL_HIT_AREA_PX = 32;
export const TOP_BAR_HEIGHT_PX = 40;
export const TOP_BAR_GAP_PX = 12;
export const WINDOW_MIN_Y_PX = TOP_BAR_HEIGHT_PX + TOP_BAR_GAP_PX; // 52px strict top clearance
export const DOCK_CLEARANCE_PX = 96;
export const MIN_WINDOW_WIDTH_PX = 320;
export const MIN_WINDOW_HEIGHT_PX = 220;
export const AURORA_CANVAS_MAX_WIDTH = 360;
export const AURORA_CANVAS_MAX_HEIGHT = 200;
export const AURORA_TARGET_FPS = 30;
export const MAX_PINNED_DOCK_APPS = 8;
export const MOBILE_MAX_DOCK_APPS = 4;
export const SKETCH_CANVAS_DPR_CAP = 1.5;
export const SKETCH_MAX_BYTES = 350 * 1024;
export const WALLPAPER_MAX_BYTES = 350 * 1024;
export const WALLPAPER_MAX_WIDTH = 1280;
export const THREE_DPR_CAP = 1.5;
export const THREE_TOUCH_FPS_CAP = 40;
export const THREE_DESKTOP_FPS_CAP = 60;
export const BOOT_SPLASH_SESSION_KEY = 'sxnos.bootSplash.v3';

export const CORE_3D_IDS = ['quantum', 'neural-globe', 'tesseract'] as const;
export type Core3DId = (typeof CORE_3D_IDS)[number];

export interface Core3DDefinition {
  id: Core3DId;
  name: string;
  shortName: string;
  code: string;
  tagline: string;
  primaryHex: string;
  secondaryHex: string;
}

export const CORES_3D: Record<Core3DId, Core3DDefinition> = {
  quantum: {
    id: 'quantum',
    name: 'แกนควอนตัม',
    shortName: 'แกนควอนตัม',
    code: 'QTM-01',
    tagline: 'วงแหวนไจโรสโคป + แกนพลาสม่าเฟรสเนล + พื้นกริดหกเหลี่ยม',
    primaryHex: '#22d3ee',
    secondaryHex: '#a855f7',
  },
  'neural-globe': {
    id: 'neural-globe',
    name: 'โครงข่ายประสาท 3 มิติ',
    shortName: 'โครงข่าย',
    code: 'NRL-02',
    tagline: 'ลูกโลกไซเบอร์ + โหนดข้อมูลเรืองแสง + ดาวเทียมวงโคจร 3 ดวง',
    primaryHex: '#38bdf8',
    secondaryHex: '#34d399',
  },
  tesseract: {
    id: 'tesseract',
    name: 'คริสตัลมิติ',
    shortName: 'คริสตัล',
    code: 'TSR-03',
    tagline: 'ปริซึมไฮเปอร์เทสเซอร์แร็กต์ซ้อนกัน + วงแหวนพลาสม่า + เศษข้อมูล',
    primaryHex: '#c084fc',
    secondaryHex: '#22d3ee',
  },
};

export function isValidCore3DId(value: unknown): value is Core3DId {
  return typeof value === 'string' && (CORE_3D_IDS as readonly string[]).includes(value);
}

export const HOLO_LAB_MODEL_IDS = [
  'quantum',
  'neural-globe',
  'recon-drone',
  'tesseract',
] as const;
export type HoloLabModelId = (typeof HOLO_LAB_MODEL_IDS)[number];

export const HOLO_LAB_SHADER_MODES = ['hologram', 'wireframe', 'plasma'] as const;
export type HoloLabShaderMode = (typeof HOLO_LAB_SHADER_MODES)[number];

export const STORAGE_KEYS = {
  STATE: 'sxnos.state.v1',
  CUSTOM_APPS: 'sxnos.customApps.v1',
  NOTES: 'sxnos.notes.v1',
  ARCADE: 'sxnos.arcade.v1',
  FOCUS: 'sxnos.focus.v1',
  SKETCH: 'sxnos.sketch.v1',
  WALLPAPER: 'sxnos.wallpaper.v1',
} as const;

export interface FocusTodoItem {
  id: string;
  text: string;
  done: boolean;
  createdAt: number;
}

export interface FocusData {
  todos: FocusTodoItem[];
  completedSessions: number;
}

export const DEFAULT_FOCUS_DATA: FocusData = {
  todos: [],
  completedSessions: 0,
};

export const ARCADE_SKIN_IDS = [
  'aurora-cyan',
  'neon-violet',
  'solar-gold',
  'cosmic-emerald',
] as const;
export type ArcadeSkinId = (typeof ARCADE_SKIN_IDS)[number];

export interface ArcadeSkinDefinition {
  id: ArcadeSkinId;
  name: string;
  unlockScore: number;
  primary: string;
  secondary: string;
  glow: string;
  trail: string;
  swatch: string;
}

export const ARCADE_SKINS: readonly ArcadeSkinDefinition[] = [
  {
    id: 'aurora-cyan',
    name: 'ออร่าไซแอน',
    unlockScore: 0,
    primary: '#22d3ee',
    secondary: '#e0f2fe',
    glow: 'rgba(34, 211, 238, 0.55)',
    trail: '#38bdf8',
    swatch: 'linear-gradient(135deg, #22d3ee 0%, #3b82f6 100%)',
  },
  {
    id: 'neon-violet',
    name: 'นีออนม่วง',
    unlockScore: 500,
    primary: '#d946ef',
    secondary: '#fae8ff',
    glow: 'rgba(217, 70, 239, 0.55)',
    trail: '#a855f7',
    swatch: 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
  },
  {
    id: 'solar-gold',
    name: 'สุริยะทอง',
    unlockScore: 1500,
    primary: '#fbbf24',
    secondary: '#fef3c7',
    glow: 'rgba(251, 191, 36, 0.58)',
    trail: '#f97316',
    swatch: 'linear-gradient(135deg, #fde047 0%, #f97316 100%)',
  },
  {
    id: 'cosmic-emerald',
    name: 'มรกตอวกาศ',
    unlockScore: 3000,
    primary: '#34d399',
    secondary: '#d1fae5',
    glow: 'rgba(52, 211, 153, 0.55)',
    trail: '#06b6d4',
    swatch: 'linear-gradient(135deg, #34d399 0%, #06b6d4 100%)',
  },
] as const;

export interface ArcadeStats {
  highScore: number;
  bestCombo: number;
  totalRuns: number;
  selectedSkin: ArcadeSkinId;
}

export const DEFAULT_ARCADE_STATS: ArcadeStats = {
  highScore: 0,
  bestCombo: 0,
  totalRuns: 0,
  selectedSkin: 'aurora-cyan',
};

export function isValidArcadeSkinId(value: unknown): value is ArcadeSkinId {
  return (
    typeof value === 'string' &&
    (ARCADE_SKIN_IDS as readonly string[]).includes(value)
  );
}

export const THEME_IDS = ['midnight-aurora', 'cyber-neon', 'deep-ocean'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  tagline: string;
  swatch: string;
  baseColor: string;
  baseMidColor: string;
  radialPrimary: string;
  radialSecondary: string;
  radialTertiary: string;
  radialQuaternary: string;
  ribbonColors: readonly [string, string, string, string];
  accentHex: string;
  accentSoft: string;
  borderGlow: string;
}

export const THEMES: Record<ThemeId, ThemeDefinition> = {
  'midnight-aurora': {
    id: 'midnight-aurora',
    name: 'แสงเหนือยามค่ำคืน',
    tagline: 'ฟ้าคราม ม่วงอโรรา เขียวมิ้นต์ และประกายมาเจนต้า',
    swatch:
      'linear-gradient(135deg, #070d24 0%, #22d3ee 36%, #a855f7 70%, #ec4899 100%)',
    baseColor: '#070d24',
    baseMidColor: '#0c1638',
    radialPrimary: 'rgba(34, 211, 238, 0.38)',
    radialSecondary: 'rgba(168, 85, 247, 0.34)',
    radialTertiary: 'rgba(52, 211, 153, 0.28)',
    radialQuaternary: 'rgba(236, 72, 153, 0.24)',
    ribbonColors: [
      'rgba(34, 211, 238, 0.56)',
      'rgba(52, 211, 153, 0.46)',
      'rgba(168, 85, 247, 0.48)',
      'rgba(236, 72, 153, 0.38)',
    ],
    accentHex: '#22d3ee',
    accentSoft: 'rgba(34, 211, 238, 0.20)',
    borderGlow: 'rgba(165, 243, 252, 0.38)',
  },
  'cyber-neon': {
    id: 'cyber-neon',
    name: 'ไซเบอร์นีออน',
    tagline: 'ไซยานไฟฟ้า เขียวมิ้นต์สว่าง และขอบฟ้าชมพูนีออน',
    swatch:
      'linear-gradient(135deg, #040e1a 0%, #06b6d4 40%, #34d399 74%, #f472b6 100%)',
    baseColor: '#040e1a',
    baseMidColor: '#081b2c',
    radialPrimary: 'rgba(6, 182, 212, 0.40)',
    radialSecondary: 'rgba(52, 211, 153, 0.32)',
    radialTertiary: 'rgba(244, 114, 182, 0.24)',
    radialQuaternary: 'rgba(14, 165, 233, 0.26)',
    ribbonColors: [
      'rgba(34, 211, 238, 0.58)',
      'rgba(52, 211, 153, 0.50)',
      'rgba(244, 114, 182, 0.38)',
      'rgba(16, 185, 129, 0.40)',
    ],
    accentHex: '#2dd4bf',
    accentSoft: 'rgba(45, 212, 191, 0.20)',
    borderGlow: 'rgba(153, 246, 228, 0.38)',
  },
  'deep-ocean': {
    id: 'deep-ocean',
    name: 'มหาสมุทรเรืองแสง',
    tagline: 'น้ำเงินทะเลลึก อควาเรืองแสง และครามอินดิโก',
    swatch:
      'linear-gradient(135deg, #04091d 0%, #0284c7 42%, #2dd4bf 74%, #6366f1 100%)',
    baseColor: '#04091d',
    baseMidColor: '#081736',
    radialPrimary: 'rgba(56, 189, 248, 0.38)',
    radialSecondary: 'rgba(45, 212, 191, 0.30)',
    radialTertiary: 'rgba(99, 102, 241, 0.32)',
    radialQuaternary: 'rgba(14, 165, 233, 0.24)',
    ribbonColors: [
      'rgba(56, 189, 248, 0.54)',
      'rgba(45, 212, 191, 0.44)',
      'rgba(99, 102, 241, 0.44)',
      'rgba(14, 165, 233, 0.42)',
    ],
    accentHex: '#38bdf8',
    accentSoft: 'rgba(56, 189, 248, 0.20)',
    borderGlow: 'rgba(147, 197, 253, 0.36)',
  },
};

export function isValidThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (THEME_IDS as readonly string[]).includes(value);
}

export function getSafeAreaInsetTop(): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 0;
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--sxn-safe-top');
  const parsed = parseFloat(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function getWindowMinY(): number {
  return WINDOW_MIN_Y_PX + Math.round(getSafeAreaInsetTop());
}
