import { Suspense, lazy } from 'react';
import { AppContentRenderer } from './apps/AppContentRenderer';
import { AuroraWallpaper } from './components/os/AuroraWallpaper';
import { BootSplash } from './components/os/BootSplash';
import { SpatialDock } from './components/os/SpatialDock';
import { TopStatusBar } from './components/os/TopStatusBar';
import { UpdateToast } from './components/os/UpdateToast';
import { OSStoreProvider, useOSStore } from './store/useOSStore';

const ThreeSpatialBackdrop = lazy(() =>
  import('./components/os/ThreeSpatialBackdrop').then((m) => ({ default: m.ThreeSpatialBackdrop }))
);
const SpatialDesktopStage = lazy(() =>
  import('./components/os/SpatialDesktopStage').then((m) => ({ default: m.SpatialDesktopStage }))
);
const SpotlightModal = lazy(() =>
  import('./components/os/SpotlightModal').then((m) => ({ default: m.SpotlightModal }))
);
const MobileLauncher = lazy(() =>
  import('./components/os/MobileLauncher').then((m) => ({ default: m.MobileLauncher }))
);
const MobileAppSheet = lazy(() =>
  import('./components/os/MobileAppSheet').then((m) => ({ default: m.MobileAppSheet }))
);
const WindowFrame = lazy(() =>
  import('./components/os/WindowFrame').then((m) => ({ default: m.WindowFrame }))
);

function OSShell() {
  const {
    isMobile,
    windows,
    isInteracting,
    spotlightOpen,
    activeMobileAppId,
    ecoMode,
    active3DCore,
    backdrop3DStatus,
    shouldRender3DBackdrop,
    getResolvedApp,
  } = useOSStore();

  return (
    <div
      className={`relative isolate w-full h-[100dvh] overflow-hidden ${isInteracting ? 'select-none' : ''}`}
      data-layout-mode={isMobile ? 'mobile' : 'desktop'}
      data-active-3d-core={active3DCore}
      data-backdrop-3d-status={backdrop3DStatus}
    >
      <AuroraWallpaper />

      {/* Lazy-loaded Three.js 3D Backdrop (strictly <= 1 WebGL context at a time) */}
      {shouldRender3DBackdrop ? (
        <Suspense fallback={null}>
          <ThreeSpatialBackdrop />
        </Suspense>
      ) : null}

      {/* Ultra-subtle Sci-Fi HUD Scanline Micro-Texture (zero layout shift) */}
      {!ecoMode ? (
        <div
          aria-hidden="true"
          className="sxn-hud-scanlines fixed inset-0 z-[3] pointer-events-none select-none"
        />
      ) : null}

      {isMobile ? (
        <Suspense fallback={null}>
          <MobileLauncher />
          {activeMobileAppId ? (
            <MobileAppSheet>
              {(appId) => {
                const app = getResolvedApp(appId);
                if (!app) return null;
                return <AppContentRenderer app={app} windowId={`win-${app.id}`} />;
              }}
            </MobileAppSheet>
          ) : null}
        </Suspense>
      ) : (
        <>
          <TopStatusBar />
          <main
            aria-label="พื้นที่ทำงาน SxnOS"
            className="relative w-full h-full overflow-hidden"
          >
            <Suspense fallback={null}>
              <SpatialDesktopStage />
            </Suspense>
            {windows.length > 0 ? (
              <Suspense fallback={null}>
                {windows.map((win) => {
                  const app = getResolvedApp(win.appId);
                  if (!app) return null;
                  return (
                    <WindowFrame key={win.windowId} win={win} app={app}>
                      <AppContentRenderer app={app} windowId={win.windowId} />
                    </WindowFrame>
                  );
                })}
              </Suspense>
            ) : null}
          </main>
          <SpatialDock />
        </>
      )}

      <UpdateToast />
      {spotlightOpen ? (
        <Suspense fallback={null}>
          <SpotlightModal />
        </Suspense>
      ) : null}
      <BootSplash />
    </div>
  );
}

export function App() {
  return (
    <OSStoreProvider>
      <OSShell />
    </OSStoreProvider>
  );
}

export default App;
