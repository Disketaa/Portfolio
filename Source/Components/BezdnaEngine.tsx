import { useEffect, useRef, useState } from 'react';
import { SectionDivider } from './SectionDivider.tsx';
import { observeStepMotion } from './StepMotion.ts';
import type { CoverTheme } from './BezdnaArtwork.ts';
import Play from '../Assets/Bezdna/Play.svg';
import Pause from '../Assets/Bezdna/Pause.svg';
import logo from '../Assets/Bezdna/Logo.png';

type Cover = { cover: CoverTheme | undefined };
function useVisible() {
  const [active, setActive] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current)
      return observeStepMotion(ref.current, (_, ready) => {
        setActive(ready);
      });
  }, []);
  return { ref, active };
}

export function Engine({ cover }: Cover) {
  return (
    <section id="bz-engine" className="bz-engine" aria-label="Аудиодвижок">
      <SectionDivider label="Аудиодвижок" />
      <Tape cover={cover} />
    </section>
  );
}

const bands = ['До 180 Гц', '180–750 Гц', '750–3200 Гц', 'От 3200 Гц'];
const meterStyles = [0.82, 0.52, 0.68, 0.34].map((level) => ({ width: String(level * 100) + '%' }));
const icons = [Play, Pause].map((asset) => ({ maskImage: 'url(' + JSON.stringify(asset) + ')' }));

