import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { getIconMaskStyle } from './IconAssets.ts';
import { milliseconds } from './MotionTokens.ts';
import { recordFontMode } from './Analytics.ts';

const preferenceKey = 'disketaa:font-readable';

function loadReadableFont() {
  return document.fonts.load('500 14px Onest', '\u0410\u0430Zz0123456789').then(
    (faces) => faces.length > 0 && faces.every((face) => face.status === 'loaded'),
    () => false,
  );
}

function applyReadable(active: boolean) {
  document.documentElement.toggleAttribute('data-readable-font', active);
}

function remember(active: boolean) {
  try {
    localStorage.setItem(preferenceKey, active ? '1' : '0');
  } catch {
    // The preference still works for the current page when storage is blocked.
  }
}

type LayoutReservation = { element: HTMLElement; previous: string };

// The readable font is proportionate. Reserve the existing vertical space of
// the small set of text-driven layouts; let wider text grow naturally if necessary.
function releaseLayout(reservations: LayoutReservation[]) {
  for (const { element, previous } of reservations) {
    element.style.minHeight = previous;
    element.removeAttribute('data-readable-reserved');
  }
}

function reserveLayout(previous: LayoutReservation[]) {
  releaseLayout(previous);
  const wasReadable = document.documentElement.hasAttribute('data-readable-font');
  if (wasReadable) applyReadable(false);
  const selector =
    'main > section, .section-bookend, .pixel-tags, .profile-step, .profile-step p, .profile-gallery-section, .profile-gallery-static .profile-gallery-card, .hero-study-copy, .hero-study-copy > p, .ap-pair, .bz-copy';
  const measured = Array.from(document.querySelectorAll<HTMLElement>(selector))
    .filter((element) => element instanceof HTMLElement)
    .map((element) => ({
      element,
      previous: element.style.minHeight,
      height: Number.parseFloat(getComputedStyle(element).height),
    }))
    .filter((entry) => entry.height > 0);
  for (const entry of measured) {
    entry.element.style.minHeight = String(entry.height) + 'px';
    entry.element.setAttribute('data-readable-reserved', '');
  }
  if (wasReadable) applyReadable(true);
  return measured.map(({ element, previous }) => ({ element, previous }));
}

