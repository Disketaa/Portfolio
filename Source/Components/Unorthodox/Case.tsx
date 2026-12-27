import { Fragment, useEffect, useId, useLayoutEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { Trailer } from './Trailer.tsx';
import { observeUnorthodoxSway } from './Sway.ts';
import { PixelTagList } from '../PixelTags.tsx';
import { getTagToneStyle } from '../TagTone.ts';
import { unorthodox } from '../../Content/Unorthodox.ts';
import { logoStyle, introStyle, answerPalette, creationTints } from './Palette.ts';
import star from '../../Assets/Unorthodox/Star.svg';
import ghost from '../../Assets/Unorthodox/Ghost.svg';
import heart from '../../Assets/Unorthodox/Heart.svg';
import question from '../../Assets/Unorthodox/Question.svg';
import turn from '../../Assets/Unorthodox/Turn.svg';
import internet from '../../Assets/Unorthodox/Internet.svg';
import './UnorthodoxCase.css';

const examples = [
  { ...unorthodox.round.repeated, repeated: true, image: ghost },
  { ...unorthodox.round.unique, repeated: false, image: star },
] as const;

function RepeatedCharacters({ image }: { image: string }) {
  const id = useId();
  const cutout = id + '-cutout';
  const outline = id + '-outline';
  return (
    <svg
      className="uq-answer-stack"
      viewBox="0 0 104 64"
      width="104"
      height="64"
      aria-hidden="true"
    >
      <defs>
        <filter id={outline}>
          <feMorphology in="SourceAlpha" operator="dilate" radius="2" />
        </filter>
        <mask id={cutout} maskUnits="userSpaceOnUse" x="0" y="0" width="104" height="64">
          <rect width="104" height="64" fill="white" />
          <image href={heart} x="40" width="64" height="64" filter={'url(#' + outline + ')'} />
        </mask>
      </defs>
      <image href={image} width="64" height="64" mask={'url(#' + cutout + ')'} />
      <image href={heart} x="40" width="64" height="64" />
    </svg>
  );
}

function Example() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (root.current)
      return observeUnorthodoxSway(root.current, '.uq-bubble, .uq-author img, .uq-answer-stack');
  }, []);
  return (
    <div className="uq-example" ref={root}>
      <p className="label uq-kicker pixel-text">Пример раунда</p>
      <h4>{unorthodox.round.question}</h4>
      <div className="uq-answers" style={answerPalette}>
        {examples.map(({ word, note, repeated, image }) => (
          <div key={word} className="uq-answer" data-repeated={repeated || undefined}>
            <div className="uq-bubble">{repeated ? <s>{word}</s> : <strong>{word}</strong>}</div>
            <div className="uq-author">
              {repeated ? (
                <RepeatedCharacters image={image} />
              ) : (
                <img src={image} alt="" width="96" height="96" />
              )}
              <small className="mono pixel-text">{note}</small>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const creationIcons = { idea: question, design: turn, implementation: internet };
// Approved original portfolio tones, mixed with the paper once by CSS.
function creationPresentation(name: keyof typeof unorthodox.creation) {
  return {
    icon: { maskImage: 'url(' + JSON.stringify(creationIcons[name]) + ')' },
    tags: [unorthodox.creation[name].tag],
    style: {
      ...getTagToneStyle(unorthodox.creation[name].tone),
      ...creationTints[name],
    } as CSSProperties,
  };
}
const creationPresentations = {
  idea: creationPresentation('idea'),
  design: creationPresentation('design'),
  implementation: creationPresentation('implementation'),
};

function CreationStep({ name }: { name: keyof typeof unorthodox.creation }) {
  const { title, text, tone } = unorthodox.creation[name];
  const { icon, tags, style } = creationPresentations[name];
  return (
    <div className="uq-creation-card" style={style}>
      <div className="uq-card-header">
        <h4>
          <span className="pixel-icon uq-card-icon" style={icon} aria-hidden="true" />
          {title}
        </h4>
        <PixelTagList items={tags} tone={tone} showTitle={false} />
      </div>
      <p>
        {text.map((part) =>
          typeof part === 'string' ? (
            part
          ) : 'break' in part ? (
            <Fragment key="paragraph-break">
              <br />
              <br />
            </Fragment>
          ) : (
            <strong key={part.strong}>{part.strong}</strong>
          ),
        )}
      </p>
    </div>
  );
}

export function UnorthodoxLogo() {
  const logo = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const heading = logo.current?.parentElement;
    if (heading) return observeUnorthodoxSway(heading, '.uq-header-logo', true);
  }, []);
  return <span className="uq-header-logo" ref={logo} style={logoStyle} aria-hidden="true" />;
}

export function UnorthodoxCase() {
  const paper = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const layer = paper.current;
    const chapter = layer?.parentElement;
    if (!layer || !chapter) return;
    function fitPaper() {
      if (!layer || !chapter) return;
      const left = chapter.getBoundingClientRect().left + chapter.clientLeft;
      layer.style.left = String(-left) + 'px';
      layer.style.width = String(document.documentElement.clientWidth) + 'px';
    }
    fitPaper();
    window.addEventListener('resize', fitPaper, { passive: true });
    return () => {
      window.removeEventListener('resize', fitPaper);
    };
  }, []);
  return (
    <>
      <div aria-hidden="true" ref={paper} className="uq-paper">
        <div className="uq-paper-surface pixel-corner-mask-1" />
      </div>
      <article className="uq-case" aria-label="Кейс Unorthodox">
        <div className="uq-spread">
          <div className="uq-column">
            <p className="hero-study-copy" style={introStyle}>
              {unorthodox.description.map(({ text, muted }) =>
                muted ? (
                  text
                ) : (
                  <span key={text} className="uq-intro-emphasis">
                    {text}
                  </span>
                ),
              )}
            </p>
            <Example />
          </div>
          <Trailer />
        </div>
        <div className="uq-notes">
          <CreationStep name="idea" />
          <CreationStep name="design" />
          <CreationStep name="implementation" />
        </div>
      </article>
    </>
  );
}
