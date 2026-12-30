import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { SectionDivider } from './SectionDivider.tsx';
import { PixelTagList } from './PixelTags.tsx';
import type { CoverProps, CoverTheme } from './BezdnaArtwork.ts';
import { Engine } from './BezdnaEngine.tsx';
import { getIconMaskStyle } from './IconAssets.ts';
import { useFullBleedLayer } from './UseFullBleedLayer.ts';
import type { Project } from '../Content/Portfolio.ts';
import { bezdna as copy } from '../Content/Bezdna.ts';
import logo from '../Assets/Bezdna/Logo.png';
import './Bezdna.css';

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
    <figure className="bz-media-demo">
      <div ref={frame} className="bz-media pixel-corner-mask-1">
        {near && (
          <Suspense fallback={null}>
            <Player onCover={onCover} />
          </Suspense>
        )}
      </div>
      <figcaption className="bz-media-note">Демонстрация плеера с локальной очередью.</figcaption>
    </figure>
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

export default function Bezdna({ project }: { project: Project }) {
  const [cover, setCover] = useState<CoverTheme>();
  const accent = cover?.accent ?? copy.background;
  const download = accent;
  const repo = 'color-mix(in srgb, ' + accent + ' 74%, #f4f1fc)';
  const wash = useMemo(() => ({ backgroundImage: cover?.wash }), [cover]);
  const colorStyles = useMemo(
    () => ({
      download: { '--color-tag-tone': download } as CSSProperties,
      repo: { '--color-tag-tone': repo } as CSSProperties,
    }),
    [download, repo],
  );
  const background = useFullBleedLayer(project.id);

  const chapterStyle = useMemo(
    () =>
      ({
        backgroundColor: '#0e0f18',
        '--color-foreground': '#f4f1fc',
        '--color-accent': accent,
        '--color-tag-tone': accent,
      }) as CSSProperties,
    [accent],
  );
  return (
    <section id={project.id} className="chapter bz chapter-paper" data-cover style={chapterStyle}>
      <div ref={background} className="bz-background" aria-hidden="true">
        {cover && <div className="bz-wash" key={cover.accent} style={wash} />}
      </div>
      <span className="serial mono">DK / РАЗДЕЛ {project.number}</span>
      <SectionDivider label={project.category} />
      <div className="bz-grid">
        <div className="bz-copy">
          <header className="bz-brand">
            <h2>
              <img src={logo} alt="" width="256" height="256" loading="lazy" />
              {project.title}
            </h2>
            <PixelTagList items={copy.tags} />
          </header>
          <div className="bz-lead">
            <h3>{copy.lead}</h3>
            <SectionDivider />
            <p>
              Дайв автоматически собирает рекомендации на основе выбранного трека.{' '}
              <strong>Ручная очередь всегда имеет приоритет.</strong>
            </p>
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
        <Engine cover={cover} />
      </div>
    </section>
  );
}
