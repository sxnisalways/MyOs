import { MAX_PINNED_DOCK_APPS } from '../../constants/osConstants';
import { getPinnedDockApps } from '../../registry/appsRegistry';
import { useOSStore } from '../../store/useOSStore';
import { SquircleIcon } from './AppIcon';

export function SpatialDock() {
  const { windows, activeWindowId, handleDockClick, pinnedDockIds, customApps } = useOSStore();
  const dockApps = getPinnedDockApps(pinnedDockIds, customApps).slice(0, MAX_PINNED_DOCK_APPS);

  return (
    <nav
      aria-label="SxnOS Dock"
      className="sxn-os-chrome fixed left-1/2 -translate-x-1/2 z-50"
      style={{
        bottom: 'calc(12px + var(--sxn-safe-bottom))',
      }}
    >
      <div className="sxn-glass-strong flex items-center gap-2 sm:gap-2.5 px-3 py-2 rounded-[28px] max-w-[calc(100vw-24px)]">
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
              aria-label={app.title}
              title={app.title}
              onClick={() => handleDockClick(app.id)}
              className="group relative flex flex-col items-center gap-1 focus-visible:outline-offset-4"
            >
              <span
                className="sxn-dock-icon rounded-[16px]"
                style={{
                  boxShadow: isActive ? '0 0 0 2px rgba(165, 243, 252, 0.72)' : undefined,
                }}
              >
                <SquircleIcon
                  name={app.iconName}
                  gradient={app.accentGradient}
                  glowColor={app.glowColor}
                  sizeClass="w-12 h-12 rounded-[16px]"
                  iconClass="w-6 h-6"
                />
              </span>

              {/* Active/open indicator dot */}
              <span
                aria-hidden="true"
                className={`h-1 rounded-full transition-all duration-150 ${
                  isActive
                    ? 'w-4 bg-cyan-200 shadow-[0_0_8px_rgba(103,232,249,0.95)]'
                    : isMinimized
                      ? 'w-1.5 bg-amber-300/95'
                      : isOpen
                        ? 'w-1.5 bg-white/80'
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
