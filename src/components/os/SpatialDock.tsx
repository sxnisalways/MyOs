import { getPinnedDockApps } from '../../registry/appsRegistry';
import { useOSStore } from '../../store/useOSStore';
import { AppIcon } from './AppIcon';

export function SpatialDock() {
  const { windows, activeWindowId, handleDockClick } = useOSStore();
  const dockApps = getPinnedDockApps();

  return (
    <nav
      aria-label="SxnOS Dock"
      className="sxn-os-chrome fixed left-1/2 -translate-x-1/2 z-50"
      style={{
        bottom: 'calc(12px + var(--sxn-safe-bottom))',
      }}
    >
      <div className="sxn-glass-strong flex items-center gap-2.5 px-3 py-2 rounded-[26px]">
        {dockApps.map((app) => {
          const win = windows.find((w) => w.appId === app.id);
          const isOpen = Boolean(win);
          const isMinimized = Boolean(win?.isMinimized);
          const isActive = Boolean(win && !win.isMinimized && activeWindowId === win.windowId);

          return (
            <button
              key={app.id}
              type="button"
              data-testid={`dock-app-${app.id}`}
              aria-label={`${app.title}${isActive ? ' (active)' : isMinimized ? ' (minimized)' : isOpen ? ' (open)' : ''}`}
              title={app.title}
              onClick={() => handleDockClick(app.id)}
              className="group relative flex flex-col items-center gap-1 focus-visible:outline-offset-4"
            >
              <span
                className="sxn-dock-icon w-12 h-12 rounded-[15px] flex items-center justify-center text-white border border-white/25 shadow-lg"
                style={{
                  background: app.accentGradient,
                  boxShadow: isActive
                    ? '0 0 0 2px rgba(186, 230, 253, 0.55), 0 10px 24px rgba(14, 165, 233, 0.42)'
                    : 'inset 0 1px 0 rgba(255,255,255,0.38), 0 8px 18px rgba(2, 6, 23, 0.48)',
                }}
              >
                <AppIcon name={app.iconName} className="w-6 h-6" />
              </span>

              {/* Active/open indicator dot */}
              <span
                aria-hidden="true"
                className={`h-1 rounded-full transition-all duration-150 ${
                  isActive
                    ? 'w-4 bg-sky-300 shadow-[0_0_8px_rgba(125,211,252,0.9)]'
                    : isMinimized
                      ? 'w-1.5 bg-amber-300/90'
                      : isOpen
                        ? 'w-1.5 bg-sky-200/80'
                        : 'w-1 bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
}
