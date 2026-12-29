import { useEffect, useRef, useState } from 'react';
import { SectionDivider } from '../Components/SectionDivider.tsx';
import { observeStepMotion } from '../Components/StepMotion.ts';
import { stages, features, type layouts } from '../Content/Bezdna.ts';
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

export function Engine({ layout, cover }: Cover & { layout: (typeof layouts)[number] }) {
  return (
    <section id="bz-engine" className="bz-engine" data-engine={layout.id} aria-label="Аудиодвижок">
      <SectionDivider label="Аудиодвижок" />
      {layout.id === 'path' ? (
        <Path />
      ) : layout.id === 'index' ? (
        <FeatureIndex />
      ) : layout.id === 'buffer' ? (
        <BufferDemo />
      ) : (
        <Tape cover={cover} />
      )}
    </section>
  );
}

const symbols = [
  <g key="cloud">
    <path d="M3 19v-2H1v-6h2V9h3V6h3V4h7v2h3v4h2v2h2v5h-2v2Z" fill="currentColor" opacity=".3" />
    <path
      fill="currentColor"
      d="M1 11h2V9h3V6h3V4h7v2h3v4h2v2h2v5h-2v-5h-2v-2h-2V7h-2V6h-5v2H8v3H3v6H1zm2 6h4v2H3zm14 0h4v2h-4zM11 10h2v8h2v-2h2v2h-2v2h-2v2h-2v-2H9v-2H7v-2h2v2h2Z"
    />
  </g>,
  <g key="decode" fill="currentColor">
    <path opacity=".3" d="M4 4h16v16H4z" />
    <path fillRule="evenodd" d="M3 3h18v18H3zM5 5v14h14V5zM7 11h2v3H7zm4-4h2v10h-2zm4 2h2v6h-2z" />
    {[6, 11, 16].map((x) => (
      <path
        key={x}
        d={'M' + String(x) + ' 0h2v4h-2zm0 20h2v4h-2zM0 ' + String(x) + 'h4v2H0zm20 0h4v2h-4z'}
      />
    ))}
  </g>,
  <g key="buffer" fill="currentColor">
    {[3, 10, 17].map((y, i) => (
      <g key={y} transform={'translate(0 ' + String(y) + ')'}>
        <path opacity=".3" d="M1 0h22v5H1z" />
        <path d={'M1 0h' + String(22 - i * 6) + 'v5H1z'} />
        <path fill="#161622" d="M3 2h2v1H3z" />
      </g>
    ))}
  </g>,
  <g key="speaker" fill="currentColor">
    <path d="M1 9h5V7h2V5h2V3h3v18h-3v-2H8v-2H6v-2H1z" />
    <path d="M15 8h2v2h2v4h-2v2h-2v-2h2v-4h-2z" />
    <path opacity=".55" d="M17 4h2v2h2v2h2v8h-2v2h-2v2h-2v-2h2v-2h2V8h-2V6h-2z" />
  </g>,
];