function Cassette({ cover }: Cover) {
  return (
    <div className="bz-model" aria-hidden="true">
      <div className="bz-solid">
        <div className="bz-side" />
        <div className="bz-edge">
          <i />
          <i />
          <i />
        </div>
        <div className="bz-cassette">
          {[0, 1, 2, 3].map((n) => (
            <i className="bz-screw" key={n} />
          ))}
          <div className="bz-sticker pixel-corner-mask-1">
            <div className="bz-print">
              <img src={cover?.image ?? logo} alt="" loading="lazy" />
              <div className="bz-print-track">
                <strong>{cover?.title ?? 'Bezdna'}</strong>
                {cover?.artist && <span>{cover.artist}</span>}
              </div>
              <b>А</b>
            </div>
            <div className="bz-ribbons">
              {bands.map((band) => (
                <i key={band} />
              ))}
            </div>
            <div className="bz-window">
              {[0, 1].map((n) => (
                <svg key={n} viewBox="-16 -16 32 32">
                  <circle r="15" fill="none" stroke="currentColor" strokeWidth="2" />
                  <circle r="11" fill="none" stroke="currentColor" strokeWidth="4" />
                  {Array.from({ length: 6 }, (_, i) => (
                    <path
                      key={i}
                      d="M-2 7h4v4h-4z"
                      transform={'rotate(' + String(i * 60) + ')'}
                      fill="currentColor"
                    />
                  ))}
                </svg>
              ))}
            </div>
            <div className="bz-print">
              <small>BEZDNA</small>
              <small>STEREO / 01</small>
            </div>
          </div>
          <div className="bz-tape-base">
            <i />
            <i />
          </div>
          <div className="bz-reflections">
            {bands.map((band) => (
              <i key={band} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Tape({ cover }: Cover) {
  const { ref, active } = useVisible();

  const [live, setLive] = useState(false);
  const playing = cover?.playing;
  const readBands = cover?.readBands;
  useEffect(() => {
    const deck = ref.current;
    if (!active || !playing || !readBands || !deck) {
      setLive(false);
      return;
    }
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const shell = deck.querySelector('.bz-cassette');
    const reels = deck.querySelectorAll('.bz-window svg');
    let reelAnimations: Animation[] = [];
    let reelRate = 1;
    const lights = deck.querySelectorAll<HTMLElement>('.bz-reflections i');
    const stripes = deck.querySelectorAll<HTMLElement>('.bz-ribbons i');
    const channels = Array.from(deck.querySelectorAll<HTMLElement>('.bz-meters i'), (bar, i) => ({
      bar,
      label: bar.closest('.bz-channel'),
      light: lights[i],
      stripe: stripes[i],
      average: 0,
      peak: -Infinity,
    }));
    let timer: number | undefined;
    let accent = -Infinity;
    let last = 0;
    function refresh() {
      const levels = readBands?.();
      if (!levels?.length) return;
      const now = performance.now();
      const elapsed = last ? now - last : 40;
      const weight = last ? 1 - Math.exp(-elapsed / 640) : 1;
      const bass = 1 - Math.exp(-3.2 * (levels[0] ?? 0));
      reelRate += (1 + bass * 2.5 - reelRate) * (1 - Math.exp(-elapsed / 120));
      if (!reelAnimations.length)
        reelAnimations = Array.from(reels).flatMap((reel) => reel.getAnimations());
      for (const animation of reelAnimations) animation.updatePlaybackRate(reelRate);
      last = now;
      let strongest = 0;
      channels.forEach((channel, i) => {
        const { bar, label, light, stripe } = channel;
        // Compress only the display scale. Detect transients against each band's own baseline.
        const level = 1 - Math.exp(-3.2 * (levels[i] ?? 0));
        channel.average += (level - channel.average) * weight;
        const rise = level - channel.average;
        if (level > 0.34 && rise > 0.13 && now - channel.peak > 400) channel.peak = now;
        const peak = now - channel.peak < 120;
        if (peak) strongest = Math.max(strongest, rise);
        label?.toggleAttribute('data-peak', peak);
        const intensity = Math.min(1, level * 0.8 + Math.max(0, rise) * 1.5);
        bar.style.scale = level.toFixed(3) + ' 1';
        if (light) light.style.opacity = (intensity * 0.65).toFixed(2);
        if (stripe) stripe.style.opacity = (0.54 + intensity * 0.46).toFixed(2);
      });
      if (strongest > 0.22 && now - accent > 1150) accent = now;
      shell?.toggleAttribute('data-peak', now - accent < 120);
    }
    function clear() {
      window.clearInterval(timer);
      shell?.removeAttribute('data-peak');
      channels.forEach(({ bar, label, light, stripe }) => {
        label?.removeAttribute('data-peak');
        bar.style.removeProperty('scale');
        light?.style.removeProperty('opacity');
        stripe?.style.removeProperty('opacity');
      });
      reelAnimations = [];
      reelRate = 1;
      last = 0;
    }
    function sync() {
      clear();
      const enabled = !motion.matches && readBands?.().length === bands.length;
      setLive(enabled);
      if (enabled) {
        refresh();
        timer = window.setInterval(refresh, 40);
      }
    }
    sync();
    motion.addEventListener('change', sync);
    return () => {
      clear();
      motion.removeEventListener('change', sync);
    };
  }, [active, playing, readBands, ref]);
  return (
    <div
      className="bz-deck"
      ref={ref}
      data-live={live || undefined}
      data-running={active || undefined}
    >
      <Cassette cover={cover} />
      <div>
        <h3>
          Свет в такт <em className="bz-rainbow-glow">музыке</em>
        </h3>
        <p>
          Аудиодвижок анализирует музыку <em>в реальном времени</em> и управляет свечением обложки в
          зависимости от <em>низких и высоких частот</em>.
        </p>
        <div className="bz-meters">
          {bands.map((band, i) => (
            <div className="bz-channel" key={band}>
              <small>{band}</small>
              <div>
                <i style={meterStyles[i]} />
              </div>
            </div>
          ))}
        </div>
        <div className="bz-listen">
          {cover && (
            <button type="button" className="bz-action pixel-corner-mask-1" onClick={cover.toggle}>
              <span aria-hidden="true" className="pixel-icon" style={icons[playing ? 1 : 0]} />
              {playing ? 'Пауза' : 'Слушать'}
            </button>
          )}
          <small>{live ? 'В эфире · Web Audio' : 'Пример уровней'}</small>
        </div>
      </div>
    </div>
  );
}
