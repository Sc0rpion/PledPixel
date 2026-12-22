const UPDATE_INTERVAL_MS = 30 * 60 * 1000;

/**
 * Registers the Workbox service worker with `updateViaCache: 'none'`,
 * checks for updates immediately on app open and on resume/online,
 * flushes unsaved edits via `pled:before-sw-reload`, and reloads
 * automatically once a newly deployed service worker takes control.
 */
export function initPwaAutoUpdate(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  if (!import.meta.env.PROD) return;

  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloading = false;

  const triggerReload = () => {
    if (reloading || !hadController) return;
    reloading = true;
    try {
      window.dispatchEvent(new Event('pled:before-sw-reload'));
    } catch {
      // Ignore listener errors so reload still completes
    }
    window.location.reload();
  };

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    triggerReload();
  });

  const register = () => {
    navigator.serviceWorker
      .register('./sw.js', { scope: './', updateViaCache: 'none' })
      .then((reg) => {
        const checkUpdate = () => {
          reg.update().catch(() => {
            // Offline or transient network error — keep running cached version
          });
        };

        // Check immediately when the app opens
        checkUpdate();

        // Re-check whenever the user returns to the app or reconnects
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) checkUpdate();
        });
        window.addEventListener('online', checkUpdate);

        // Periodic check if left open for a long session
        window.setInterval(checkUpdate, UPDATE_INTERVAL_MS);
      })
      .catch(() => {
        // Ignore registration failures (e.g., private browsing restrictions)
      });
  };

  if (document.readyState === 'complete') {
    register();
  } else {
    window.addEventListener('load', register, { once: true });
  }
}
