export const MOBILE_BREAKPOINT_PX = 768;
export const MAX_CONCURRENT_WINDOWS = 4;
export const MAX_LIVE_IFRAMES = 1;
export const MAX_BACKDROP_BLUR_PX = 12;
export const MIN_CONTROL_HIT_AREA_PX = 32;
export const TOP_BAR_HEIGHT_PX = 40;
export const DOCK_CLEARANCE_PX = 96;
export const MIN_WINDOW_WIDTH_PX = 320;
export const MIN_WINDOW_HEIGHT_PX = 220;
export const AURORA_CANVAS_MAX_WIDTH = 360;
export const AURORA_CANVAS_MAX_HEIGHT = 200;
export const AURORA_TARGET_FPS = 30;

export const STORAGE_KEYS = {
  STATE: 'sxnos.state.v1',
} as const;

export const THEME_IDS = ['midnight-aurora', 'cyber-neon', 'deep-ocean'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  tagline: string;
  swatch: string;
  baseColor: string;
  radialPrimary: string;
  radialSecondary: string;
  radialTertiary: string;
  ribbonColors: readonly [string, string, string];
  accentHex: string;
  accentSoft: string;
  borderGlow: string;
}

export const THEMES: Record<ThemeId, ThemeDefinition> = {
  'midnight-aurora': {
    id: 'midnight-aurora',
    name: 'Midnight Aurora',
    tagline: 'Sapphire sky, arctic cyan, and emerald northern drift',
    swatch: 'linear-gradient(135deg, #07122b 0%, #0ea5e9 52%, #2dd4bf 100%)',
    baseColor: '#050b18',
    radialPrimary: 'rgba(14, 165, 233, 0.28)',
    radialSecondary: 'rgba(45, 212, 191, 0.20)',
    radialTertiary: 'rgba(29, 78, 216, 0.24)',
    ribbonColors: [
      'rgba(56, 189, 248, 0.44)',
      'rgba(45, 212, 191, 0.36)',
      'rgba(37, 99, 235, 0.34)',
    ],
    accentHex: '#38bdf8',
    accentSoft: 'rgba(56, 189, 248, 0.16)',
    borderGlow: 'rgba(125, 211, 252, 0.30)',
  },
  'cyber-neon': {
    id: 'cyber-neon',
    name: 'Cyber Neon',
    tagline: 'Electric teal, signal cyan, and cool lime horizon',
    swatch: 'linear-gradient(135deg, #06131c 0%, #06b6d4 52%, #34d399 100%)',
    baseColor: '#040d14',
    radialPrimary: 'rgba(6, 182, 212, 0.30)',
    radialSecondary: 'rgba(52, 211, 153, 0.22)',
    radialTertiary: 'rgba(245, 158, 11, 0.12)',
    ribbonColors: [
      'rgba(34, 211, 238, 0.46)',
      'rgba(52, 211, 153, 0.38)',
      'rgba(16, 185, 129, 0.30)',
    ],
    accentHex: '#22d3ee',
    accentSoft: 'rgba(34, 211, 238, 0.16)',
    borderGlow: 'rgba(103, 232, 249, 0.32)',
  },
  'deep-ocean': {
    id: 'deep-ocean',
    name: 'Deep Ocean',
    tagline: 'Abyssal navy, marine azure, and bioluminescent mist',
    swatch: 'linear-gradient(135deg, #030a18 0%, #0284c7 52%, #14b8a6 100%)',
    baseColor: '#030814',
    radialPrimary: 'rgba(2, 132, 199, 0.32)',
    radialSecondary: 'rgba(20, 184, 166, 0.22)',
    radialTertiary: 'rgba(30, 64, 175, 0.28)',
    ribbonColors: [
      'rgba(14, 165, 233, 0.42)',
      'rgba(20, 184, 166, 0.32)',
      'rgba(3, 105, 161, 0.38)',
    ],
    accentHex: '#60a5fa',
    accentSoft: 'rgba(96, 165, 250, 0.16)',
    borderGlow: 'rgba(147, 197, 253, 0.28)',
  },
};

export function isValidThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (THEME_IDS as readonly string[]).includes(value);
}
