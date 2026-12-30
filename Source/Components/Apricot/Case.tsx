import { useId, useLayoutEffect, useRef, useState } from 'react';
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent,
  PointerEvent as ReactPointerEvent,
  SyntheticEvent,
} from 'react';
import { getIconMaskStyle } from '../../Components/IconAssets.ts';
import { CasePlayButton } from '../../Components/CasePlayer.tsx';
import { PixelTagList } from '../../Components/PixelTags.tsx';
import { AnimatedCount } from '../../Components/AnimatedCount.tsx';
import { useActivityCountUp } from '../../Components/UseCountUp.ts';
import { SectionDivider } from '../../Components/SectionDivider.tsx';
import { useFullBleedLayer } from '../../Components/UseFullBleedLayer.ts';
import logo from '../../Assets/Apricot/Logo.png';
// Sadiq Abdulmalik, https://unsplash.com/photos/lCfzSuBiAy8
import portrait from '../../Assets/Apricot/Portrait.jpg';
import result from '../../Assets/Apricot/Result.jpg';
import portraitPreview from '../../Assets/Apricot/PortraitPreview.webp';
import resultPreview from '../../Assets/Apricot/ResultPreview.webp';
import editorClip from '../../Assets/Apricot/MeituEditor.mp4';
import { StudioKnob } from './StudioKnob.tsx';
import studioIcons from '../../Assets/Apricot/StudioIcons.svg';
import './Case.css';

const tags = [
  { label: 'Rust', icon: 'Gear' },
  { label: 'Tauri 2', icon: 'Desktop' },
  { label: 'React', icon: 'Interface' },
  { label: 'TypeScript', icon: 'Code' },
];
// Release 0.2.2 one template queue: 210 successful exports, 4472542 ms, 21.30 s/photo.
// Source: Release-0.2.2-Live210.md (persisted terminal report, 2026-12-23).
const automationBenefits = [
  'Пока идёт обработка, можно заняться делами.',
  'Один макрос вместо сотен повторений.',
  'При сбое Apricot восстанавливается.',
] as const;
const batchMetrics = [
  {
    label: 'Apricot',
    icon: 'Zap',
    value: 74,
    detail: 'Точно: 1 ч 14 мин 32,542 с',
    manual: false,
  },
  {
    label: 'Вручную',
    icon: 'Clock',
    value: 140,
    detail: 'От 1 ч 45 мин до 2 ч 20 мин при 30–40 с/фото — оценка пользователя, не измерение.',
    manual: true,
  },
] as const;
const steps = [
  'Ретушь',
  'Авто',
  'Параметры',
  'Лицо',
  'Интенсивность лица',
  'Образы',
  'Интенсивность образа',
  'Консилер',
  'Сила консилера',
  'Текстура',
  'Сила текстуры',
  'Фильтры',
  'Молочный тон',
  'Применить',
];
// Recorded gestures in the original 374 × 805 Meitu viewport; the case clip devotes one second to each step.
// Coordinates transcribed from the 14 native rows in the source clip (374×805 editor).
const gesturePoints: readonly (
  readonly [number, number] | readonly [number, number, number, number]
)[] = [
  [343, 738],
  [157, 736],
  [38, 589, 301, 592],
  [55, 589],
  [122, 540, 348, 543],
  [195, 588],
  [155, 544, 192, 543],
  [265, 587],
  [173, 545, 352, 542],
  [224, 584],
  [89, 543, 351, 543],
  [335, 588],
  [155, 545, 198, 545],
  [354, 773],
];
const gestures = gesturePoints.map(([x, y, x2, y2]) =>
  x2 === undefined || y2 === undefined
    ? 'Клик · X ' + String(x) + ' · Y ' + String(y)
    : 'Свайп · X ' +
      String(x) +
      ' Y ' +
      String(y) +
      ' → X ' +
      String(x2) +
      ' Y ' +
      String(y2) +
      ' · 300 мс',
);

function Icon({ name }: { name: string }) {
  return <span className="pixel-icon" style={getIconMaskStyle(name)} aria-hidden="true" />;
}

