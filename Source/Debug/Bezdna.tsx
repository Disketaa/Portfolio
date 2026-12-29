import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import type { ChangeEvent, CSSProperties } from 'react';
import { SectionDivider } from '../Components/SectionDivider.tsx';
import { PixelTagList } from '../Components/PixelTags.tsx';
import { getTagToneStyle } from '../Components/TagTone.ts';
import { DiveArrows } from './DiveArrows.tsx';
import { getIconMaskStyle } from '../Components/IconAssets.ts';
import { CasePlayer } from '../Components/CasePlayer.tsx';
import { useFullBleedLayer } from '../Components/UseFullBleedLayer.ts';
import { observeStepMotion } from '../Components/StepMotion.ts';
import type { Project } from '../Content/Portfolio.ts';
import { bezdna as copy } from '../Content/Bezdna.ts';
import heart from '../Assets/Bezdna/Heart.svg';
import logo from '../Assets/Bezdna/Logo.png';
import './Bezdna.css';

const defaults = {
  paper: copy.background,
  download: '#5b5ebe',
  repo: '#8972bb',
  accent: '#8972bb',
};
const colorFields = [
  { key: 'paper', label: 'Фон кейса' },
  { key: 'download', label: 'Скачать' },
  { key: 'repo', label: 'Репо' },
  { key: 'accent', label: 'Теги и подложка' },
] as const;
const params = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
function readColor(key: keyof typeof defaults) {
  const value = params.get(key) ?? '';
  return /^#[a-f0-9]{6}$/i.test(value) ? value : defaults[key];
}
let settings = {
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
  if (colorFields.every(({ key }) => next[key] === settings[key])) return;
  settings = next;
  const url = new URL(location.href);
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
  function toggleBackground() {
    update({ ...colors, paper: colors.paper === copy.lavender ? copy.background : copy.lavender });
  }
  function resetColors() {
    update(defaults);
  }
  return (
    <div className="debug-playground-controls">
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
      <div className="debug-playground-actions">
        <button type="button" onClick={resetColors}>
          Сброс
        </button>
        <a href="#bezdna">К кейсу ↓</a>
      </div>
    </div>
  );
}

const bezdnaPlayerPalette = {
  '--color-background': '#0e0f18',
  '--color-foreground': '#f4f1fc',
  '--color-accent': '#cebafa',
  '--color-muted': '#a6a6bc',
} as CSSProperties;
const wellStyles = Array.from({ length: 10 }, (_, i) => ({
  width: String(100 * 0.79 ** i) + '%',
  top: String(71 - 71 * 0.79 ** i) + '%',
}));
function Media() {
  return (
    <div className="bz-media">
      {copy.media ? (
        <CasePlayer {...copy.media} label="Демонстрация Bezdna" palette={bezdnaPlayerPalette} />
      ) : (
        <div
          className="bz-poster pixel-corner-mask-1"
          role="img"
          aria-label="Дайв. Место для видео о Bezdna"
        >
          <div className="bz-well" aria-hidden="true">
            {wellStyles.map((style, i) => (
              <i key={i} style={style} />
            ))}
          </div>
          <span className="mono">Bezdna / Видео</span>
          <b>Дайв</b>
          <span className="mono">В подготовке</span>
        </div>
      )}
    </div>
  );
}

function CopyText({ text }: { text: readonly (string | { strong: string })[] }) {
  return (
    <p>
      {text.map((part) =>
        typeof part === 'string' ? part : <strong key={part.strong}>{part.strong}</strong>,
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

function Dive() {
  const graph = useDiveMotion();
  return (
    <div className="bz-dive">
      <SectionDivider label="Рекомендации" />
      <div className="bz-dive-head">
        <h3>Как работает Дайв</h3>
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
          <div className="bz-record" aria-hidden="true" />
          <h4>Ваш трек</h4>
        </div>
        <ul className="bz-paths" aria-label="Где Дайв ищет музыку">
          {copy.directions.map(({ title, icon, tone }) => (
            <li
              className="pixel-corner-mask-1"
              key={title}
              style={getTagToneStyle(tone)}
              data-step="route"
            >
              <span className="pixel-icon" style={getIconMaskStyle(icon)} aria-hidden="true" />
              {title}
            </li>
          ))}
        </ul>
        <div className="bz-filter pixel-corner-mask-1" data-step="filter">
          <h4>
            <span className="bz-funnel" aria-hidden="true" />
            Отбор
          </h4>
          <p>{copy.selection}</p>
        </div>
        <div className="bz-queue pixel-corner-mask-1" data-step="queue">
          <div className="bz-bars" aria-hidden="true">
            {bars.map((style, i) => (
              <i key={i} style={style} />
            ))}
          </div>
          <h4>Следующий трек</h4>
          <span className="mono">В очереди</span>
        </div>
        <div className="bz-feedback" data-step="feedback">
          <img src={heart} alt="" width="20" height="20" />
          {copy.feedback}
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
  const { paper, download, repo, accent } = useSyncExternalStore(subscribe, snapshot);
  const linkStyles = useMemo(
    () => ({
      download: { '--color-tag-tone': download } as CSSProperties,
      repo: { '--color-tag-tone': repo } as CSSProperties,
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
        color: luminance < 0.18 ? 'white' : '#0e0f18',
        '--color-tag-tone': accent,
      }) as CSSProperties,
    [paper, luminance, accent],
  );
  return (
    <section
      id={project.id}
      className="chapter bz chapter-paper"
      data-dark-accent={darkAccent || undefined}
      style={chapterStyle}
    >
      <div ref={background} className="bz-background" aria-hidden="true" />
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
            <h3>
              <span aria-hidden="true" className="bz-lead-marker">
                <span>{copy.lead}</span>
              </span>
              <span className="bz-lead-text">
                <span>{copy.lead}</span>
              </span>
            </h3>
            <p>{copy.intro}</p>
            <SectionDivider />
            <div className="bz-links">
              {copy.links.map(({ label, href, icon, colorKey }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bz-link pixel-corner-mask-1 motion-color"
                  style={linkStyles[colorKey]}
                >
                  <span className="pixel-icon" aria-hidden="true" style={getIconMaskStyle(icon)} />
                  {label}
                </a>
              ))}
            </div>
          </div>
        </div>
        <Media />
        <Dive />
      </div>
    </section>
  );
}
