import { X } from 'lucide-react';
import { useOSStore } from '../../store/useOSStore';
import { SquircleIcon } from './AppIcon';
import { WindowErrorBoundary } from './WindowErrorBoundary';
import type { ReactNode } from 'react';

interface MobileAppSheetProps {
  children: (appId: string) => ReactNode;
}

export function MobileAppSheet({ children }: MobileAppSheetProps) {
  const { activeMobileAppId, closeMobileAppSheet, getResolvedApp } = useOSStore();
  const app = activeMobileAppId ? getResolvedApp(activeMobileAppId) : undefined;

  if (!app) return null;

  return (
    <section
      aria-label={app.title}
      data-testid={`mobile-sheet-${app.id}`}
      className="sxn-sheet-enter fixed inset-0 z-50 flex flex-col sxn-glass-strong border-0 rounded-none overflow-hidden"
      style={{
        height: '100dvh',
        paddingTop: 'var(--sxn-safe-top)',
        paddingLeft: 'var(--sxn-safe-left)',
        paddingRight: 'var(--sxn-safe-right)',
      }}
    >
      {/* Sheet Header */}
      <header className="sxn-os-chrome shrink-0 flex items-center justify-between gap-2 px-4 h-14 border-b border-white/14 bg-slate-950/35">
        <div className="flex items-center gap-2.5 min-w-0">
          <SquircleIcon
            name={app.iconName}
            gradient={app.accentGradient}
            glowColor={app.glowColor}
            sizeClass="w-8 h-8 rounded-[10px]"
            iconClass="w-4 h-4"
          />
          <h1 className="text-base font-semibold text-white truncate">{app.title}</h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {app.url ? (
            <a
              href={app.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`เปิด ${app.title} ในแท็บใหม่`}
              className="sxn-pressable inline-flex items-center h-8 px-2.5 rounded-full text-[11px] font-semibold text-cyan-50 bg-cyan-400/22 border border-cyan-200/40"
            >
              เปิดเต็มแท็บ ↗
            </a>
          ) : null}
          <button
            type="button"
            data-testid="mobile-sheet-close"
            aria-label={`ปิด ${app.title}`}
            onClick={closeMobileAppSheet}
            className="sxn-pressable w-9 h-9 rounded-full flex items-center justify-center text-white bg-white/14 border border-white/22"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Isolated App Content */}
      <div className="flex-1 min-h-0 min-w-0 relative overflow-hidden bg-[#060d22]/55">
        <WindowErrorBoundary appTitle={app.title}>{children(app.id)}</WindowErrorBoundary>
      </div>

      {/* Home Pill Bar */}
      <div
        className="sxn-os-chrome shrink-0 flex items-center justify-center bg-slate-950/45 border-t border-white/12"
        style={{
          paddingTop: '10px',
          paddingBottom: 'calc(10px + var(--sxn-safe-bottom))',
        }}
      >
        <button
          type="button"
          data-testid="mobile-home-pill"
          aria-label="กลับสู่หน้าหลัก SxnOS"
          onClick={closeMobileAppSheet}
          className="sxn-pressable flex items-center justify-center w-36 h-6 rounded-full"
        >
          <span className="w-28 h-1.5 rounded-full bg-white/75" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
