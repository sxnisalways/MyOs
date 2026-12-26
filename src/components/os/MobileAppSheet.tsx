import { ExternalLink, X } from 'lucide-react';
import { getAppById } from '../../registry/appsRegistry';
import { useOSStore } from '../../store/useOSStore';
import { AppIcon } from './AppIcon';
import { WindowErrorBoundary } from './WindowErrorBoundary';
import type { ReactNode } from 'react';

interface MobileAppSheetProps {
  children: (appId: string) => ReactNode;
}

export function MobileAppSheet({ children }: MobileAppSheetProps) {
  const { activeMobileAppId, closeMobileAppSheet } = useOSStore();
  const app = activeMobileAppId ? getAppById(activeMobileAppId) : undefined;

  if (!app) return null;

  return (
    <section
      aria-label={app.title}
      data-testid={`mobile-sheet-${app.id}`}
      className="sxn-sheet-enter fixed inset-0 z-50 flex flex-col bg-slate-950/92 sxn-glass-strong border-0 rounded-none overflow-hidden"
      style={{
        height: '100dvh',
        paddingTop: 'var(--sxn-safe-top)',
        paddingLeft: 'var(--sxn-safe-left)',
        paddingRight: 'var(--sxn-safe-right)',
      }}
    >
      {/* Sheet Header */}
      <header className="sxn-os-chrome shrink-0 flex items-center justify-between gap-2 px-4 h-14 border-b border-sky-100/12 bg-slate-950/60">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0"
            style={{ background: app.accentGradient }}
          >
            <AppIcon name={app.iconName} className="w-4 h-4" />
          </span>
          <h1 className="text-base font-semibold text-slate-100 truncate">{app.title}</h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {app.url ? (
            <a
              href={app.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${app.title} externally`}
              className="sxn-pressable w-9 h-9 rounded-xl flex items-center justify-center text-slate-200 bg-slate-800/70 border border-sky-100/15"
            >
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          ) : null}
          <button
            type="button"
            data-testid="mobile-sheet-close"
            aria-label={`Close ${app.title}`}
            onClick={closeMobileAppSheet}
            className="sxn-pressable w-9 h-9 rounded-xl flex items-center justify-center text-slate-200 bg-slate-800/70 border border-sky-100/15"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Isolated App Content */}
      <div className="flex-1 min-h-0 min-w-0 relative overflow-hidden">
        <WindowErrorBoundary appTitle={app.title}>{children(app.id)}</WindowErrorBoundary>
      </div>

      {/* Home Pill Bar (safe-area-inset-bottom aware) */}
      <div
        className="sxn-os-chrome shrink-0 flex items-center justify-center bg-slate-950/75 border-t border-sky-100/10"
        style={{
          paddingTop: '10px',
          paddingBottom: 'calc(10px + var(--sxn-safe-bottom))',
        }}
      >
        <button
          type="button"
          data-testid="mobile-home-pill"
          aria-label="Return to Spatial Launcher"
          onClick={closeMobileAppSheet}
          className="sxn-pressable flex items-center justify-center w-36 h-6 rounded-full"
        >
          <span className="w-28 h-1.5 rounded-full bg-slate-200/75" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
