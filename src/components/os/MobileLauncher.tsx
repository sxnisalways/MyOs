import { useEffect, useState } from 'react';
import { Leaf, Search } from 'lucide-react';
import { APPS_REGISTRY, getPinnedDockApps } from '../../registry/appsRegistry';
import { useOSStore } from '../../store/useOSStore';
import { AppIcon } from './AppIcon';

export function MobileLauncher() {
  const { ecoMode, toggleEcoMode, toggleSpotlight, openApp } = useOSStore();
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }));
    }, 10000);
    return () => window.clearInterval(id);
  }, []);

  const mobileDockApps = getPinnedDockApps().slice(0, 4);

  return (
    <div
      className="sxn-os-chrome fixed inset-0 flex flex-col justify-between overflow-hidden"
      style={{
        paddingTop: 'var(--sxn-safe-top)',
        paddingLeft: 'var(--sxn-safe-left)',
        paddingRight: 'var(--sxn-safe-right)',
        paddingBottom: 'calc(12px + var(--sxn-safe-bottom))',
      }}
      data-testid="mobile-launcher"
    >
      {/* Compact translucent top status strip */}
      <header className="flex items-center justify-between px-4 py-2.5 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <img src="/icon.svg" alt="" className="w-5 h-5 rounded-md" aria-hidden="true" />
          <span className="text-sm font-semibold tracking-tight text-slate-50">SxnOS</span>
          <span className="text-xs text-slate-300 tabular-nums">{clock}</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="mobile-eco-toggle"
            aria-pressed={ecoMode}
            aria-label="Toggle Eco Mode"
            onClick={toggleEcoMode}
            className={`sxn-pressable min-w-[34px] h-8 px-2.5 rounded-full inline-flex items-center gap-1 text-xs font-medium border ${
              ecoMode
                ? 'bg-emerald-500/25 border-emerald-400/45 text-emerald-100'
                : 'sxn-glass text-slate-100'
            }`}
          >
            <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{ecoMode ? 'Eco' : 'Std'}</span>
          </button>
          <button
            type="button"
            data-testid="mobile-spotlight-btn"
            aria-label="Open Spotlight search"
            onClick={toggleSpotlight}
            className="sxn-pressable sxn-glass w-8 h-8 rounded-full flex items-center justify-center text-slate-100"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* SpringBoard Glassmorphic App Grid */}
      <main className="sxn-scroll flex-1 px-5 pt-4 pb-6">
        <div className="mb-6">
          <h1 className="text-xl font-semibold tracking-tight text-slate-50">Spatial Launcher</h1>
          <p className="text-xs text-slate-300 mt-0.5">
            {ecoMode ? 'Eco Mode · 0px blur active' : '60 FPS · 3 GB RAM-safe shell'}
          </p>
        </div>

        <div className="grid grid-cols-3 min-[480px]:grid-cols-4 gap-x-4 gap-y-6">
          {APPS_REGISTRY.map((app) => (
            <button
              key={app.id}
              type="button"
              data-testid={`launcher-app-${app.id}`}
              onClick={() => openApp(app.id)}
              className="sxn-pressable flex flex-col items-center gap-2 min-w-0"
            >
              <span
                className="w-16 h-16 rounded-[18px] flex items-center justify-center text-white border border-white/25 shadow-lg"
                style={{
                  background: app.accentGradient,
                  boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.4), 0 12px 24px rgba(2, 6, 23, 0.5)',
                }}
              >
                <AppIcon name={app.iconName} className="w-7 h-7" />
              </span>
              <span className="text-xs font-medium text-slate-100 truncate max-w-full">
                {app.shortTitle}
              </span>
            </button>
          ))}
        </div>
      </main>

      {/* Floating Mobile Dock */}
      <nav aria-label="Quick Dock" className="px-4 shrink-0">
        <div className="sxn-glass-strong mx-auto max-w-[340px] flex items-center justify-around px-3 py-2.5 rounded-[28px]">
          {mobileDockApps.map((app) => (
            <button
              key={app.id}
              type="button"
              data-testid={`mobile-dock-${app.id}`}
              aria-label={`Open ${app.title}`}
              onClick={() => openApp(app.id)}
              className="sxn-pressable w-12 h-12 rounded-[15px] flex items-center justify-center text-white border border-white/25 shadow-md"
              style={{ background: app.accentGradient }}
            >
              <AppIcon name={app.iconName} className="w-6 h-6" />
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
