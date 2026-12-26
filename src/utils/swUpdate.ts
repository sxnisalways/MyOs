type SwUpdateListener = (available: boolean) => void;

let waitingWorker: ServiceWorker | null = null;
let updateAvailable = false;
let initialized = false;
let refreshing = false;
const listeners = new Set<SwUpdateListener>();

function emit() {
  listeners.forEach((fn) => fn(updateAvailable));
}

function setWaitingWorker(worker: ServiceWorker | null) {
  waitingWorker = worker;
  updateAvailable = Boolean(worker);
  emit();
}

export function subscribeSwUpdate(listener: SwUpdateListener): () => void {
  listeners.add(listener);
  listener(updateAvailable);
  return () => {
    listeners.delete(listener);
  };
}

export function applyServiceWorkerUpdate(): void {
  if (!waitingWorker) {
    window.location.reload();
    return;
  }

  try {
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
  } catch {
    window.location.reload();
    return;
  }

  window.setTimeout(() => {
    if (!refreshing) {
      refreshing = true;
      window.location.reload();
    }
  }, 1500);
}

export function dismissUpdateToast(): void {
  updateAvailable = false;
  emit();
}

export function registerServiceWorker(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  // Listen for manual/test update notification hook
  window.addEventListener('sxnos:sw-update-available', () => {
    updateAvailable = true;
    emit();
  });

  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((registration) => {
        if (registration.waiting && navigator.serviceWorker.controller) {
          setWaitingWorker(registration.waiting);
        }

        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;

          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              setWaitingWorker(installing);
            }
          });
        });
      })
      .catch(() => {
        // Service worker registration failures are non-fatal for shell boot
      });
  });
}
