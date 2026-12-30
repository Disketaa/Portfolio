import { useLayoutEffect, useRef, useState } from 'react';
import type { MouseEvent, SyntheticEvent } from 'react';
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
  'Сила ретуши',
  'Образы',
  'Сила образа',
  'Консилер',
  'Сила консилера',
  'Текстура',
  'Сила текстуры',
  'Фильтры',
  'Молочный тон',
  'Применить',
];
const number = (value: number) => String(value).padStart(2, '0');

function Icon({ name }: { name: string }) {
  return <span className="pixel-icon" style={getIconMaskStyle(name)} aria-hidden="true" />;
}

function Phone() {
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
      const limit = (v: number, size: number) =>
        Math.sign(v) * Math.min(Math.abs(v), (size * (next - 1)) / 2);
      x = limit(((x - px) * next) / z + px + dx, el.clientWidth);
      y = limit(((y - py) * next) / z + py + dy, el.clientHeight);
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
      <div className="ap-phone">
        <div className="ap-cap mono">
          <img src={logo} alt="" width="24" height="24" />
          Молочный тон
        </div>
        <div className="ap-photo" ref={area} onDoubleClick={reset}>
          <div ref={layer}>
            <img src={portrait} draggable={false} alt="Портрет в солнечных очках" />
            <img src={result} draggable={false} alt="" data-before={!after || undefined} />
          </div>
        </div>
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
          <button type="button" aria-label="Сбросить масштаб" onClick={reset}>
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
  );
}
function Demo({ chapter, variant }: { chapter: HTMLElement; variant: Variant }) {
  const background = useFullBleedLayer();
  const video = useRef<HTMLVideoElement>(null);
  const playhead = useRef<HTMLSpanElement>(null);
  const actionLabel = useRef<HTMLElement>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const step = Math.min(steps.length - 1, Math.floor(time));
  const previousStep = useRef(step);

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
    const label = actionLabel.current;
    if (!label || previousStep.current === step) return;
    previousStep.current = step;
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
    if (player.paused) void player.play();
    else player.pause();
  }
  function updateTime(event: SyntheticEvent<HTMLVideoElement>) {
    setTime(event.currentTarget.currentTime);
  }
  function updatePlaying(event: SyntheticEvent<HTMLVideoElement>) {
    setPlaying(!event.currentTarget.paused);
  }
  function selectAction(event: MouseEvent<HTMLButtonElement>) {
    if (!video.current) return;
    video.current.currentTime = Number(event.currentTarget.value);
    setTime(video.current.currentTime);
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
        src={recording}
        width="1024"
        height="832"
        muted
        playsInline
        preload="metadata"
        aria-label="Демонстрация сценария «Молочный тон» в Meitu без звука"
        onTimeUpdate={updateTime}
        onPlay={updatePlaying}
        onPause={updatePlaying}
        onEnded={updatePlaying}
      />
    </button>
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
          {variant === 'timeline' ? (
            <div>
              {player}
              {sequence}
            </div>
          ) : (
            <Phone />
          )}
        </div>
        <SectionDivider label={variant === 'timeline' ? 'До и после' : 'Сценарии'} />
        <div className="ap-pair ap-process">
          {variant === 'timeline' ? <Phone /> : player}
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
