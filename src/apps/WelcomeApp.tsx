import { ArrowUpRight, Cpu, Layers, ShieldCheck, Smartphone } from 'lucide-react';
import { MAX_BACKDROP_BLUR_PX, MAX_CONCURRENT_WINDOWS, MAX_LIVE_IFRAMES } from '../constants/osConstants';
import { APPS_REGISTRY } from '../registry/appsRegistry';
import { useOSStore } from '../store/useOSStore';
import { AppIcon } from '../components/os/AppIcon';

export function WelcomeApp() {
  const { openApp, ecoMode, isMobile } = useOSStore();
  const quickApps = APPS_REGISTRY.filter((app) => app.id !== 'welcome');

  return (
    <div className="sxn-scroll h-full w-full p-4 sm:p-5 space-y-5">
      {/* Hero overview card */}
      <section className="rounded-2xl p-4 sm:p-5 border border-sky-200/20 bg-gradient-to-br from-sky-500/15 via-slate-900/45 to-teal-500/12">
        <div className="flex items-start gap-3.5">
          <img
            src="/icon.svg"
            alt="SxnOS Emblem"
            className="w-12 h-12 rounded-2xl shrink-0 shadow-lg border border-sky-200/25"
          />
          <div className="min-w-0 space-y-1">
            <h2 className="text-lg font-semibold tracking-tight text-slate-50">
              Welcome to SxnOS v1.0
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Your adaptive Personal Spatial OS engineered for 60 FPS smoothness and 3 GB RAM
              headroom on iPad Safari, iPhone, and Desktop browsers.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="rounded-xl bg-slate-950/45 border border-sky-100/12 px-3 py-2">
            <div className="flex items-center gap-1.5 text-[11px] text-sky-300 font-medium">
              <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Window Cap</span>
            </div>
            <div className="text-sm font-semibold text-slate-100 mt-0.5 tabular-nums">
              Max {MAX_CONCURRENT_WINDOWS}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/45 border border-sky-100/12 px-3 py-2">
            <div className="flex items-center gap-1.5 text-[11px] text-teal-300 font-medium">
              <Cpu className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Live Iframe</span>
            </div>
            <div className="text-sm font-semibold text-slate-100 mt-0.5 tabular-nums">
              Max {MAX_LIVE_IFRAMES}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/45 border border-sky-100/12 px-3 py-2">
            <div className="flex items-center gap-1.5 text-[11px] text-sky-200 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Glass Blur</span>
            </div>
            <div className="text-sm font-semibold text-slate-100 mt-0.5 tabular-nums">
              {ecoMode ? '0px Eco' : `≤ ${MAX_BACKDROP_BLUR_PX}px`}
            </div>
          </div>
          <div className="rounded-xl bg-slate-950/45 border border-sky-100/12 px-3 py-2">
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-300 font-medium">
              <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Layout</span>
            </div>
            <div className="text-sm font-semibold text-slate-100 mt-0.5">
              {isMobile ? 'Mobile' : 'Spatial'}
            </div>
          </div>
        </div>
      </section>

      {/* Quick launcher grid */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Quick Launch
          </h3>
          <span className="text-[11px] text-slate-400">
            Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800/90 border border-slate-600/60 font-mono text-[10px]">⌘K</kbd> for Spotlight
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {quickApps.map((app) => (
            <button
              key={app.id}
              type="button"
              data-testid={`welcome-launch-${app.id}`}
              onClick={() => openApp(app.id)}
              className="sxn-pressable group flex items-center gap-3 p-3 rounded-xl text-left bg-slate-900/50 hover:bg-slate-800/65 border border-sky-100/12 hover:border-sky-300/30 min-w-0"
            >
              <span
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 border border-white/20"
                style={{ background: app.accentGradient }}
              >
                <AppIcon name={app.iconName} className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-100 truncate">{app.title}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-300 shrink-0" aria-hidden="true" />
                </div>
                <p className="text-xs text-slate-400 truncate mt-0.5">{app.description}</p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