export function FontToggle() {
  const [readable, setReadable] = useState(false);
  const [filled, setFilled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const pending = useRef(false);
  const veil = useRef<HTMLDivElement | null>(null);
  const animation = useRef<Animation | null>(null);
  const request = useRef(0);
  const layout = useRef<LayoutReservation[]>([]);

  function cancelAnimations() {
    animation.current?.cancel();
    animation.current = null;
    veil.current?.removeAttribute('data-active');
  }

  useEffect(() => {
    const overlay = document.createElement('div');
    overlay.className = 'font-mode-veil';
    overlay.setAttribute('aria-hidden', 'true');
    document.body.append(overlay);
    veil.current = overlay;
    return () => {
      overlay.remove();
      veil.current = null;
    };
  }, []);

  useEffect(() => {
    const selected = document.documentElement.hasAttribute('data-readable-font');
    setReadable(selected);
    setFilled(selected);
    let resizeTimer = 0;
    function refreshLayout() {
      if (document.documentElement.hasAttribute('data-readable-font'))
        layout.current = reserveLayout(layout.current);
    }
    function resized() {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(refreshLayout, 120);
    }
    if (selected) void document.fonts.load('14px Tinylorder').then(refreshLayout);
    window.addEventListener('resize', resized, { passive: true });
    return () => {
      window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', resized);
    };
  }, []);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    function preview() {
      request.current += 1;
      pending.current = false;
      cancelAnimations();
      setBusy(false);
      setFailed(false);
      applyReadable(false);
      releaseLayout(layout.current);
      layout.current = [];
      setReadable(false);
      setFilled(false);
      button.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
      button.current?.focus({ preventScroll: true });
    }
    document.addEventListener('disketaa:font-toggle-preview', preview);
    return () => {
      document.removeEventListener('disketaa:font-toggle-preview', preview);
    };
  }, []);

  useEffect(
    () => () => {
      request.current += 1;
      pending.current = false;
      cancelAnimations();
      releaseLayout(layout.current);
      layout.current = [];
    },
    [],
  );

  async function switchFont() {
    if (pending.current) return;
    const next = !readable;
    pending.current = true;
    setBusy(true);
    setFailed(false);
    const id = ++request.current;
    let timeout = 0;
    const ready =
      !next ||
      (await Promise.race([
        loadReadableFont(),
        new Promise<boolean>((resolve) => {
          timeout = window.setTimeout(() => {
            resolve(false);
          }, 1500);
        }),
      ]));
    window.clearTimeout(timeout);
    if (id !== request.current) return;
    if (!ready) {
      pending.current = false;
      setBusy(false);
      setFailed(true);
      return;
    }

    if (next) layout.current = reserveLayout(layout.current);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const overlay = veil.current;
    const rootStyle = getComputedStyle(document.documentElement);
    const enterDuration = milliseconds(
      rootStyle.getPropertyValue('--motion-font-toggle-veil-in-duration'),
    );
    const leaveDuration = milliseconds(
      rootStyle.getPropertyValue('--motion-font-toggle-veil-out-duration'),
    );
    const blur = 'blur(' + rootStyle.getPropertyValue('--motion-text-blur-radius').trim() + ')';
    const clear = { opacity: 0, backdropFilter: 'blur(0px)' };
    const covered = { opacity: 1, backdropFilter: blur };
    if (!reduced && overlay) {
      overlay.setAttribute('data-active', '');
      flushSync(() => {
        setFilled(next);
      });
      const entering = overlay.animate([clear, covered], {
        duration: enterDuration,
        easing: 'ease-in-out',
        fill: 'forwards',
      });
      animation.current = entering;
      await Promise.allSettled([entering.finished]);
      if (id !== request.current) return;
    }

    // Font token and the new action label commit in one synchronous DOM update.
    // The veil covers the only natural-size transition; there is no mismatched label frame.
    flushSync(() => {
      applyReadable(next);
      if (!next) {
        releaseLayout(layout.current);
        layout.current = [];
      }
      setReadable(next);
      if (reduced || !overlay) setFilled(next);
    });
    remember(next);
    recordFontMode(next ? 'readable' : 'pixel');

    if (!reduced && overlay && animation.current) {
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          resolve();
        });
      });
      if (id !== request.current) return;
      const entering = animation.current;
      const leaving = overlay.animate([covered, clear], {
        duration: leaveDuration,
        easing: 'ease-in-out',
        fill: 'forwards',
      });
      animation.current = leaving;
      entering.cancel();
      await Promise.allSettled([leaving.finished]);
      if (id !== request.current) return;
      cancelAnimations();
    }
    pending.current = false;
    setBusy(false);
  }

  function toggle() {
    void switchFont();
  }

  const label = readable ? 'Пиксельный шрифт' : 'Читаемый шрифт';
  const icon = getIconMaskStyle('Interface');
  return (
    <div className="font-toggle">
      <button
        ref={button}
        type="button"
        className="hero-study-action font-toggle-action pixel-corner-mask-1 motion-color"
        onClick={toggle}
        aria-pressed={readable}
        data-filled={filled || undefined}
        aria-busy={busy || undefined}
        aria-disabled={busy || undefined}
      >
        <span className="font-toggle-ink">
          <span className="pixel-icon font-toggle-icon" style={icon} aria-hidden="true" />
          <span>{label}</span>
        </span>
        <span className="font-toggle-ink font-toggle-ink-active" aria-hidden="true">
          <span className="pixel-icon" style={icon} />
          <span>{label}</span>
        </span>
      </button>
      {failed && (
        <span className="font-toggle-response" role="status">
          Шрифт не загрузился. Попробуйте ещё раз.
        </span>
      )}
    </div>
  );
}
