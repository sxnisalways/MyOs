import { AppContentRenderer } from './apps/AppContentRenderer';
import { AuroraWallpaper } from './components/os/AuroraWallpaper';
import { MobileAppSheet } from './components/os/MobileAppSheet';
import { MobileLauncher } from './components/os/MobileLauncher';
import { SpatialDesktopStage } from './components/os/SpatialDesktopStage';
import { SpatialDock } from './components/os/SpatialDock';
import { SpotlightModal } from './components/os/SpotlightModal';
import { TopStatusBar } from './components/os/TopStatusBar';
import { WindowFrame } from './components/os/WindowFrame';
import { OSStoreProvider, useOSStore } from './store/useOSStore';

function OSShell() {
  const { isMobile, windows, isInteracting, getResolvedApp } = useOSStore();

  return (
    <div
      className={`relative isolate w-full h-[100dvh] overflow-hidden ${isInteracting ? 'select-none' : ''}`}
      data-layout-mode={isMobile ? 'mobile' : 'desktop'}
    >
      <AuroraWallpaper />

      {isMobile ? (
        <>
          <MobileLauncher />
          <MobileAppSheet>
            {(appId) => {
              const app = getResolvedApp(appId);
              if (!app) return null;
              return <AppContentRenderer app={app} windowId={`win-${app.id}`} />;
            }}
          </MobileAppSheet>
        </>
      ) : (
        <>
          <TopStatusBar />
          <main
            aria-label="พื้นที่ทำงาน SxnOS"
            className="relative w-full h-full overflow-hidden"
          >
            <SpatialDesktopStage />
            {windows.map((win) => {
              const app = getResolvedApp(win.appId);
              if (!app) return null;
              return (
                <WindowFrame key={win.windowId} win={win} app={app}>
                  <AppContentRenderer app={app} windowId={win.windowId} />
                </WindowFrame>
              );
            })}
          </main>
          <SpatialDock />
        </>
      )}

      <SpotlightModal />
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