function Path() {
  const { ref, active } = useVisible();
  return (
    <div ref={ref} data-active={active || undefined}>
      <div className="bz-engine-head">
        <h3>
          От сети <em>до наушников</em>
        </h3>
        <p>
          В Bezdna сеть и декодер работают отдельно от аудиовывода. Между ними —{' '}
          <strong>кольцевой буфер</strong> с запасом звука.
        </p>
      </div>
      <ol className="bz-route">
        {stages.map(({ title, text, tool }, i) => (
          <li key={title}>
            <div className="bz-node">
              <svg viewBox="0 0 24 24" aria-hidden="true" shapeRendering="crispEdges">
                {symbols[i]}
              </svg>
            </div>
            <div>
              <small>
                0{i + 1} / {tool}
              </small>
              <h4>{title}</h4>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

const wave = Array.from(
  { length: 56 },
  (_, i) =>
    0.12 + Math.abs(Math.sin(i * 3.4) * Math.cos(i * 0.12) * 0.63 + Math.sin(i * 1.3) * 0.25),
);

const waveforms = [1, 0.501].map((volume) =>
  wave.map((height) => ({ height: String(height * volume * 100) + '%' })),
);
function Wave({ quiet = false }: { quiet?: boolean }) {
  return (
    <div className="bz-wave" aria-hidden="true">
      {waveforms[quiet ? 1 : 0]?.map((style, i) => (
        <i key={i} style={style} />
      ))}
    </div>
  );
}
function FeatureIndex() {
  const [open, setOpen] = useState(1);
  function choose(event: React.MouseEvent<HTMLButtonElement>) {
    const i = Number(event.currentTarget.value);
    setOpen(open === i ? -1 : i);
  }
  return (
    <>
      <div className="bz-engine-head">
        <h3>
          Что делает <em>движок</em>
        </h3>
        <p>Три детали, которые можно услышать и увидеть при смене трека.</p>
      </div>
      <div className="bz-index">
        {features.map(({ title, tool, text }, i) => (
          <div key={title}>
            <button
              type="button"
              aria-expanded={open === i}
              aria-controls={'bz-detail-' + String(i)}
              value={i}
              onClick={choose}
            >
              <small>0{i + 1}</small>
              <span>{title}</span>
              <small>{tool}</small>
              <b aria-hidden="true">{open === i ? '−' : '+'}</b>
            </button>
            <div id={'bz-detail-' + String(i)} className="bz-detail" hidden={open !== i}>
              <p>{text}</p>
              <div className="bz-plot" aria-hidden="true">
                {i === 0 ? (
                  <>
                    <small>Текущий трек</small>
                    <Wave />
                    <small>Следующий</small>
                    <Wave />
                  </>
                ) : i === 1 ? (
                  <>
                    <small>Оригинал</small>
                    <Wave />
                    <small>После · −6 дБ</small>
                    <Wave quiet />
                  </>
                ) : (
                  <>
                    <small>Частоты</small>
                    <Wave />
                    <small>Подсветка</small>
                    <div className="bz-lights">
                      {bands.map((b) => (
                        <i key={b} />
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

const capacity = 12;
function BufferDemo() {
  const [online, setOnline] = useState(true);
  const [level, setLevel] = useState(capacity);
  const { ref, active } = useVisible();
  function toggleNetwork() {
    setOnline(!online);
  }
  const target = online ? capacity : 0;
  const settled = level === target;
  useEffect(() => {
    if (!active || settled) return;
    const timer = window.setInterval(
      () => {
        setLevel((value) => (online ? Math.min(value + 1, capacity) : Math.max(0, value - 1)));
      },
      online ? 130 : 380,
    );
    return () => {
      window.clearInterval(timer);
    };
  }, [active, online, settled]);
  return (
    <div className="bz-lab" ref={ref}>
      <div className="bz-probe">
        <h3>
          А если <em>сеть пропадёт?</em>
        </h3>
        <p>
          Отключите сеть в модели. Пока в буфере есть сэмплы, звук идёт дальше. Когда запас
          иссякнет, движок выдаст тишину.
        </p>
        <button type="button" className="bz-action pixel-corner-mask-1" onClick={toggleNetwork}>
          <i aria-hidden="true" />
          {online ? 'Отключить сеть' : 'Вернуть сеть'}
        </button>
      </div>
      <div className="bz-reservoir pixel-corner-mask-1" data-offline={!online || undefined}>
        <div>
          <small>Модель / PCM</small>
          <small>{online ? 'Сеть доступна' : 'Нет сети'}</small>
        </div>
        <div className="bz-counter">
          <strong>{String(level).padStart(2, '0')}</strong>
          <span> / {capacity}</span>
          <div role="status">
            {!level
              ? 'Тишина'
              : online
                ? settled
                  ? 'Буфер полон'
                  : 'Пополнение'
                : 'Чтение из запаса'}
          </div>
        </div>
        <div className="bz-blocks" aria-hidden="true">
          {Array.from({ length: capacity }, (_, i) => (
            <i key={i} data-empty={i >= level || undefined} />
          ))}
        </div>
        <div>
          <small>Symphonia →</small>
          <small>→ Rodio</small>
        </div>
      </div>
    </div>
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
              <img src={cover?.image ?? logo} alt="" />
              <strong>{cover?.title ?? 'Bezdna'}</strong>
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
      const weight = last ? 1 - Math.exp(-(now - last) / 640) : 1;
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
    <div className="bz-deck" ref={ref} data-live={live || undefined}>
      <Cassette cover={cover} />
      <div>
        <h3>
          Свет в такт <em>музыке</em>
        </h3>
        <p>
          Движок измеряет пики в четырёх полосах. Через Tauri они попадают в интерфейс, где бас и
          верхние частоты управляют свечением обложки.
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
