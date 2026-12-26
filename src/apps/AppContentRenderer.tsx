import { IframeAppHost } from '../components/os/IframeAppHost';
import type { AppDefinition } from '../registry/appsRegistry';
import { MusicStudioApp } from './MusicStudioApp';
import { ProjectHubApp } from './ProjectHubApp';
import { SettingsApp } from './SettingsApp';
import { SystemMonitorApp } from './SystemMonitorApp';
import { TerminalApp } from './TerminalApp';
import { WelcomeApp } from './WelcomeApp';

interface AppContentRendererProps {
  app: AppDefinition;
  windowId: string;
}

export function AppContentRenderer({ app, windowId }: AppContentRendererProps) {
  if (app.kind === 'iframe') {
    return <IframeAppHost app={app} windowId={windowId} />;
  }

  switch (app.id) {
    case 'welcome':
      return <WelcomeApp />;
    case 'settings':
      return <SettingsApp />;
    case 'system-monitor':
      return <SystemMonitorApp />;
    case 'project-hub':
      return <ProjectHubApp />;
    case 'terminal':
      return <TerminalApp />;
    case 'music-studio':
      return <MusicStudioApp />;
    default:
      return (
        <div className="h-full w-full flex items-center justify-center p-6 text-sm text-slate-300">
          Unknown application: {app.title}
        </div>
      );
  }
}
