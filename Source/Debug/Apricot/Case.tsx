import { useLayoutEffect, useRef, useState } from 'react';
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent,
  PointerEvent as ReactPointerEvent,
  SyntheticEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { getIconMaskStyle } from '../../Components/IconAssets.ts';
import { CasePlayButton } from '../../Components/CasePlayer.tsx';
import { PixelTagList } from '../../Components/PixelTags.tsx';
import { SectionDivider } from '../../Components/SectionDivider.tsx';
import { useFullBleedLayer } from '../../Components/UseFullBleedLayer.ts';
import logo from './Logo.png';
// Sadiq Abdulmalik, https://unsplash.com/photos/lCfzSuBiAy8
import portrait from './Portrait.jpg';
import result from './Result.jpg';
import recording from './Scenario.mp4';
import editorClip from './MeituEditor.mp4';
import { StudioKnob } from './StudioKnob.tsx';
import studioIcons from './StudioIcons.svg';
import './Case.css';

const variants = [
  { id: 'timeline', title: 'Таймлайн' },
  { id: 'prints', title: 'Отпечатки' },
  { id: 'focus', title: 'Видоискатель' },
] as const;
type Variant = (typeof variants)[number]['id'];
const tags = [
  { label: 'Rust', icon: 'Gear' },
  { label: 'Tauri 2', icon: 'Desktop' },
  { label: 'React', icon: 'Interface' },
  { label: 'TypeScript', icon: 'Code' },
];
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
const gestures = [
  'Клик · X 343 · Y 738',
  'Клик · X 157 · Y 736',
  'Свайп · X 38 Y 589 → X 301 Y 592 · 300 мс',
  'Клик · X 55 · Y 589',
  'Свайп · X 122 Y 540 → X 348 Y 543 · 300 мс',
  'Клик · X 195 · Y 588',
  'Свайп · X 155 Y 544 → X 192 Y 543 · 300 мс',
  'Клик · X 265 · Y 587',
  'Свайп · X 173 Y 545 → X 352 Y 542 · 300 мс',
  'Клик · X 224 · Y 584',
  'Свайп · X 89 Y 543 → X 351 Y 543 · 300 мс',
  'Клик · X 335 · Y 588',
  'Свайп · X 155 Y 545 → X 198 Y 545 · 300 мс',
  'Клик · X 354 · Y 773',
] as const;
const number = (value: number) => String(value).padStart(2, '0');

function Icon({ name }: { name: string }) {
  return <span className="pixel-icon" style={getIconMaskStyle(name)} aria-hidden="true" />;
}

