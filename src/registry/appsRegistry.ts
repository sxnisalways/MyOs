export type AppKind = 'native' | 'iframe' | 'external';
export type AppCategory = 'system' | 'workspace' | 'utilities' | 'media';
export type AppIconName =
  | 'sparkles'
  | 'sliders'
  | 'activity'
  | 'folder-kanban'
  | 'terminal'
  | 'music';

export interface AppSize {
  width: number;
  height: number;
}

export interface AppDefinition {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  kind: AppKind;
  category: AppCategory;
  iconName: AppIconName;
  accentGradient: string;
  url?: string;
  defaultSize: AppSize;
  pinnedToDock: boolean;
}

export const APPS_REGISTRY: readonly AppDefinition[] = [
  {
    id: 'welcome',
    title: 'About SxnOS',
    shortTitle: 'SxnOS',
    description: 'Overview of your RAM-safe Personal Spatial OS shell and quick launchers.',
    kind: 'native',
    category: 'system',
    iconName: 'sparkles',
    accentGradient: 'linear-gradient(145deg, #0ea5e9 0%, #2dd4bf 100%)',
    defaultSize: { width: 640, height: 460 },
    pinnedToDock: true,
  },
  {
    id: 'settings',
    title: 'Settings',
    shortTitle: 'Settings',
    description: 'Switch aurora themes, toggle Eco Mode, reset layout, and manage JSON backups.',
    kind: 'native',
    category: 'system',
    iconName: 'sliders',
    accentGradient: 'linear-gradient(145deg, #475569 0%, #0284c7 100%)',
    defaultSize: { width: 600, height: 500 },
    pinnedToDock: true,
  },
  {
    id: 'system-monitor',
    title: 'System Monitor',
    shortTitle: 'Monitor',
    description: 'Live viewport mode, window guardrails, touch telemetry, and crash-isolation check.',
    kind: 'native',
    category: 'utilities',
    iconName: 'activity',
    accentGradient: 'linear-gradient(145deg, #0d9488 0%, #10b981 100%)',
    defaultSize: { width: 580, height: 470 },
    pinnedToDock: true,
  },
  {
    id: 'project-hub',
    title: 'Project Hub',
    shortTitle: 'Projects',
    description: 'Spatial project directory and quick workspace launcher slot (TASK-002 ready).',
    kind: 'native',
    category: 'workspace',
    iconName: 'folder-kanban',
    accentGradient: 'linear-gradient(145deg, #0284c7 0%, #2563eb 100%)',
    defaultSize: { width: 620, height: 440 },
    pinnedToDock: true,
  },
  {
    id: 'terminal',
    title: 'Terminal',
    shortTitle: 'Terminal',
    description: 'Lightweight spatial command shell with live SxnOS inspection commands.',
    kind: 'native',
    category: 'utilities',
    iconName: 'terminal',
    accentGradient: 'linear-gradient(145deg, #0f172a 0%, #0891b2 100%)',
    defaultSize: { width: 580, height: 380 },
    pinnedToDock: true,
  },
  {
    id: 'music-studio',
    title: 'Music Studio',
    shortTitle: 'Music',
    description: 'Spatial audio pad deck placeholder ready for TASK-002 Web Audio synthesizer.',
    kind: 'native',
    category: 'media',
    iconName: 'music',
    accentGradient: 'linear-gradient(145deg, #0891b2 0%, #34d399 100%)',
    defaultSize: { width: 580, height: 420 },
    pinnedToDock: true,
  },
] as const;

export function getAppById(id: string): AppDefinition | undefined {
  return APPS_REGISTRY.find((app) => app.id === id);
}

export function getPinnedDockApps(): AppDefinition[] {
  return APPS_REGISTRY.filter((app) => app.pinnedToDock);
}
