import {
  Activity,
  FolderKanban,
  Music2,
  SlidersHorizontal,
  Sparkles,
  Terminal,
} from 'lucide-react';
import type { AppIconName } from '../../registry/appsRegistry';

interface AppIconProps {
  name: AppIconName;
  className?: string;
}

export function AppIcon({ name, className = 'w-5 h-5' }: AppIconProps) {
  switch (name) {
    case 'sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'sliders':
      return <SlidersHorizontal className={className} aria-hidden="true" />;
    case 'activity':
      return <Activity className={className} aria-hidden="true" />;
    case 'folder-kanban':
      return <FolderKanban className={className} aria-hidden="true" />;
    case 'terminal':
      return <Terminal className={className} aria-hidden="true" />;
    case 'music':
      return <Music2 className={className} aria-hidden="true" />;
  }
}