function StudioGlyph({
  name,
}: {
  name: 'ArrowLeft' | 'Aperture' | 'Palette' | 'Pencil' | 'Info' | 'X';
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
function PhotoViewer({ desktop = false }: { desktop?: boolean }) {
  const area = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const [after, setAfter] = useState(true);
  const [percent, setPercent] = useState(100);
  const zoom = useRef<(factor: number) => void>(() => undefined);
  useLayoutEffect(() => {
    const el = area.current,
      image = layer.current;
    if (!el || !image) return;
    let x = 0,
      y = 0,
      z = 1;
    const points = new Map<number, PointerEvent>();
    function gesture(fallback: PointerEvent) {
      const [a = fallback, b = a] = Array.from(points.values());
      return {
        cx: (a.clientX + b.clientX) / 2,
        cy: (a.clientY + b.clientY) / 2,
        d: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
      };
    }
    const apply = (factor: number, dx = 0, dy = 0, px = 0, py = 0) => {
      const next = Math.max(1, Math.min(5, z * factor));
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
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || points.size >= 2) return;
      el.setPointerCapture(e.pointerId);
      points.set(e.pointerId, e);
    };
    const up = (e: PointerEvent) => {
      points.delete(e.pointerId);
    };
    const move = (e: PointerEvent) => {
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
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      resize.disconnect();
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('lostpointercapture', up);
      el.removeEventListener('wheel', wheel);
    };
  }, []);
  function scale(e: MouseEvent<HTMLButtonElement>) {
    zoom.current(Number(e.currentTarget.value));
  }
  function reset() {
    zoom.current(0);
  }
  function compare(e: MouseEvent<HTMLButtonElement>) {
    setAfter(e.currentTarget.value === 'after');
  }
  return (
    <div className="ap-studio">
      <div className={desktop ? 'ap-viewer ap-desktop-viewer pixel-corner-mask-1' : 'ap-viewer'}>
        <div className="ap-cap mono">
          {!desktop && <img src={logo} alt="" width="24" height="24" />}
          Молочный тон
          {desktop && (
            <span className="ap-window-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          )}
        </div>
        <div className="ap-photo" ref={area} onDoubleClick={reset}>
          <div ref={layer}>
            <img src={portrait} draggable={false} alt="Портрет в солнечных очках" />
            <img src={result} draggable={false} alt="" data-before={!after || undefined} />
          </div>
        </div>
        <div className={desktop ? 'ap-viewer-tools' : undefined}>
          <div className="ap-zoom mono">
            <button
              type="button"
              aria-label="Уменьшить"
              value="0.8"
              disabled={percent === 100}
              onClick={scale}
            >
              −
            </button>
            <button
              type="button"
              aria-label="Сбросить масштаб"
              title="Вписать фото"
              onClick={reset}
            >
              {desktop && <Icon name="ExitFullscreen" />}
              {percent}%
            </button>
            <button
              type="button"
              aria-label="Приблизить"
              value="1.25"
              disabled={percent === 500}
              onClick={scale}
            >
              +
            </button>
          </div>
          <div className="ap-compare">
            <button type="button" value="before" aria-pressed={!after} onClick={compare}>
              До
            </button>
            <button type="button" value="after" aria-pressed={after} onClick={compare}>
              После
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
function Demo({ chapter, variant }: { chapter: HTMLElement; variant: Variant }) {
  const background = useFullBleedLayer();
  const video = useRef<HTMLVideoElement>(null);
  const playhead = useRef<HTMLSpanElement>(null);
  const actionLabel = useRef<HTMLElement>(null);
  const rows = useRef<HTMLOListElement>(null);
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState(false);
  const naturalEnd = useRef(false);
  const hybrid = variant === 'timeline';
  const previousStep = useRef(step);
  const currentStep = useRef(step);
  const drag = useRef<{ id: number; resume: boolean } | null>(null);

  useLayoutEffect(() => {
    const player = video.current;
    const marker = playhead.current;
    const track = marker?.parentElement;
    if (!player || !marker || !track) return;
    let width = 0;
    let frame = 0;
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
    const label = actionLabel.current;
    if (previousStep.current === step) return;
    previousStep.current = step;
    if (!label) return;
    label.setAttribute('data-peak', '');
    const timer = window.setTimeout(() => {
      label.removeAttribute('data-peak');
    }, 120);
    return () => {
      window.clearTimeout(timer);
      label.removeAttribute('data-peak');
    };
  }, [step]);

  useLayoutEffect(() => {
    chapter.classList.add('chapter-paper', 'bz', 'ap-case', 'ap-' + variant);
    chapter.scrollIntoView({ block: 'start', behavior: 'instant' });
    return () => {
      chapter.classList.remove('chapter-paper', 'bz', 'ap-case', 'ap-' + variant);
    };
  }, [chapter, variant]);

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
        <h3>Один сценарий на всю съёмку.</h3>
        <SectionDivider />
        <p>
          Обрабатываю один портрет в Meitu. Apricot записывает <strong>клики и свайпы</strong>, а
          затем повторяет их на каждом снимке серии.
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
        src={hybrid ? editorClip : recording}
        width={hybrid ? 620 : 1024}
        height={hybrid ? 1336 : 832}
        muted
        playsInline
        preload="metadata"
        aria-label="Демонстрация сценария «Молочный тон» в Meitu без звука"
        onPlay={updatePlaying}
        onPause={updatePlaying}
        onEnded={updatePlaying}
        onSeeking={updateSeeking}
      />
    </button>
  );

  const studio = hybrid && (
    <figure
      className="ap-scenario meitu-scenario-editor pixel-corner-mask-1"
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
                title={label}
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
  const sequence = (
    <div className="ap-sequence">
      <div className="ap-status mono uq-controls">
        <CasePlayButton
          playing={playing}
          label={playing ? 'Пауза' : 'Воспроизвести'}
          onClick={toggle}
        />
        <span>Молочный тон</span>
        <b ref={actionLabel} className="case-peak-label">
          {steps[step]}
        </b>
        <span>{number(step + 1)} / 14</span>
      </div>
      <div className="ap-actions" role="group" aria-label="Действия сценария">
        {steps.map((label, i) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            title={label}
            aria-pressed={step === i}
            data-done={step > i || undefined}
            value={i}
            onClick={selectAction}
          />
        ))}
        <span className="ap-playhead" aria-hidden="true" ref={playhead} />
      </div>
    </div>
  );

  return (
    <>
      <div className="bz-background ap-background" aria-hidden="true" ref={background} />
      <article className="ap-story" aria-label="Кейс Apricot">
        <div className="ap-pair">
          {intro}
          {variant === 'timeline' ? studio : <PhotoViewer />}
        </div>
        <SectionDivider label={variant === 'timeline' ? 'До и после' : 'Сценарии'} />
        <div className="ap-pair ap-process">
          {variant === 'timeline' ? <PhotoViewer desktop /> : player}
          <div>
            <h3>«Молочный тон» за 14 действий.</h3>
            {variant === 'timeline' ? (
              <p>
                Приблизьте портрет и перетащите кадр. Переключайте «До» и «После», чтобы сравнить
                тон кожи и детали в тенях.
              </p>
            ) : (
              <>
                <p>
                  Выберите шаг на шкале, чтобы увидеть, куда нажимает Apricot и как меняет силу
                  ретуши в Meitu.
                </p>
                {sequence}
              </>
            )}
          </div>
        </div>
      </article>
    </>
  );
}

export function ApricotPanel({ onShow }: { onShow: () => void }) {
  const [variant, setVariant] = useState<Variant>(() => {
    const value = new URLSearchParams(location.search).get('apricot');
    return variants.find(({ id }) => id === value)?.id ?? 'timeline';
  });
  const chapter = document.getElementById('apricot');
  function choose(event: MouseEvent<HTMLButtonElement>) {
    const id = variants.find((item) => item.id === event.currentTarget.value)?.id;
    if (!id) return;
    const url = new URL(location.href);
    url.searchParams.set('apricot', id);
    url.hash = 'apricot';
    history.replaceState(history.state, '', url);
    setVariant(id);
    chapter?.scrollIntoView({ behavior: 'instant' });
    onShow();
  }
  return (
    <div className="debug-playground-controls">
      {variants.map(({ id, title }, i) => (
        <button key={id} type="button" aria-pressed={variant === id} onClick={choose} value={id}>
          {number(i + 1)} / {title}
          {variant === id ? ' ✓' : ''}
        </button>
      ))}
      {chapter && createPortal(<Demo chapter={chapter} variant={variant} />, chapter, variant)}
    </div>
  );
}
