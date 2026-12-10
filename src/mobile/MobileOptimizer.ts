import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';

export class MobileOptimizer {
  private cleanupFns: Array<() => void> = [];

  setupLifecycle(handlers: {
    onBackPressed: () => void;
    onPause: () => void;
  }): void {
    const onVis = () => {
      if (document.hidden) {
        handlers.onPause();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    this.cleanupFns.push(() => document.removeEventListener('visibilitychange', onVis));

    // Prevent accidental pull-to-refresh or context menu on long press
    const preventContext = (e: Event) => e.preventDefault();
    window.addEventListener('contextmenu', preventContext);
    this.cleanupFns.push(() => window.removeEventListener('contextmenu', preventContext));

    if (Capacitor.isNativePlatform()) {
      void CapacitorApp.addListener('backButton', () => {
        handlers.onBackPressed();
      }).then((handle) => {
        this.cleanupFns.push(() => {
          void handle.remove();
        });
      });

      void CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        if (!isActive) {
          handlers.onPause();
        }
      }).then((handle) => {
        this.cleanupFns.push(() => {
          void handle.remove();
        });
      });
    }
  }

  static async requestLandscapeFullscreen(): Promise<void> {
    try {
      const docEl = document.documentElement;
      if (!document.fullscreenElement && docEl.requestFullscreen) {
        await docEl.requestFullscreen();
      }
      const scr = screen as Screen & { orientation?: { lock?: (mode: string) => Promise<void> } };
      if (scr.orientation?.lock) {
        await scr.orientation.lock('landscape');
      }
    } catch {
      // Browser/WebView may deny orientation lock when not installed; safe no-op
    }
  }

  dispose(): void {
    this.cleanupFns.forEach((fn) => fn());
    this.cleanupFns = [];
  }
}
