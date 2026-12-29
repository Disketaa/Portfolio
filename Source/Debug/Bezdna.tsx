import { lazy, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { ChangeEvent, CSSProperties } from 'react';
import { SectionDivider } from '../Components/SectionDivider.tsx';
import { PixelTagList } from '../Components/PixelTags.tsx';
import type { CoverProps, CoverTheme } from './BezdnaArtwork.ts';
import { DiveArrows } from './DiveArrows.tsx';
import { getIconMaskStyle } from '../Components/IconAssets.ts';
import { useFullBleedLayer } from '../Components/UseFullBleedLayer.ts';
import { observeStepMotion } from '../Components/StepMotion.ts';
import type { Project } from '../Content/Portfolio.ts';
import { bezdna as copy } from '../Content/Bezdna.ts';
import heart from '../Assets/Bezdna/Heart.svg';
import logo from '../Assets/Bezdna/Logo.png';
import './Bezdna.css';

const defaults = {
  fromCover: true,
  paper: copy.background,
  download: '#5b5ebe',
  repo: '#8972bb',
  accent: '#8972bb',
};
const colorFields = [
  { key: 'paper', label: 'Фон кейса' },
  { key: 'download', label: 'Скачать' },
  { key: 'repo', label: 'Репо' },
  { key: 'accent', label: 'Теги' },
] as const;
const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
function readColor(key: (typeof colorFields)[number]['key']) {
  const value = params.get(key) ?? '';
  return /^#[a-f0-9]{6}$/i.test(value) ? value : defaults[key];
}
let settings = {
  fromCover: params.get('cover') !== 'off',
  paper: readColor('paper'),
  download: readColor('download'),
  repo: readColor('repo'),
  accent: readColor('accent'),
};
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
const snapshot = () => settings;
function update(next: typeof settings) {
  if (
    next.fromCover === settings.fromCover &&
    colorFields.every(({ key }) => next[key] === settings[key])
  )
    return;
  settings = next;
  const url = new URL(location.href);
  if (settings.fromCover) url.searchParams.delete('cover');
  else url.searchParams.set('cover', 'off');
  colorFields.forEach(({ key }) => {
    url.searchParams.set(key, settings[key]);
  });
  history.replaceState(history.state, '', url);
  listeners.forEach((listener) => {
    listener();
  });
}
export function BezdnaPanel() {
  const colors = useSyncExternalStore(subscribe, snapshot);
  function changeColor(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.currentTarget;
    const field = colorFields.find(({ key }) => key === name);
    if (field) update({ ...colors, [field.key]: value });
  }
  function toggleCover() {
    update({ ...colors, fromCover: !colors.fromCover });
  }
  function toggleBackground() {
    update({ ...colors, paper: colors.paper === copy.lavender ? copy.background : copy.lavender });
  }
  function resetColors() {
    update(defaults);
  }
  return (
    <div className="debug-playground-controls">
      <label className="debug-playground-actions">
        <input type="checkbox" role="switch" checked={colors.fromCover} onChange={toggleCover} />
        Цвета обложки
      </label>
      {!colors.fromCover && (
        <>
          <label className="debug-playground-actions">
            <input
              type="checkbox"
              role="switch"
              checked={colors.paper === copy.lavender}
              onChange={toggleBackground}
            />
            Светлая лаванда
          </label>
          {colorFields.map(({ key, label }) => (
            <label key={key} className="debug-playground-actions">
              <input
                type="color"
                name={key}
                aria-label={label}
                value={colors[key]}
                onChange={changeColor}
              />
              <span>{label}</span>
              <output>{colors[key]}</output>
            </label>
          ))}
        </>
      )}
      <div className="debug-playground-actions">
        <button type="button" onClick={resetColors}>
          Сброс
        </button>
        <a href="#bezdna">К кейсу ↓</a>
      </div>
    </div>
  );
}

const Player = lazy(() => import('./BezdnaPlayer.tsx'));

function Media({ onCover }: CoverProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        setNear(true);
      },
      { rootMargin: '480px' },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);
  return (
    <div ref={frame} className="bz-media pixel-corner-mask-1">
      {near && (
        <Suspense fallback={null}>
          <Player onCover={onCover} />
        </Suspense>
      )}
    </div>
  );
}

function CopyText({ text }: { text: readonly (string | { strong: string })[] }) {
  return (
    <p>
      {text.map((part, i) =>
        part === '\n' ? (
          <br key={i} />
        ) : typeof part === 'string' ? (
          part
        ) : (
          <strong key={part.strong}>{part.strong}</strong>
        ),
      )}
    </p>
  );
}

function useDiveMotion() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    return observeStepMotion(element, (_, running) => {
      element.toggleAttribute('data-running', running);
    });
  }, []);
  return ref;
}

const bars = [3, 5, 9, 6, 3, 7, 11, 8, 4, 6, 3].map((height) => ({
  height: String(height * 8) + '%',
}));

const directionIcons = new Map(
  copy.directions.map(({ icon }) => [icon, { maskImage: 'url(' + JSON.stringify(icon) + ')' }]),
);
type DiveColors = Record<(typeof copy.directions)[number]['colorKey'], CSSProperties>;

