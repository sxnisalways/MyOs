import { MAX_PINNED_DOCK_APPS } from '../constants/osConstants';

export type AppKind = 'native' | 'iframe' | 'external';
export type AppCategory = 'game' | 'world' | 'tool';
export type AppFilterCategory = 'all' | AppCategory;

export type AppIconName =
  | 'folder-kanban'
  | 'globe'
  | 'music'
  | 'sticky-note'
  | 'terminal'
  | 'sliders'
  | 'activity'
  | 'headphones'
  | 'leaf'
  | 'compass'
  | 'gamepad'
  | 'rocket'
  | 'timer'
  | 'pen-tool'
  | 'sparkles';

export interface AppSize {
  width: number;
  height: number;
}

export interface AppDefinition {
  id: string;
  title: string;
  shortTitle: string;
  kind: AppKind;
  category: AppCategory;
  iconName: AppIconName;
  accentGradient: string;
  glowColor: string;
  url?: string;
  defaultSize: AppSize;
  pinnedToDock: boolean;
  isCustom?: boolean;
  showInHub?: boolean;
}

export interface CustomWebAppInput {
  title: string;
  url: string;
  category: AppCategory;
  gradientId: string;
}

export interface IconGradientPreset {
  id: string;
  label: string;
  gradient: string;
  glow: string;
}

export const ICON_GRADIENT_PRESETS: readonly IconGradientPreset[] = [
  {
    id: 'aurora-cyan',
    label: 'ฟ้าอโรรา',
    gradient: 'linear-gradient(145deg, #06b6d4 0%, #3b82f6 58%, #1d4ed8 100%)',
    glow: 'rgba(56, 189, 248, 0.45)',
  },
  {
    id: 'violet-magenta',
    label: 'ม่วงนีออน',
    gradient: 'linear-gradient(145deg, #a855f7 0%, #ec4899 58%, #be185d 100%)',
    glow: 'rgba(217, 70, 239, 0.45)',
  },
  {
    id: 'emerald-mint',
    label: 'เขียวมิ้นต์',
    gradient: 'linear-gradient(145deg, #10b981 0%, #06b6d4 60%, #047857 100%)',
    glow: 'rgba(52, 211, 153, 0.45)',
  },
  {
    id: 'sunset-amber',
    label: 'ส้มอำพัน',
    gradient: 'linear-gradient(145deg, #f59e0b 0%, #f97316 55%, #e11d48 100%)',
    glow: 'rgba(251, 146, 60, 0.45)',
  },
  {
    id: 'indigo-sky',
    label: 'ครามสเปเชียล',
    gradient: 'linear-gradient(145deg, #6366f1 0%, #8b5cf6 52%, #0ea5e9 100%)',
    glow: 'rgba(129, 140, 248, 0.45)',
  },
  {
    id: 'rose-pink',
    label: 'ชมพูคริสตัล',
    gradient: 'linear-gradient(145deg, #fb7185 0%, #ec4899 52%, #9333ea 100%)',
    glow: 'rgba(244, 114, 182, 0.45)',
  },
] as const;

export const CATEGORY_LABELS: Record<AppFilterCategory, string> = {
  all: 'ทั้งหมด',
  game: 'เกม',
  world: 'โลกจำลอง',
  tool: 'เครื่องมือ',
};