function StudioGlyph({
  name,
}: {
  name: 'ArrowLeft' | 'Aperture' | 'Palette' | 'Pencil' | 'Info' | 'X' | 'Check' | 'Zap' | 'Clock';
}) {
  return (
    <svg
      className="ap-glyph"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <use href={studioIcons + '#' + name} />
    </svg>
  );
}
// Read-only adaptation of Photoes StudioImageSurface: highlighted step, two faint neighbors,
// native numbered point/endpoint, and dashed connectors in the native 374×805 coordinate space.
function GestureGlyph({
  index,
  active,
  playing,
}: {
  index: number;
  active: boolean;
  playing: boolean;
}) {
  const point = gesturePoints[index];
  if (!point) return null;
  const [x, y, x2, y2] = point;
  return (
    <>
      {x2 !== undefined && y2 !== undefined && (
        <>
          <line
            className={active ? 'ap-gesture-active-line' : undefined}
            x1={x}
            y1={y}
            x2={x2}
            y2={y2}
            stroke="#FB9F3A"
            strokeWidth={active ? 2 : 1.5}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            opacity=".95"
          />
          {(!playing || !active) && <circle cx={x2} cy={y2} r="4" fill="#FB9F3A" />}
        </>
      )}
      <g
        className={active ? 'ap-gesture-active-point' : undefined}
        transform={'translate(' + String(x) + ' ' + String(y) + ')'}
      >
        <circle r="12" fill="#FB9F3A" stroke={active ? '#FFD4A2' : '#FB9F3A'} strokeWidth="2" />
        <text
          textAnchor="middle"
          dominantBaseline="central"
          fill="#321b05"
          fontSize="10"
          fontWeight="600"
        >
          {index + 1}
        </text>
      </g>
    </>
  );
}

function GestureOverlay({
  step,
  playing,
  overlayRef,
}: {
  step: number;
  playing: boolean;
  overlayRef: React.RefObject<SVGSVGElement | null>;
}) {
  const maskId = useId();
  return (
    <svg
      ref={overlayRef}
      className="ap-gesture-overlay"
      viewBox="0 0 374 805"
      preserveAspectRatio="none"
      data-playing={playing || undefined}
      aria-hidden="true"
    >
      {gesturePoints.slice(0, -1).map((current, i) => {
        const next = gesturePoints[i + 1];
        if (!next) return null;
        if (i < step - 2 || i > step + 1) return null;
        const state = i === step - 1 || i === step ? 'visible' : 'leaving';
        const id = maskId + '-edge-' + String(i);
        return (
          <g key={i}>
            <defs>
              <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="374" height="805">
                <line
                  className="ap-gesture-reveal"
                  data-ghost={state}
                  x1={current[0]}
                  y1={current[1]}
                  x2={next[0]}
                  y2={next[1]}
                  stroke="white"
                  strokeWidth="12"
                  strokeLinecap="round"
                  pathLength="1"
                />
              </mask>
            </defs>
            <line
              className="ap-gesture-connector"
              data-ghost={state}
              x1={current[0]}
              y1={current[1]}
              x2={next[0]}
              y2={next[1]}
              stroke="#FB9F3A"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeDasharray="4 4"
              vectorEffect="non-scaling-stroke"
              mask={'url(#' + id + ')'}
            />
            <circle
              className="ap-gesture-arrival"
              data-ghost={state}
              cx={next[0]}
              cy={next[1]}
              r="13"
              fill="none"
              stroke="#FB9F3A"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        );
      })}
      {gesturePoints.map((_, i) => {
        const d = Math.abs(i - step);
        if (d > 2) return null;
        const state = d === 1 ? 'visible' : d === 2 ? 'leaving' : 'hidden';
        return (
          <g
            key={i}
            className={d === 1 ? 'ap-gesture-ghost ap-gesture-neighbor' : 'ap-gesture-ghost'}
            data-ghost={state}
          >
            <GestureGlyph index={i} active={false} playing={playing} />
          </g>
        );
      })}
      <g key={step} data-step={step} className="ap-gesture-active" opacity={playing ? 0 : 1}>
        <GestureGlyph index={step} active playing={playing} />
      </g>
    </svg>
  );
}

