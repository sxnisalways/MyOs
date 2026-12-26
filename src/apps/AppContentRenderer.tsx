import { Suspense, lazy } from 'react';
import type { AppDefinition } from '../registry/appsRegistry';

const IframeAppHost = lazy(() =>
  import('../components/os/IframeAppHost').then((m) => ({ default: m.IframeAppHost }))
);
const ArcadeGameApp = lazy(() =>
  import('./ArcadeGameApp').then((m) => ({ default: m.ArcadeGameApp }))
);
const FocusApp = lazy(() =>
  import('./FocusApp').then((m) => ({ default: m.FocusApp }))
);
const SketchApp = lazy(() =>
  import('./SketchApp').then((m) => ({ default: m.SketchApp }))
);
const HoloEarthApp = lazy(() =>
  import('./HoloEarthApp').then((m) => ({ default: m.HoloEarthApp }))
);
const MusicStudioApp = lazy(() =>
  import('./MusicStudioApp').then((m) => ({ default: m.MusicStudioApp }))
);
const NotesApp = lazy(() =>
  import('./NotesApp').then((m) => ({ default: m.NotesApp }))
);
const ProjectHubApp = lazy(() =>
  import('./ProjectHubApp').then((m) => ({ default: m.ProjectHubApp }))
);
const SettingsApp = lazy(() =>
  import('./SettingsApp').then((m) => ({ default: m.SettingsApp }))
);
const SystemMonitorApp = lazy(() =>
  import('./SystemMonitorApp').then((m) => ({ default: m.SystemMonitorApp }))
);
const TerminalApp = lazy(() =>
  import('./TerminalApp').then((m) => ({ default: m.TerminalApp }))
);

function AppLoadingSpinner() {
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="app-lazy-fallback"
      className="h-full w-full flex flex-col items-center justify-center gap-3 p-6 text-slate-100"
    >
      <div className="sxn-glass-card w-12 h-12 rounded-2xl flex items-center justify-center border border-white/25">
        <span
          className="w-6 h-6 rounded-full border-2 border-cyan-200/30 border-t-cyan-300 animate-spin"
          aria-hidden="true"
        />
      </div>
      <span className="text-xs font-medium text-cyan-100/90">กำลังเปิดแอป...</span>
    </div>
  );
}

interface AppContentRendererProps {
  app: AppDefinition;
  windowId: string;
}

export function AppContentRenderer({ app, windowId }: AppContentRendererProps) {
  if (app.kind === 'iframe') {
    return (
      <Suspense fallback={<AppLoadingSpinner />}>
        <IframeAppHost app={app} windowId={windowId} />
      </Suspense>
    );
  }

  let content: JSX.Element;
  switch (app.id) {
    case 'project-hub':
      content = <ProjectHubApp />;
      break;
    case 'arcade':
      content = <ArcadeGameApp />;
      break;
    case 'focus':
      content = <FocusApp />;
      break;
    case 'sketch':
      content = <SketchApp />;
      break;
    case 'holo-earth':
      content = <HoloEarthApp />;
      break;
    case 'music-studio':
      content = <MusicStudioApp />;
      break;
    case 'notes':
      content = <NotesApp />;
      break;
    case 'terminal':
      content = <TerminalApp />;
      break;
    case 'settings':
      content = <SettingsApp />;
      break;
    case 'system-monitor':
      content = <SystemMonitorApp />;
      break;
    default:
      return (
        <div className="h-full w-full flex items-center justify-center p-6 text-sm text-slate-200">
          ไม่พบแอปพลิเคชัน: {app.title}
        </div>
      );
  }

  return <Suspense fallback={<AppLoadingSpinner />}>{content}</Suspense>;
}
