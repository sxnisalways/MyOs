import { IframeAppHost } from '../components/os/IframeAppHost';
import type { AppDefinition } from '../registry/appsRegistry';
import { ArcadeGameApp } from './ArcadeGameApp';
import { HoloEarthApp } from './HoloEarthApp';
import { MusicStudioApp } from './MusicStudioApp';
import { NotesApp } from './NotesApp';
import { ProjectHubApp } from './ProjectHubApp';
import { SettingsApp } from './SettingsApp';
import { SystemMonitorApp } from './SystemMonitorApp';
import { TerminalApp } from './TerminalApp';

interface AppContentRendererProps {
  app: AppDefinition;
  windowId: string;
}

export function AppContentRenderer({ app, windowId }: AppContentRendererProps) {
  if (app.kind === 'iframe') {
    return <IframeAppHost app={app} windowId={windowId} />;
  }

  switch (app.id) {
    case 'project-hub':
      return <ProjectHubApp />;
    case 'arcade':
      return <ArcadeGameApp />;
    case 'holo-earth':
      return <HoloEarthApp />;
    case 'music-studio':
      return <MusicStudioApp />;
    case 'notes':
      return <NotesApp />;
    case 'terminal':
      return <TerminalApp />;
    case 'settings':
      return <SettingsApp />;
    case 'system-monitor':
      return <SystemMonitorApp />;
    default:
      return (
        <div className="h-full w-full flex items-center justify-center p-6 text-sm text-slate-200">
          ไม่พบแอปพลิเคชัน: {app.title}
        </div>
      );
  }
}
