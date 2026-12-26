import { PauseCircle, Play } from 'lucide-react';
import { MAX_LIVE_IFRAMES } from '../../constants/osConstants';
import type { AppDefinition } from '../../registry/appsRegistry';
import { useOSStore } from '../../store/useOSStore';
import { AppIcon } from './AppIcon';

interface IframeAppHostProps {
  app: AppDefinition;
  windowId: string;
}

export function IframeAppHost({ app, windowId }: IframeAppHostProps) {
  const { activeIframeWindowId, resumeIframeWindow, isInteracting } = useOSStore();
  const isLive = activeIframeWindowId === windowId;

  if (!app.url) {
    return (
      <div className="h-full w-full flex items-center justify-center p-6 text-sm text-slate-300">
        No target URL configured for {app.title}.
      </div>
    );
  }

  if (!isLive) {
    return (
      <div
        className="h-full w-full flex flex-col items-center justify-center p-6 text-center gap-4 bg-slate-950/60"
        data-testid={`iframe-paused-${app.id}`}
      >
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-lg"
          style={{ background: app.accentGradient }}
        >
          <AppIcon name={app.iconName} className="w-7 h-7" />
        </div>
        <div className="space-y-1 max-w-xs">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300">
            <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
            Paused for RAM Safety
          </div>
          <h2 className="text-base font-semibold text-slate-100">{app.title}</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Max {MAX_LIVE_IFRAMES} live iframe active at once to prevent iPad Safari memory reloads.
          </p>
        </div>
        <button
          type="button"
          onClick={() => resumeIframeWindow(windowId)}
          data-testid={`iframe-resume-${app.id}`}
          className="sxn-pressable inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-100 text-sm font-medium"
        >
          <Play className="w-4 h-4" aria-hidden="true" />
          Tap to Resume
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950">
      <iframe
        title={app.title}
        src={app.url}
        loading="lazy"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        className={`w-full h-full border-0 ${isInteracting ? 'pointer-events-none' : 'pointer-events-auto'}`}
      />
      {isInteracting ? (
        <div
          className="absolute inset-0 bg-transparent pointer-events-auto"
          aria-hidden="true"
        />
      ) : null}
    </div>
  );
}
