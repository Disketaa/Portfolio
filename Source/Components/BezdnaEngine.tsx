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
  const control = useRef<{
    active: boolean;
    playing: boolean;
    readBands: CoverTheme['readBands'] | undefined;
    sync?: () => void;
  }>({ active: false, playing: false, readBands: undefined });
  useEffect(() => {
    control.current.active = active;
    control.current.playing = Boolean(playing);
    control.current.readBands = readBands;
    control.current.sync?.();
  }, [active, playing, readBands]);
  useEffect(() => {
    const deck = ref.current;
    if (!deck) return;
    const runtime = control.current;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const shell = deck.querySelector('.bz-cassette');
    const reels = deck.querySelectorAll('.bz-window svg');
    let reelAnimations: Animation[] = [];
    let reelRate = 0;
    let envelope = 0;
    let initialized = false;
    const lights = deck.querySelectorAll<HTMLElement>('.bz-reflections i');
    const stripes = deck.querySelectorAll<HTMLElement>('.bz-ribbons i');
    const channels = Array.from(deck.querySelectorAll<HTMLElement>('.bz-meters i'), (bar, i) => ({
      bar,
      label: bar.closest('.bz-channel'),
      light: lights[i],
      stripe: stripes[i],
      average: 0,
      peak: -Infinity,
      level: 0,
      intensity: 0,
    }));
    let timer: number | undefined;
    let accent = -Infinity;
    let last = 0;
    function freezeReels() {
      for (const animation of reelAnimations) {
        animation.pause();
        animation.updatePlaybackRate(0);
      }
    }
    function render() {
      for (const channel of channels) {
        channel.bar.style.scale = (channel.level * envelope).toFixed(3) + ' 1';
        if (channel.light)
          channel.light.style.opacity = (channel.intensity * envelope * 0.65).toFixed(2);
        if (channel.stripe)
          channel.stripe.style.opacity = (0.54 + channel.intensity * envelope * 0.46).toFixed(2);
      }
    }
    function stopTimer() {
      window.clearInterval(timer);
      timer = undefined;
      last = 0;
    }
    function clearPeaks() {
      shell?.removeAttribute('data-peak');
      for (const channel of channels) {
        channel.label?.removeAttribute('data-peak');
        channel.peak = -Infinity;
      }
    }
    function halt(staticExample = false) {
      stopTimer();
      clearPeaks();
      envelope = reelRate = 0;
      freezeReels();
      if (staticExample) {
        for (const { bar, light, stripe } of channels) {
          bar.style.removeProperty('scale');
          light?.style.removeProperty('opacity');
          stripe?.style.removeProperty('opacity');
        }
        setLive(false);
      } else if (initialized) {
        render();
        setLive(true);
      }
    }
    function startReels() {
      if (!reelAnimations.length) {
        reelAnimations = Array.from(reels, (reel) => {
          const animation = reel.animate([{ rotate: '0turn' }, { rotate: '1turn' }], {
            duration: 4000,
            iterations: Infinity,
          });
          animation.pause();
          animation.currentTime = 0;
          animation.updatePlaybackRate(0);
          return animation;
        });
      }
      for (const animation of reelAnimations) {
        if (animation.playState === 'paused') animation.play();
        animation.updatePlaybackRate(reelRate);
      }
    }
    function refresh() {
      if (!runtime.active || motion.matches) {
        halt(motion.matches);
        return;
      }
      const levels = runtime.playing ? runtime.readBands?.() : undefined;
      const reading = levels?.length === bands.length;
      const now = performance.now();
      const elapsed = last ? Math.min(120, now - last) : 40;
      last = now;
      const weight = 1 - Math.exp(-elapsed / 640);
      envelope += ((reading ? 1 : 0) - envelope) * (1 - Math.exp(-elapsed / 135));
      const bass = reading ? 1 - Math.exp(-3.2 * (levels[0] ?? 0)) : 0;
      const desiredRate = reading ? 1 + bass * 2.5 : 0;
      reelRate += (desiredRate - reelRate) * (1 - Math.exp(-elapsed / (reading ? 150 : 115)));
      if (reading && !initialized) {
        initialized = true;
        setLive(true);
      }
      if (reading || reelRate > 0.015) startReels();
      let strongest = 0;
      channels.forEach((channel, i) => {
        if (reading) {
          const level = 1 - Math.exp(-3.2 * (levels[i] ?? 0));
          channel.average += (level - channel.average) * weight;
          const rise = level - channel.average;
          if (level > 0.34 && rise > 0.13 && now - channel.peak > 400) channel.peak = now;
          const peak = now - channel.peak < 120;
          if (peak) strongest = Math.max(strongest, rise);
          channel.label?.toggleAttribute('data-peak', peak);
          channel.level = level;
          channel.intensity = Math.min(1, level * 0.8 + Math.max(0, rise) * 1.5);
        } else {
          channel.label?.removeAttribute('data-peak');
        }
      });
      if (strongest > 0.22 && now - accent > 1150) accent = now;
      shell?.toggleAttribute('data-peak', reading && now - accent < 120);
      if (initialized) render();
      if (!reading && envelope < 0.012 && reelRate < 0.015) halt();
    }
    function sync() {
      if (!runtime.active || motion.matches) {
        halt(motion.matches);
        return;
      }
      if (runtime.playing || (initialized && (envelope > 0 || reelRate > 0))) {
        if (initialized) setLive(true);
        if (timer === undefined) {
          refresh();
          if (runtime.playing || envelope > 0 || reelRate > 0)
            timer = window.setInterval(refresh, 40);
        }
      }
    }
    runtime.sync = sync;
    sync();
    motion.addEventListener('change', sync);
    return () => {
      stopTimer();
      clearPeaks();
      for (const animation of reelAnimations) animation.cancel();
      motion.removeEventListener('change', sync);
      delete runtime.sync;
    };
  }, [ref]);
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
          <small>{live ? (playing ? 'В эфире · Web Audio' : 'Пауза') : 'Пример уровней'}</small>
        </div>
      </div>
    </div>
  );
}
