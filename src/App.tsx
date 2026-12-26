import { Suspense, lazy } from 'react';
import { AppContentRenderer } from './apps/AppContentRenderer';
import { AuroraWallpaper } from './components/os/AuroraWallpaper';
import { SpatialDock } from './components/os/SpatialDock';
import { TopStatusBar } from './components/os/TopStatusBar';
import { UpdateToast } from './components/os/UpdateToast';
import { OSStoreProvider, useOSStore } from './store/useOSStore';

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
  const { isMobile, windows, isInteracting, spotlightOpen, activeMobileAppId, getResolvedApp } =
    useOSStore();

  return (
    <div
      className={`relative isolate w-full h-[100dvh] overflow-hidden ${isInteracting ? 'select-none' : ''}`}
      data-layout-mode={isMobile ? 'mobile' : 'desktop'}
    >
      <AuroraWallpaper />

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
