import { useEffect } from 'react';
import { startWordmarkDither } from './WordmarkDither.ts';
import { afterPaint, releaseSiteMotion, waitForInitialResources } from './AnimationStartup.ts';

export function MotionStartup() {
  useEffect(() => {
    let disposed = false;
    let cleanupDither: (() => void) | undefined;

    function ready() {
      if (disposed) return;
      document.documentElement.removeAttribute('data-site-loading');
      releaseSiteMotion();
    }

    // Keep the shared clock for decorative motion and Activity counters,
    // but no longer conceal or split text while the resources prepare.
    void waitForInitialResources()
      .then(async () => {
        if (disposed) return;
        cleanupDither = startWordmarkDither();
        await afterPaint();
        ready();
      })
      .catch(() => {
        ready();
      });

    return () => {
      disposed = true;
      cleanupDither?.();
    };
  }, []);
  return null;
}