function PhotoViewer({
  mode,
  onModeChange,
}: {
  mode: boolean;
  onModeChange: (after: boolean) => void;
}) {
  const area = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const [peeking, setPeeking] = useState(false);
  const visibleAfter = mode !== peeking;
  const minZoom = 0.5;
  const [percent, setPercent] = useState(100);
  const zoom = useRef<(factor: number) => void>(() => undefined);
  const buttonClass = 'pixel-corner-mask-1';
  const photoSizes = String(Math.round((358 * percent) / 100)) + 'px';
  useLayoutEffect(() => {
    const el = area.current,
      image = layer.current;
    if (!el || !image) return;
    // Wheel session starts where the first event lands, not wherever a moving page ends up.
    let wheelZoom = false;
    let lastWheel = -Infinity;
    let mouseInput = false;
    function traceWheel(event: WheelEvent) {
      const now = event.timeStamp;
      const inside = event.target instanceof Node && el?.contains(event.target);
      const fresh = now - lastWheel > 350 || now < lastWheel;
      if (event.ctrlKey || event.metaKey || !inside) wheelZoom = false;
      else if (fresh) wheelZoom = true;
      lastWheel = now;
    }
    function leave(event: PointerEvent) {
      if (event.pointerType === 'mouse') wheelZoom = false;
    }
    let x = 0,
      y = 0,
      z = 1;
    const points = new Map<number, PointerEvent>();
    let mousePoint: { clientX: number; clientY: number } | null = null;
    let peekActive = false;
    function peek(value: boolean) {
      if (peekActive === value) return;
      peekActive = value;
      setPeeking(value);
    }
    function syncDragging() {
      if (mousePoint || points.size) el?.setAttribute('data-dragging', '');
      else el?.removeAttribute('data-dragging');
    }
    function gesture(fallback: PointerEvent) {
      const [a = fallback, b = a] = Array.from(points.values());
      return {
        cx: (a.clientX + b.clientX) / 2,
        cy: (a.clientY + b.clientY) / 2,
        d: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
      };
    }
    const apply = (factor: number, dx = 0, dy = 0, px = 0, py = 0) => {
      const next = factor === 0 ? 1 : Math.max(minZoom, Math.min(5, z * factor));
      const viewWidth = el.clientWidth,
        viewHeight = el.clientHeight;
      const imageWidth = Math.min(viewWidth, (viewHeight * 4) / 5),
        imageHeight = Math.min(viewHeight, (viewWidth * 5) / 4);
      const limit = (v: number, size: number, imageSize: number) =>
        Math.sign(v) * Math.min(Math.abs(v), Math.max(0, (imageSize * next - size) / 2));
      x = limit(((x - px) * next) / z + px + dx, viewWidth, imageWidth);
      y = limit(((y - py) * next) / z + py + dy, viewHeight, imageHeight);
      z = next;
      image.style.transform = `translate(${String(x)}px,${String(y)}px) scale(${String(z)})`;
      setPercent(Math.round(z * 100));
    };
    zoom.current = apply;
    // Mouse events report each button of a chord; pointerdown/up alone only report the first/last.
    const mouseDown = (e: globalThis.MouseEvent) => {
      if (!mouseInput) return;
      if (e.button === 2) {
        e.preventDefault();
        peek(true);
      } else if (e.button === 0) {
        mousePoint = { clientX: e.clientX, clientY: e.clientY };
        syncDragging();
      }
    };
    const mouseUp = (e: globalThis.MouseEvent) => {
      if (e.button === 2) peek(false);
      if (e.button === 0) {
        mousePoint = null;
        syncDragging();
      }
    };
    const cancel = () => {
      mousePoint = null;
      points.clear();
      peek(false);
      syncDragging();
    };
    const context = (e: globalThis.MouseEvent) => {
      e.preventDefault();
    };
    const down = (e: PointerEvent) => {
      mouseInput = e.pointerType === 'mouse';
      if (mouseInput) {
        if (e.button === 0 || e.button === 2) el.setPointerCapture(e.pointerId);
        return;
      }
      wheelZoom = false;
      if (points.size >= 2) return;
      el.setPointerCapture(e.pointerId);
      points.set(e.pointerId, e);
      syncDragging();
    };
    const up = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        // Chromium may release capture after the secondary button comes up while LMB is still held.
        if (e.type === 'lostpointercapture' && e.buttons !== 0) {
          if (e.buttons & 1 || e.buttons & 2) {
            try {
              el.setPointerCapture(e.pointerId);
            } catch {
              /* release events are still handled on window */
            }
          }
          return;
        }
        cancel();
      } else {
        points.delete(e.pointerId);
        syncDragging();
      }
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') {
        if (peekActive && !(e.buttons & 2)) peek(false);
        if (!mousePoint) return;
        if (!(e.buttons & 1)) {
          mousePoint = null;
          syncDragging();
          return;
        }
        apply(1, e.clientX - mousePoint.clientX, e.clientY - mousePoint.clientY);
        mousePoint = { clientX: e.clientX, clientY: e.clientY };
        return;
      }
      if (!points.has(e.pointerId)) return;
      const before = gesture(e);
      points.set(e.pointerId, e);
      const now = gesture(e),
        r = el.getBoundingClientRect();
      apply(
        now.d / before.d,
        now.cx - before.cx,
        now.cy - before.cy,
        before.cx - r.left - r.width / 2,
        before.cy - r.top - r.height / 2,
      );
    };
    const wheel = (e: WheelEvent) => {
      if (!wheelZoom || e.ctrlKey || e.metaKey || e.deltaY === 0) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      apply(
        Math.exp(-e.deltaY * 0.002),
        0,
        0,
        e.clientX - r.left - r.width / 2,
        e.clientY - r.top - r.height / 2,
      );
    };
    const resize = new ResizeObserver(() => {
      apply(1);
    });
    resize.observe(el);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('mousedown', mouseDown);
    el.addEventListener('contextmenu', context);
    window.addEventListener('mouseup', mouseUp);
    function blur() {
      wheelZoom = false;
      lastWheel = -Infinity;
      cancel();
    }
    el.addEventListener('pointerleave', leave);
    document.addEventListener('wheel', traceWheel, { capture: true, passive: true });
    window.addEventListener('blur', blur);
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      resize.disconnect();
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('lostpointercapture', up);
      el.removeEventListener('mousedown', mouseDown);
      el.removeEventListener('contextmenu', context);
      window.removeEventListener('mouseup', mouseUp);
      el.removeEventListener('pointerleave', leave);
      document.removeEventListener('wheel', traceWheel, true);
      window.removeEventListener('blur', blur);
      el.removeEventListener('wheel', wheel);
    };
  }, [minZoom]);
  function scale(e: MouseEvent<HTMLButtonElement>) {
    zoom.current(Number(e.currentTarget.value));
  }
  function reset() {
    zoom.current(0);
  }
  function compare(e: MouseEvent<HTMLButtonElement>) {
    const next = e.currentTarget.value === 'after';
    onModeChange(next);
  }
  return (
    <div className="ap-studio">
      <div className="ap-viewer ap-desktop-viewer pixel-corner-mask-1">
        <div className="ap-cap mono">
          Молочный тон
          <span className="ap-window-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </div>
        <div
          className="ap-photo"
          ref={area}
          onDoubleClick={reset}
          data-zoomed={percent > 100 || undefined}
          role="group"
          aria-label="Просмотр фотографии: колесо над фото меняет масштаб, непрерывная прокрутка страницы не прерывается"
        >
          <div ref={layer}>
            <img
              src={portraitPreview}
              srcSet={portraitPreview + ' 960w, ' + portrait + ' 2160w'}
              sizes={photoSizes}
              loading="lazy"
              decoding="async"
              draggable={false}
              alt="Портрет в солнечных очках"
            />
            <img
              src={resultPreview}
              srcSet={resultPreview + ' 960w, ' + result + ' 2048w'}
              sizes={photoSizes}
              loading="lazy"
              decoding="async"
              draggable={false}
              alt=""
              data-before={!visibleAfter || undefined}
            />
          </div>
        </div>
        <div className="ap-viewer-tools">
          <div className="ap-zoom mono">
            <button
              type="button"
              className={buttonClass}
              aria-label="Уменьшить"
              value="0.8"
              disabled={percent <= minZoom * 100}
              onClick={scale}
            >
              −
            </button>
            <button
              type="button"
              className={buttonClass}
              aria-label="Сбросить масштаб"
              onClick={reset}
            >
              {percent}%
            </button>
            <button
              type="button"
              className={buttonClass}
              aria-label="Приблизить"
              value="1.25"
              disabled={percent === 500}
              onClick={scale}
            >
              +
            </button>
          </div>
          <div className="ap-compare pixel-corner-mask-1">
            <span className="ap-compare-indicator pixel-corner-mask-1" aria-hidden="true" />
            <button
              type="button"
              className={buttonClass}
              value="before"
              aria-pressed={!visibleAfter}
              onClick={compare}
            >
              До
            </button>
            <button
              type="button"
              className={buttonClass}
              value="after"
              aria-pressed={visibleAfter}
              onClick={compare}
            >
              После
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
export function ApricotCase() {
  const background = useFullBleedLayer();
  const video = useRef<HTMLVideoElement>(null);
  const playhead = useRef<HTMLSpanElement>(null);
  const gestureOverlay = useRef<SVGSVGElement>(null);
  const scenario = useRef<HTMLElement>(null);
  const rows = useRef<HTMLOListElement>(null);
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const photoSection = useRef<HTMLDivElement>(null);
  const metricsRef = useRef<HTMLElement>(null);
  useActivityCountUp(metricsRef);
  const [photoAfter, setPhotoAfter] = useState(true);
  const [finished, setFinished] = useState(false);
  const naturalEnd = useRef(false);
  const previousStep = useRef(step);
  const currentStep = useRef(step);
  const drag = useRef<{ id: number; resume: boolean } | null>(null);

  useLayoutEffect(() => {
    const shell = scenario.current;
    if (!shell) return;
    if (typeof IntersectionObserver === 'undefined') {
      shell.setAttribute('data-on-screen', '');
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      shell.toggleAttribute('data-on-screen', Boolean(entry?.isIntersecting));
    });
    observer.observe(shell);
    return () => {
      observer.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    const player = video.current;
    const marker = playhead.current;
    const track = marker?.parentElement;
    if (!player || !marker || !track) return;
    let width = 0;
    let frame = 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    function sync() {
      if (!player || !marker) return;
      const progress =
        Number.isFinite(player.duration) && player.duration > 0
          ? Math.max(0, Math.min(1, player.currentTime / player.duration))
          : 0;
      const t = player.currentTime;
      const index = Math.min(steps.length - 1, Math.floor(t));
      if (index !== currentStep.current) {
        currentStep.current = index;
        setStep(index);
      }
      if (rows.current) {
        const stamp = t.toFixed(1);
        if (marker.getAttribute('aria-valuenow') !== stamp)
          marker.setAttribute('aria-valuenow', stamp);
        const bar = rows.current.children[index]?.querySelector<HTMLElement>('.ap-row-progress');
        if (bar) bar.style.transform = `scaleX(${String(t >= steps.length ? 1 : t % 1)})`;
      }
      const overlay = gestureOverlay.current;
      if (overlay) {
        const unit = t % 1;
        // The published clip has its 17 baked gesture frames replaced by adjacent clean frames.
        // One DOM marker now owns the entire gesture; avoid discontinuities between renderers.
        const point = gesturePoints[index];
        const active = overlay.querySelector('.ap-gesture-active');
        const node = active?.querySelector('.ap-gesture-active-point');
        const line = active?.querySelector('.ap-gesture-active-line');
        if (point && node && active?.getAttribute('data-step') === String(index)) {
          const fade =
            player.paused || reducedMotion.matches
              ? 1
              : Math.min(1, unit / 0.12, Math.max(0, (0.9 - unit) / 0.22));
          active.setAttribute('opacity', String(fade));
          const [x, y, x2 = x, y2 = y] = point;
          const amount = player.paused || reducedMotion.matches ? 0 : Math.min(1, unit / 0.3);
          const cx = x + (x2 - x) * amount,
            cy = y + (y2 - y) * amount;
          node.setAttribute('transform', 'translate(' + String(cx) + ' ' + String(cy) + ')');
          line?.setAttribute('x2', String(player.paused || reducedMotion.matches ? x2 : cx));
          line?.setAttribute('y2', String(player.paused || reducedMotion.matches ? y2 : cy));
        }
      }
      marker.style.transform = `translateX(${String(progress * width)}px)`;
    }
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      sync();
    }
    function tick() {
      sync();
      frame = player && !player.paused && !player.ended ? requestAnimationFrame(tick) : 0;
    }
    function start() {
      if (!frame) tick();
    }
    const resize = new ResizeObserver(() => {
      width = Math.max(0, track.clientWidth - marker.offsetWidth);
      sync();
    });
    resize.observe(track);
    player.addEventListener('play', start);
    player.addEventListener('pause', stop);
    player.addEventListener('ended', stop);
    player.addEventListener('seeking', sync);
    player.addEventListener('timeupdate', sync);
    player.addEventListener('loadedmetadata', sync);
    start();
    return () => {
      stop();
      resize.disconnect();
      player.removeEventListener('play', start);
      player.removeEventListener('pause', stop);
      player.removeEventListener('ended', stop);
      player.removeEventListener('seeking', sync);
      player.removeEventListener('timeupdate', sync);
      player.removeEventListener('loadedmetadata', sync);
    };
  }, []);

  useLayoutEffect(() => {
    const list = rows.current;
    if (!playing || !list) return;
    function wheel(event: WheelEvent) {
      if (event.ctrlKey) return;
      event.preventDefault();
      const unit =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? 16
          : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? window.innerHeight
            : 1;
      window.scrollBy({ top: event.deltaY * unit, behavior: 'instant' });
    }
    list.addEventListener('wheel', wheel, { passive: false });
    return () => {
      list.removeEventListener('wheel', wheel);
    };
  }, [playing]);

  useLayoutEffect(() => {
    const list = rows.current;
    const active = list?.children[step];
    if (list && active instanceof HTMLElement) {
      const bottom = active.offsetTop + active.offsetHeight;
      if (bottom > list.scrollTop + list.clientHeight || active.offsetTop < list.scrollTop) {
        const glide =
          !video.current?.paused &&
          Math.abs(previousStep.current - step) === 1 &&
          !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        list.scrollTo({
          top: Math.max(0, bottom - list.clientHeight),
          behavior: glide ? 'smooth' : 'instant',
        });
      }
    }
    previousStep.current = step;
  }, [step]);

  useLayoutEffect(() => {
    const section = photoSection.current;
    if (!finished || !section) return;
    let timer = 0;
    let frame = 0;
    let scrolling = false;
    let cancelled = false;
    function detach() {
      window.removeEventListener('wheel', cancel, true);
      window.removeEventListener('pointerdown', cancel, true);
      window.removeEventListener('touchstart', cancel, true);
      window.removeEventListener('keydown', cancel, true);
      window.removeEventListener('scroll', cancelWaiting);
    }
    function cancel() {
      cancelled = true;
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      if (scrolling) window.scrollTo({ top: window.scrollY, behavior: 'instant' });
      scrolling = false;
      detach();
    }
    function cancelWaiting() {
      if (!scrolling) cancel();
    }
    function arrive() {
      scrolling = false;
      timer = window.setTimeout(() => {
        if (!cancelled) setPhotoAfter(true);
        detach();
      }, 900);
    }
    function start() {
      if (cancelled || !section) return;
      window.removeEventListener('scroll', cancelWaiting);
      setPhotoAfter(false);
      scrolling = true;
      const targetElement = window.matchMedia('(width < 1101px)').matches
        ? (section.querySelector('.ap-desktop-viewer') ?? section)
        : section;
      const rect = targetElement.getBoundingClientRect();
      const page = document.scrollingElement;
      const max = Math.max(0, (page?.scrollHeight ?? 0) - window.innerHeight);
      const offset =
        rect.height < window.innerHeight ? (rect.height - window.innerHeight) / 2 : -16;
      const target = Math.max(0, Math.min(max, window.scrollY + rect.top + offset));
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: target, behavior: reduced ? 'instant' : 'smooth' });
      const started = performance.now();
      function checkArrival() {
        if (cancelled) return;
        if (Math.abs(window.scrollY - target) <= 2) {
          arrive();
        } else if (performance.now() - started < 2500) {
          frame = requestAnimationFrame(checkArrival);
        } else {
          cancel();
        }
      }
      frame = requestAnimationFrame(checkArrival);
    }
    window.addEventListener('wheel', cancel, { capture: true, passive: true });
    window.addEventListener('pointerdown', cancel, true);
    window.addEventListener('touchstart', cancel, { capture: true, passive: true });
    window.addEventListener('keydown', cancel, true);
    window.addEventListener('scroll', cancelWaiting, { passive: true });
    timer = window.setTimeout(start, 1100);
    return cancel;
  }, [finished]);

  function toggle() {
    const player = video.current;
    if (!player) return;
    if (player.paused) {
      if (player.ended) player.currentTime = 0;
      void player.play();
    } else player.pause();
  }
  function updatePlaying(event: SyntheticEvent<HTMLVideoElement>) {
    const player = event.currentTarget;
    if (event.type === 'play') {
      naturalEnd.current = true;
      setFinished(false);
    } else if (event.type === 'ended') {
      setFinished(naturalEnd.current);
      naturalEnd.current = false;
    } else if (!player.ended) {
      naturalEnd.current = false;
    }
    setPlaying(!player.paused);
  }
  function updateSeeking(event: SyntheticEvent<HTMLVideoElement>) {
    setFinished(false);
    if (
      event.currentTarget.currentTime >= event.currentTarget.duration ||
      event.currentTarget.paused
    )
      naturalEnd.current = false;
  }
  function scrub(event: ReactPointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    const player = video.current;
    const track = event.currentTarget.getBoundingClientRect();
    if (!player || !Number.isFinite(player.duration)) return;
    const progress = Math.max(
      0,
      Math.min(
        1,
        (event.clientX - track.left) /
          Math.max(1, track.width - (playhead.current?.offsetWidth ?? 0)),
      ),
    );
    player.currentTime = progress * player.duration;
  }
  function grab(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary || drag.current || !video.current) return;
    event.preventDefault();
    drag.current = { id: event.pointerId, resume: !video.current.paused };
    event.currentTarget.dataset.dragging = '';
    event.currentTarget.setPointerCapture(event.pointerId);
    video.current.pause();
    scrub(event);
  }
  function release(event: ReactPointerEvent<HTMLDivElement>) {
    const active = drag.current;
    if (active?.id !== event.pointerId) return;
    if (event.type === 'pointerup') scrub(event);
    drag.current = null;
    delete event.currentTarget.dataset.dragging;
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    const player = video.current;
    if (active.resume && player && player.currentTime < player.duration) void player.play();
  }
  function seekWithKey(event: ReactKeyboardEvent<HTMLSpanElement>) {
    const player = video.current;
    if (!player || !Number.isFinite(player.duration)) return;
    const t = player.currentTime;
    const destinations: Partial<Record<string, number>> = {
      ArrowRight: t + 0.25,
      ArrowUp: t + 0.25,
      ArrowLeft: t - 0.25,
      ArrowDown: t - 0.25,
      Home: 0,
      End: player.duration,
    };
    const to = destinations[event.key];
    if (to === undefined) return;
    event.preventDefault();
    player.currentTime = Math.max(0, Math.min(player.duration, to));
  }
  function highlightRow(event: ReactPointerEvent<HTMLOListElement>) {
    if (event.pointerType === 'touch' || !(event.target instanceof Element)) return;
    const row = event.target.closest<HTMLButtonElement>('button.macro-step-row');
    if (row) setHoveredRow(Number(row.value));
  }
  function leaveRows() {
    setHoveredRow(null);
  }
  function selectGap(event: MouseEvent<HTMLOListElement>) {
    if (event.target !== event.currentTarget || hoveredRow === null) return;
    const row = rows.current?.children[hoveredRow]?.querySelector('button');
    const bounds = row?.getBoundingClientRect();
    if (row && bounds && event.clientX >= bounds.left && event.clientX < bounds.right) row.click();
  }
  function selectTimelineAction(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail === 0) selectAction(event);
  }
  function selectAction(event: MouseEvent<HTMLButtonElement>) {
    if (!video.current) return;
    video.current.currentTime = Number(event.currentTarget.value);
  }
  const intro = (
    <div className="bz-copy">
      <header className="bz-brand">
        <h2>
          <img src={logo} alt="" width="256" height="256" />
          Apricot
        </h2>
        <PixelTagList items={tags} tone="orange" />
      </header>
      <div className="bz-lead">
        <h3>Автоматизация Android-приложения.</h3>
        <SectionDivider />
        <p>
          Apricot записывает действия пользователя в Meitu и <em>превращает их в макросы</em>,
          которые можно воспроизводить на всей серии фотографий.
        </p>
        <a
          href="https://github.com/Disketaa/Apricot"
          target="_blank"
          rel="noopener noreferrer"
          className="bz-link pixel-corner-mask-1 motion-color"
        >
          <Icon name="Github" />
          Репозиторий
        </a>
      </div>
    </div>
  );

  const player = (
    <button
      type="button"
      className="ap-player"
      aria-label={playing ? 'Пауза видео' : 'Воспроизвести видео'}
      onClick={toggle}
    >
      <video
        ref={video}
        className="pixel-corner-mask-1"
        src={editorClip}
        width={620}
        height={1336}
        muted
        playsInline
        preload="metadata"
        aria-label="Демонстрация сценария «Молочный тон» в Meitu без звука"
        onPlay={updatePlaying}
        onPause={updatePlaying}
        onEnded={updatePlaying}
        onSeeking={updateSeeking}
      />
      <GestureOverlay step={step} playing={playing} overlayRef={gestureOverlay} />
    </button>
  );

  const studio = (
    <figure
      className="ap-scenario meitu-scenario-editor pixel-corner-mask-1"
      ref={scenario}
      data-finished={finished || undefined}
    >
      <div className="ap-scenario-title">
        <span className="ap-native-tool" aria-hidden="true">
          <StudioGlyph name="ArrowLeft" />К сценариям
        </span>
        <span className="meitu-scenario-icon">
          <StudioGlyph name="Aperture" />
        </span>
        <strong>Молочный тон</strong>
        <small>14 действий · 374 × 805</small>
        <span className="ap-native-toolbar" aria-hidden="true">
          <span className="ap-native-tool">
            <StudioGlyph name="Palette" />
            Оформление
          </span>
          <span className="ap-native-tool">
            <StudioGlyph name="Pencil" />
            Переименовать
          </span>
          <span className="ap-native-tool">
            <StudioGlyph name="X" />
          </span>
        </span>
      </div>
      <div className="ap-scenario-grid">
        <div className="ap-scenario-script meitu-scenario-panel">
          <ol
            ref={rows}
            aria-label="Шаги сценария"
            data-playing={playing || undefined}
            onPointerOver={highlightRow}
            onPointerLeave={leaveRows}
            onClick={selectGap}
          >
            {steps.map((label, i) => (
              <li key={label}>
                <button
                  type="button"
                  value={i}
                  onClick={selectAction}
                  aria-current={i === step ? 'step' : undefined}
                  className="macro-step-row"
                  data-hovered={hoveredRow === i || undefined}
                  data-playback-state={i === step ? 'active' : i < step ? 'done' : undefined}
                >
                  <StudioKnob seconds={i === 0 ? 2 : i === 1 ? 10 : 0} />
                  <span className="ap-scenario-text">
                    <strong>{label}</strong>
                    <small>{gestures[i]}</small>
                  </span>
                  <span className="ap-row-progress" aria-hidden="true" />
                  <span className="ap-row-options" aria-hidden="true">
                    <span>{i < 2 ? 'Задержка' : 'Сразу'}</span>
                    <StudioGlyph name="Info" />
                    <StudioGlyph name="Pencil" />
                    <StudioGlyph name="X" />
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <div
            className="ap-scenario-rule macro-timeline"
            onPointerDown={grab}
            onPointerMove={scrub}
            onPointerUp={release}
            onPointerCancel={release}
            onLostPointerCapture={release}
            role="group"
            aria-label="Таймлайн сценария"
          >
            <div className="ap-scenario-ticks" aria-hidden="true">
              {[0, 2, 4, 6, 8, 10, 12].map((t) => (
                <span key={t}>{t}с</span>
              ))}
            </div>
            {steps.map((label, i) => (
              <button
                type="button"
                key={label}
                value={i}
                aria-label={label}
                aria-pressed={i === step}
                onClick={selectTimelineAction}
              >
                <span className="macro-timeline__diamond" />
              </button>
            ))}
            <span
              className="macro-timeline__playhead"
              role="slider"
              tabIndex={0}
              aria-label="Позиция сценария, секунды"
              aria-valuemin={0}
              aria-valuemax={steps.length}
              aria-valuenow={0}
              data-paused={!playing || undefined}
              ref={playhead}
              onKeyDown={seekWithKey}
            />
          </div>
        </div>
        <div className="ap-scenario-editor meitu-scenario-panel">
          <button type="button" className="ap-scenario-toggle" onClick={toggle}>
            {playing ? 'Пауза' : 'Запустить сценарий'}
          </button>
          {player}
        </div>
      </div>
      <div className="ap-scenario-finished" aria-hidden={!finished}>
        <div>
          <strong>+1</strong>
          <span>21,3 с / фото</span>
          <small>в среднем в тесте</small>
        </div>
      </div>
      <figcaption className="ap-scenario-caption">
        <span>Интерактивное демо Apricot · запись экрана Meitu</span>
        <span className="ap-scenario-transport uq-controls">
          <CasePlayButton
            playing={playing}
            label={playing ? 'Пауза сценария' : 'Воспроизвести сценарий'}
            onClick={toggle}
          />
        </span>
      </figcaption>
    </figure>
  );

  return (
    <>
      <div className="bz-background ap-background" aria-hidden="true" ref={background} />
      <article className="ap-story" aria-label="Кейс Apricot">
        <div className="ap-pair">
          {intro}
          {studio}
        </div>
        <SectionDivider label="До и после" />
        <div className="ap-pair ap-process" ref={photoSection}>
          <PhotoViewer mode={photoAfter} onModeChange={setPhotoAfter} />
          <div>
            <h3>Результат макроса.</h3>
            <>
              <p>
                <em>«Молочный тон»</em> за <em>14 действий</em>.<br />
                Сравните оригинал и результат обработки.
              </p>
              <SectionDivider />
              <ul className="ap-benefits">
                {automationBenefits.map((benefit) => (
                  <li key={benefit}>
                    <StudioGlyph name="Check" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
              <SectionDivider />
              <figure className="ap-test-metrics" ref={metricsRef}>
                <figcaption aria-description="Один реальный тест очереди шаблонов Apricot 0.2.2">
                  Пакетная обработка
                </figcaption>
                <dl className="activity-metrics">
                  <div className="activity-metric ap-metric-confirmed pixel-corner-mask-1">
                    <dt>
                      <StudioGlyph name="Check" />
                      Обработано без потерь
                    </dt>
                    <dd
                      className="activity-metric-value"
                      aria-description="3 успешных восстановления, 0 неподтверждённых экспортов и 0 итоговых ошибок"
                    >
                      <AnimatedCount value={210} />
                    </dd>
                    <dd className="ap-metric-row">
                      <span className="ap-metric-track" aria-hidden="true">
                        <span className="ap-metric-fill" />
                      </span>
                      <span className="ap-metric-rate">из 210</span>
                    </dd>
                  </div>
                  {batchMetrics.map(({ label, icon, value, detail, manual }) => (
                    <div
                      className="activity-metric ap-metric-time pixel-corner-mask-1"
                      key={label}
                      data-manual={manual || undefined}
                    >
                      <dt>
                        <StudioGlyph name={icon} />
                        {label}
                      </dt>
                      <dd className="activity-metric-value" aria-description={detail}>
                        <AnimatedCount
                          value={value}
                          format="minutes"
                          prefix={manual ? 'до ' : ''}
                        />
                      </dd>
                      <dd className="ap-metric-row">
                        <span className="ap-metric-track" aria-hidden="true">
                          <span className="ap-metric-fill" />
                        </span>
                        <span className="ap-metric-rate">
                          {manual ? (
                            <>
                              <AnimatedCount value={30} />
                              <span>–</span>
                              <AnimatedCount value={40} />
                            </>
                          ) : (
                            <AnimatedCount value={213} format="tenths" />
                          )}
                          {' с/фото'}
                        </span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </figure>
            </>
          </div>
        </div>
      </article>
    </>
  );
}
