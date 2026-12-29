import { useEffect, useRef } from 'react';
import { CasePlayer } from '../CasePlayer.tsx';
import { playerPalette, unorthodoxMarkColor } from './Palette.ts';
import { observeUnorthodoxSway } from './Sway.ts';
import film from '../../Assets/Unorthodox/Trailer.mp4';
import poster from '../../Assets/Unorthodox/Poster.webp';

function TrailerCallout() {
  const cta = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (cta.current) return observeUnorthodoxSway(cta.current, '.uq-trailer-arrow', true);
  }, []);
  return (
    <div className="uq-trailer-cta" ref={cta}>
      <span>Смотреть трейлер</span>
      <svg className="uq-trailer-arrow" viewBox="0 0 76 72" aria-hidden="true">
        <path
          d="M7 9C33 0 64 6 65 28C66 44 53 55 38 63M40 46L36 64L54 64"
          fill="none"
          stroke={unorthodoxMarkColor}
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
const callout = <TrailerCallout />;
export function Trailer() {
  return (
    <CasePlayer
      film={film}
      poster={poster}
      label="Трейлер Unorthodox с субтитрами"
      initialDuration={60.3}
      palette={playerPalette}
      callout={callout}
    />
  );
}