function Dive({ colors, cover }: { colors: DiveColors; cover: CoverTheme | undefined }) {
  const graph = useDiveMotion();
  const head = useDiveMotion();
  return (
    <div className="bz-dive">
      <SectionDivider label="Рекомендации" />
      <div className="bz-dive-head" ref={head}>
        <h3>
          Как работает <span>Дайв</span>
        </h3>
        <CopyText text={copy.dive} />
      </div>
      <div
        className="bz-graph"
        ref={graph}
        role="group"
        aria-label="От выбранного трека до следующего"
      >
        <DiveArrows />
        <div className="bz-seed" data-step="seed">
          <img className="pixel-corner-mask-1" src={cover?.image ?? logo} alt="" decoding="async" />
          <h4>{cover?.title ?? 'Выбранный трек'}</h4>
        </div>
        <ul className="bz-paths" aria-label="Где Дайв ищет музыку">
          {copy.directions.map(({ title, icon, colorKey }) => (
            <li
              className="pixel-corner-mask-1"
              key={title}
              style={colors[colorKey]}
              data-step="route"
            >
              <span className="pixel-icon" style={directionIcons.get(icon)} aria-hidden="true" />
              <span className="bz-card-label">{title}</span>
            </li>
          ))}
        </ul>
        <div className="bz-filter pixel-corner-mask-1" data-step="filter">
          <h4>
            <span className="bz-funnel" aria-hidden="true" />
            <span className="bz-card-label">Отбор</span>
          </h4>
          <p>{copy.selection}</p>
        </div>
        <div className="bz-queue pixel-corner-mask-1" data-step="queue">
          <div className="bz-bars" aria-hidden="true">
            {bars.map((style, i) => (
              <i key={i} style={style} />
            ))}
          </div>
          <h4 className="bz-card-label">Следующий трек</h4>
          <span className="mono bz-card-label">В очереди</span>
        </div>
        <div className="bz-feedback" data-step="feedback">
          <img src={heart} alt="" width="20" height="20" />
          <span className="bz-card-label">{copy.feedback}</span>
        </div>
      </div>
    </div>
  );
}

function relativeLuminance(color: string) {
  return [1, 3, 5].reduce((sum, start, i) => {
    const value = Number.parseInt(color.slice(start, start + 2), 16) / 255;
    return (
      sum +
      (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4) *
        ([0.2126, 0.7152, 0.0722][i] ?? 0)
    );
  }, 0);
}

export default function Bezdna({ project }: { project: Project }) {
  const colors = useSyncExternalStore(subscribe, snapshot);
  const [cover, setCover] = useState<CoverTheme>();
  const { fromCover } = colors;
  const accent = fromCover ? (cover?.accent ?? copy.background) : colors.accent;
  const paper = fromCover ? '#0e0f18' : colors.paper;
  const download = fromCover ? accent : colors.download;
  const repo = fromCover ? 'color-mix(in srgb, ' + accent + ' 74%, #f4f1fc)' : colors.repo;
  const wash = useMemo(() => ({ backgroundImage: cover?.wash }), [cover]);
  const colorStyles = useMemo(
    () => ({
      download: { '--color-tag-tone': download } as CSSProperties,
      repo: { '--color-tag-tone': repo } as CSSProperties,
      blend: {
        '--color-tag-tone': 'color-mix(in srgb, ' + download + ' 50%, ' + repo + ')',
      } as CSSProperties,
    }),
    [download, repo],
  );
  const background = useFullBleedLayer(project.id);
  const luminance = relativeLuminance(paper);
  const darkAccent = relativeLuminance(accent) < 0.3;
  const chapterStyle = useMemo(
    () =>
      ({
        backgroundColor: paper,
        '--color-foreground': fromCover ? '#f4f1fc' : luminance < 0.18 ? 'white' : '#0e0f18',
        '--color-accent': fromCover ? accent : 'currentcolor',
        '--color-tag-tone': accent,
      }) as CSSProperties,
    [paper, luminance, accent, fromCover],
  );
  return (
    <section
      id={project.id}
      className="chapter bz chapter-paper"
      data-cover={fromCover || undefined}
      data-dark-accent={darkAccent || undefined}
      style={chapterStyle}
    >
      <div ref={background} className="bz-background" aria-hidden="true">
        {fromCover && cover && <div className="bz-wash" key={cover.accent} style={wash} />}
      </div>
      <span className="serial mono">DK / РАЗДЕЛ {project.number}</span>
      <SectionDivider label={project.category} />
      <div className="bz-grid">
        <div className="bz-copy">
          <header className="bz-brand">
            <h2>
              <img src={logo} alt="" width="256" height="256" />
              {project.title}
            </h2>
            <PixelTagList items={copy.tags} />
          </header>
          <div className="bz-lead">
            <h3>{copy.lead}</h3>
            <SectionDivider />
            <CopyText text={copy.intro} />
            <div className="bz-links">
              {copy.links.map(({ label, href, icon, colorKey }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bz-link pixel-corner-mask-1 motion-color"
                  style={colorStyles[colorKey]}
                >
                  <span className="pixel-icon" aria-hidden="true" style={getIconMaskStyle(icon)} />
                  {label}
                </a>
              ))}
            </div>
          </div>
        </div>
        <Media onCover={setCover} />
        <Dive colors={colorStyles} cover={cover} />
      </div>
    </section>
  );
}
