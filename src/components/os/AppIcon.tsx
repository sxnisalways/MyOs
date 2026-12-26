import {
  Activity,
  Compass,
  FolderKanban,
  Gamepad2,
  Globe2,
  Headphones,
  Leaf,
  Music2,
  PenTool,
  Rocket,
  SlidersHorizontal,
  Sparkles,
  StickyNote,
  Terminal,
  Timer,
} from 'lucide-react';
import type { AppIconName } from '../../registry/appsRegistry';

interface AppIconProps {
  name: AppIconName;
  className?: string;
}

export function AppIcon({ name, className = 'w-5 h-5' }: AppIconProps) {
  switch (name) {
    case 'folder-kanban':
      return <FolderKanban className={className} aria-hidden="true" />;
    case 'globe':
      return <Globe2 className={className} aria-hidden="true" />;
    case 'music':
      return <Music2 className={className} aria-hidden="true" />;
    case 'sticky-note':
      return <StickyNote className={className} aria-hidden="true" />;
    case 'terminal':
      return <Terminal className={className} aria-hidden="true" />;
    case 'sliders':
      return <SlidersHorizontal className={className} aria-hidden="true" />;
    case 'activity':
      return <Activity className={className} aria-hidden="true" />;
    case 'headphones':
      return <Headphones className={className} aria-hidden="true" />;
    case 'leaf':
      return <Leaf className={className} aria-hidden="true" />;
    case 'compass':
      return <Compass className={className} aria-hidden="true" />;
    case 'gamepad':
      return <Gamepad2 className={className} aria-hidden="true" />;
    case 'rocket':
      return <Rocket className={className} aria-hidden="true" />;
    case 'timer':
      return <Timer className={className} aria-hidden="true" />;
    case 'pen-tool':
      return <PenTool className={className} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
  }
}

interface SquircleIconProps {
  name: AppIconName;
  gradient: string;
  glowColor?: string;
  sizeClass?: string;
  iconClass?: string;
  className?: string;
}

export function SquircleIcon({
  name,
  gradient,
  glowColor = 'rgba(56, 189, 248, 0.42)',
  sizeClass = 'w-12 h-12 rounded-[15px]',
  iconClass = 'w-6 h-6',
  className = '',
}: SquircleIconProps) {
  return (
    <span
      className={`sxn-squircle inline-flex items-center justify-center text-white shrink-0 ${sizeClass} ${className}`}
      style={{
        background: gradient,
        boxShadow: `inset 0 1.5px 1px rgba(255,255,255,0.45), inset 0 -2px 4px rgba(2,6,23,0.28), 0 10px 22px -6px ${glowColor}`,
      }}
    >
      <AppIcon name={name} className={`${iconClass} relative z-10 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]`} />
    </span>
  );
}