export const APPS_REGISTRY: readonly AppDefinition[] = [
  {
    id: 'project-hub',
    title: 'ศูนย์รวมโปรเจกต์',
    shortTitle: 'โปรเจกต์',
    kind: 'native',
    category: 'tool',
    iconName: 'folder-kanban',
    accentGradient: 'linear-gradient(145deg, #38bdf8 0%, #3b82f6 52%, #6366f1 100%)',
    glowColor: 'rgba(56, 189, 248, 0.45)',
    defaultSize: { width: 700, height: 500 },
    pinnedToDock: true,
    showInHub: false,
  },
  {
    id: 'arcade',
    title: 'นีออนอาร์เคด',
    shortTitle: 'นีออนอาร์เคด',
    kind: 'native',
    category: 'game',
    iconName: 'rocket',
    accentGradient: 'linear-gradient(145deg, #ec4899 0%, #a855f7 48%, #06b6d4 100%)',
    glowColor: 'rgba(236, 72, 153, 0.55)',
    defaultSize: { width: 640, height: 590 },
    pinnedToDock: true,
    showInHub: true,
  },
  {
    id: 'focus',
    title: 'โฟกัส',
    shortTitle: 'โฟกัส',
    kind: 'native',
    category: 'tool',
    iconName: 'timer',
    accentGradient: 'linear-gradient(145deg, #fbbf24 0%, #f97316 48%, #e11d48 100%)',
    glowColor: 'rgba(251, 146, 60, 0.52)',
    defaultSize: { width: 680, height: 500 },
    pinnedToDock: true,
    showInHub: true,
  },
  {
    id: 'sketch',
    title: 'ไวท์บอร์ด',
    shortTitle: 'ไวท์บอร์ด',
    kind: 'native',
    category: 'tool',
    iconName: 'pen-tool',
    accentGradient: 'linear-gradient(145deg, #8b5cf6 0%, #6366f1 52%, #a855f7 100%)',
    glowColor: 'rgba(139, 92, 246, 0.52)',
    defaultSize: { width: 700, height: 510 },
    pinnedToDock: true,
    showInHub: true,
  },
  {
    id: 'holo-earth',
    title: 'ห้องแล็บ 3 มิติ',
    shortTitle: 'แล็บ 3 มิติ',
    kind: 'native',
    category: 'world',
    iconName: 'globe',
    accentGradient: 'linear-gradient(145deg, #0ea5e9 0%, #06b6d4 48%, #10b981 100%)',
    glowColor: 'rgba(34, 211, 238, 0.5)',
    defaultSize: { width: 720, height: 540 },
    pinnedToDock: true,
    showInHub: true,
  },
  {
    id: 'music-studio',
    title: 'เพลงสเปเชียล',
    shortTitle: 'เพลง',
    kind: 'native',
    category: 'tool',
    iconName: 'music',
    accentGradient: 'linear-gradient(145deg, #f472b6 0%, #a855f7 52%, #6366f1 100%)',
    glowColor: 'rgba(192, 132, 252, 0.5)',
    defaultSize: { width: 580, height: 470 },
    pinnedToDock: true,
    showInHub: true,
  },
  {
    id: 'notes',
    title: 'สมุดโน้ต',
    shortTitle: 'โน้ต',
    kind: 'native',
    category: 'tool',
    iconName: 'sticky-note',
    accentGradient: 'linear-gradient(145deg, #fbbf24 0%, #f59e0b 54%, #ea580c 100%)',
    glowColor: 'rgba(251, 191, 36, 0.45)',
    defaultSize: { width: 640, height: 460 },
    pinnedToDock: true,
    showInHub: true,
  },
  {
    id: 'terminal',
    title: 'เทอร์มินัล',
    shortTitle: 'เทอร์มินัล',
    kind: 'native',
    category: 'tool',
    iconName: 'terminal',
    accentGradient: 'linear-gradient(145deg, #1e293b 0%, #0f172a 55%, #0d9488 100%)',
    glowColor: 'rgba(45, 212, 191, 0.42)',
    defaultSize: { width: 600, height: 400 },
    pinnedToDock: false,
    showInHub: true,
  },
  {
    id: 'settings',
    title: 'ตั้งค่า',
    shortTitle: 'ตั้งค่า',
    kind: 'native',
    category: 'tool',
    iconName: 'sliders',
    accentGradient: 'linear-gradient(145deg, #64748b 0%, #334155 56%, #0284c7 100%)',
    glowColor: 'rgba(148, 163, 184, 0.42)',
    defaultSize: { width: 620, height: 520 },
    pinnedToDock: true,
    showInHub: true,
  },
  {
    id: 'system-monitor',
    title: 'ข้อมูลระบบ',
    shortTitle: 'ระบบ',
    kind: 'native',
    category: 'tool',
    iconName: 'activity',
    accentGradient: 'linear-gradient(145deg, #10b981 0%, #0d9488 58%, #0284c7 100%)',
    glowColor: 'rgba(16, 185, 129, 0.42)',
    defaultSize: { width: 580, height: 460 },
    pinnedToDock: false,
    showInHub: false,
  },
] as const;

export const DEFAULT_WEB_APPS: readonly AppDefinition[] = [
  {
    id: 'guesssong',
    title: 'GuessSong 0.5s',
    shortTitle: 'GuessSong',
    kind: 'iframe',
    category: 'game',
    iconName: 'headphones',
    accentGradient: 'linear-gradient(145deg, #ec4899 0%, #a855f7 52%, #4f46e5 100%)',
    glowColor: 'rgba(236, 72, 153, 0.5)',
    url: 'https://guessong05s.vercel.app',
    defaultSize: { width: 780, height: 560 },
    pinnedToDock: false,
    showInHub: true,
  },
  {
    id: 'biomind',
    title: 'BioMind Terrarium',
    shortTitle: 'BioMind',
    kind: 'iframe',
    category: 'world',
    iconName: 'leaf',
    accentGradient: 'linear-gradient(145deg, #34d399 0%, #10b981 48%, #06b6d4 100%)',
    glowColor: 'rgba(52, 211, 153, 0.5)',
    url: 'https://biomindterrarium.vercel.app',
    defaultSize: { width: 800, height: 560 },
    pinnedToDock: false,
    showInHub: true,
  },
] as const;

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getGradientPreset(gradientId: string): IconGradientPreset {
  return ICON_GRADIENT_PRESETS.find((p) => p.id === gradientId) ?? ICON_GRADIENT_PRESETS[0];
}

export function getAppById(id: string): AppDefinition | undefined {
  return (
    APPS_REGISTRY.find((app) => app.id === id) ??
    DEFAULT_WEB_APPS.find((app) => app.id === id)
  );
}

export function resolveAppById(
  id: string,
  customApps: readonly AppDefinition[] = []
): AppDefinition | undefined {
  return getAppById(id) ?? customApps.find((app) => app.id === id);
}

export const DEFAULT_PINNED_DOCK_IDS: readonly string[] = [
  'project-hub',
  'arcade',
  'focus',
  'sketch',
  'holo-earth',
  'music-studio',
  'notes',
  'settings',
];

export function getPinnedDockApps(
  pinnedIds?: readonly string[],
  customApps: readonly AppDefinition[] = []
): AppDefinition[] {
  const source = pinnedIds ?? DEFAULT_PINNED_DOCK_IDS;
  const seen = new Set<string>();
  const resolved: AppDefinition[] = [];
  for (const id of source) {
    if (seen.has(id)) continue;
    const app = resolveAppById(id, customApps);
    if (app) {
      seen.add(id);
      resolved.push(app);
      if (resolved.length >= MAX_PINNED_DOCK_APPS) break;
    }
  }
  return resolved;
}

export function getHubApps(customApps: readonly AppDefinition[] = []): AppDefinition[] {
  const builtIns = APPS_REGISTRY.filter((app) => app.showInHub !== false);
  return [...DEFAULT_WEB_APPS, ...customApps, ...builtIns];
}
