/**
 * MEMORY CHALLENGE — Gestion PWA (Service Worker, mode hors-ligne et installation)
 */

export function initPwa({ installBtn, statusDot, statusText } = {}) {
  let deferredPrompt = null;

  const updateOnlineStatus = () => {
    const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
    if (statusDot) {
      statusDot.classList.toggle('is-offline', !online);
    }
    if (statusText) {
      statusText.textContent = online ? 'PWA Prête' : 'Mode Hors-Ligne';
    }
  };

  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  updateOnlineStatus();

  if (installBtn) {
    installBtn.hidden = true;
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      deferredPrompt = event;
      installBtn.hidden = false;
    });

    installBtn.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      try {
        await deferredPrompt.userChoice;
      } catch {
        // Ignorer
      }
      deferredPrompt = null;
      installBtn.hidden = true;
    });

    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      installBtn.hidden = true;
    });
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}
