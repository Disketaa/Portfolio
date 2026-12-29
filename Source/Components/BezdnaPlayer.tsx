import './Bezdna.css';
import Left from '../Assets/Bezdna/ThickChevronLeft.svg';
import Right from '../Assets/Bezdna/ThickChevronRight.svg';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ChangeEvent, MouseEvent, RefObject } from 'react';
import type { CoverProps, CoverTheme } from './BezdnaArtwork.ts';
import { backdrop, prepareCover, useArtwork } from './BezdnaArtwork.ts';
import logo from '../Assets/Bezdna/Logo.png';
import Play from '../Assets/Bezdna/Play.svg';
import Pause from '../Assets/Bezdna/Pause.svg';
import Previous from '../Assets/Bezdna/Previous.svg';
import Next from '../Assets/Bezdna/Next.svg';
import Shuffle from '../Assets/Bezdna/Shuffle.svg';
import Loop from '../Assets/Bezdna/Loop.svg';
import VolumeMute from '../Assets/Bezdna/VolumeMute.svg';
import Volume from '../Assets/Bezdna/Volume.svg';
import VolumeMax from '../Assets/Bezdna/VolumeMax.svg';
import ThickHeart from '../Assets/Bezdna/ThickHeart.svg';
import ThickHeartFilled from '../Assets/Bezdna/ThickHeartFilled.svg';
import ThickChevronDown from '../Assets/Bezdna/ThickChevronDown.svg';
import ThickChevronUp from '../Assets/Bezdna/ThickChevronUp.svg';
import Maximise from '../Assets/Bezdna/Maximise.svg';
import Minimise from '../Assets/Bezdna/Minimise.svg';

type Track = Pick<CoverTheme, 'title' | 'image' | 'accent'> & {
  file: string;
  artist: string | null;
  duration: number;
  colors: [number, number, number][];
};
type Song = Track & { theme: CSSProperties; cover: CSSProperties; background: CSSProperties };

// The approved tracks are copied as stable assets, not bundled into the application JS.
const library = import.meta.env.DEV ? '/Source/Assets/Bezdna/Demo/' : './Bezdna/';
async function loadTracks(signal: AbortSignal) {
  const res = await fetch(library + 'Tracks.json', { signal });
  if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) return [];
  const tracks = (await res.json()) as Track[];
  return tracks.map((track) => ({
    ...track,
    file: library + track.file,
    image: library + track.image,
    theme: { '--color-accent': track.accent } as CSSProperties,
    cover: { backgroundImage: 'url(' + JSON.stringify(library + track.image) + ')' },
    background: { backgroundImage: backdrop(track.colors) },
  }));
}

export default function BezdnaPlayer({ onCover }: CoverProps) {
  const [tracks, setTracks] = useState<Song[]>();
  useEffect(() => {
    const request = new AbortController();
    void loadTracks(request.signal).then(setTracks, () => {
      if (!request.signal.aborted) setTracks([]);
    });
    return () => {
      request.abort();
    };
  }, []);
  if (!tracks) return null;
  if (!tracks[0])
    return (
      <div className="bz-empty" role="status">
        Локальная очередь недоступна
      </div>
    );
  return <Player onCover={onCover} tracks={tracks} first={tracks[0]} />;
}

function clock(value: number) {
  return String(Math.floor(value / 60)) + ':' + String(Math.floor(value % 60)).padStart(2, '0');
}

function Control({
  label,
  icon,
  action,
  pressed,
}: {
  label: string;
  icon: string;
  action: () => void;
  pressed?: boolean;
}) {
  const mask = useMemo(() => ({ maskImage: 'url(' + JSON.stringify(icon) + ')' }), [icon]);
  return (
    <button type="button" aria-label={label} aria-pressed={pressed} onClick={action} title={label}>
      <i aria-hidden="true" style={mask} />
    </button>
  );
}

function Slider({
  label,
  value,
  max,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  const text = max === 1 ? String(Math.round(value * 100)) + '%' : clock(value);
  return (
    <label className="bz-slider">
      <progress aria-hidden="true" value={value} max={max} />
      <input
        type="range"
        min="0"
        max={max}
        step={max === 1 ? 0.01 : 0.1}
        value={value}
        onChange={onChange}
        aria-label={label}
        aria-valuetext={text}
      />
    </label>
  );
}

function Progress({ audio, track }: { audio: RefObject<HTMLAudioElement | null>; track: Song }) {
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(track.duration);
  useEffect(() => {
    const element = audio.current;
    if (!element) return;
    const sync = () => {
      if (Number.isFinite(element.duration)) setDuration(element.duration);
      setPosition(element.currentTime);
    };
    sync();
    element.addEventListener('timeupdate', sync);
    element.addEventListener('durationchange', sync);
    return () => {
      element.removeEventListener('timeupdate', sync);
      element.removeEventListener('durationchange', sync);
    };
  }, [audio]);
  function seek(event: ChangeEvent<HTMLInputElement>) {
    const value = event.currentTarget.valueAsNumber;
    if (audio.current) audio.current.currentTime = value;
    setPosition(value);
  }
  return (
    <div className="bz-progress">
      <span>{clock(position)}</span>
      <span>{clock(duration)}</span>
      <Slider label="Позиция в треке" value={position} max={duration} onChange={seek} />
    </div>
  );
}

function Queue({
  queue,
  track,
  select,
}: {
  queue: Song[];
  track: Song;
  select: (song: Song) => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [offset, setOffset] = useState(0);
  const cards = useRef<HTMLDivElement>(null);
  const current = queue.indexOf(track);
  function showCurrent() {
    const row = cards.current;
    const active = row?.querySelector<HTMLElement>('[aria-current=true]');
    if (row && active)
      row.scrollLeft = active.offsetLeft + active.offsetWidth / 2 - row.clientWidth / 2;
  }
  useLayoutEffect(showCurrent, [track, queue, collapsed]);
  function toggle() {
    setCollapsed(!collapsed);
  }
  function choose(event: MouseEvent<HTMLButtonElement>) {
    const song = queue.find((item) => item.file === event.currentTarget.value);
    if (song) select(song);
  }
  function flip() {
    const row = cards.current;
    if (row) row.scrollLeft = offset > 0 ? 0 : row.scrollWidth;
  }
  function syncScroll() {
    setOffset(cards.current?.scrollLeft ?? 0);
  }
  const total = queue.reduce((sum, song) => sum + song.duration, 0);
  return (
    <div className="bz-strip" role="group" aria-label="Очередь">
      <div className="bz-strip-header">
        <button type="button" className="bz-collapse" onClick={toggle} aria-expanded={!collapsed}>
          <img alt="" src={collapsed ? ThickChevronUp : ThickChevronDown} width="16" height="16" />
          {String(queue.length)} трека • {String(Math.floor(total / 60))} мин
        </button>
        {!collapsed && (
          <button
            type="button"
            className="bz-more"
            onClick={flip}
            aria-label={offset ? 'К началу очереди' : 'К концу очереди'}
          >
            {offset > 0 && <img src={Left} width="16" height="16" alt="" />}1
            {!offset && <img src={Right} width="16" height="16" alt="" />}
          </button>
        )}
      </div>
      {!collapsed && (
        <div className="bz-cards" ref={cards} onScroll={syncScroll}>
          {queue.map((song, i) => (
            <button
              type="button"
              key={song.file}
              style={song.theme}
              aria-current={current === i}
              value={song.file}
              onClick={choose}
            >
              <img src={song.image} alt="" loading="lazy" decoding="async" />
              <span>{song.title}</span>
              <span>{song.artist ?? 'Неизвестный артист'}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const initialVolume = 0.5;
function Player({ tracks, first, onCover }: CoverProps & { tracks: Song[]; first: Song }) {
  const { root, audio, play, readBands } = useArtwork();
  const [queue, setQueue] = useState(tracks);
  const [track, setTrack] = useState(first);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(initialVolume);
  const [muted, setMuted] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [likes, setLikes] = useState<Song[]>([]);
  const [full, setFull] = useState(false);
  const [error, setError] = useState('');
  const liked = likes.includes(track);
  const index = queue.indexOf(track);
  useEffect(() => {
    const player = audio.current;
    if (!player) return;
    player.volume = initialVolume;
    player.src = first.file;
    function syncScreen() {
      setFull(document.fullscreenElement === root.current);
    }
    document.addEventListener('fullscreenchange', syncScreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncScreen);
      player.removeAttribute('src');
      player.load();
    };
  }, [audio, first, root]);
  const start = useCallback(() => {
    setError('');
    play()?.catch((reason: unknown) => {
      if (reason instanceof DOMException && reason.name === 'AbortError') return;
      setError('Не удалось воспроизвести трек');
    });
  }, [play]);
  const toggle = useCallback(() => {
    if (audio.current?.paused) start();
    else audio.current?.pause();
  }, [audio, start]);
  useEffect(() => {
    const { title, artist, image, accent, colors } = track;
    onCover({
      title,
      artist,
      image,
      accent,
      wash: backdrop(colors, true),
      playing,
      toggle,
      readBands,
    });
  }, [track, onCover, playing, toggle, readBands]);
  function select(song: Song, resume = true) {
    const player = audio.current;
    if (!player) return;
    if (song !== track || player.error) {
      setError('');
      player.src = song.file;
      setTrack(song);
    } else player.currentTime = 0;
    if (resume) start();
  }
  function skip(delta: number) {
    const next = queue[(index + delta + queue.length) % queue.length];
    if (next) select(next, !audio.current?.paused);
  }
  function previous() {
    skip(-1);
  }
  function next() {
    skip(1);
  }
  function ended() {
    const song = queue[index + 1];
    if (song) select(song);
    else setPlaying(false);
  }
  function shuffle() {
    if (queue !== tracks) {
      setQueue(tracks);
      return;
    }
    const rest = tracks.filter((song) => song !== track);
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const a = rest[i],
        b = rest[j];
      if (a && b) {
        rest[i] = b;
        rest[j] = a;
      }
    }
    setQueue([track, ...rest]);
  }
  function like() {
    setLikes(liked ? likes.filter((song) => song !== track) : [...likes, track]);
  }
  function loop() {
    setRepeat(!repeat);
  }
  function mute() {
    if (audio.current) audio.current.muted = !muted;
    setMuted(!muted);
  }
  function changeVolume(event: ChangeEvent<HTMLInputElement>) {
    const player = audio.current;
    if (!player) return;
    const level = event.currentTarget.valueAsNumber;
    player.muted = level === 0;
    setMuted(player.muted);
    if (level > 0) {
      player.volume = level;
      setVolume(level);
    }
  }
  function screen() {
    const change = full ? document.exitFullscreen() : root.current?.requestFullscreen();
    change?.catch(() => {
      setError('Полный экран недоступен');
    });
  }
  function syncPlay() {
    setPlaying(Boolean(audio.current && !audio.current.paused));
  }
  function failed() {
    setError('Трек недоступен');
    setPlaying(false);
  }
  return (
    <div
      className="bz-player"
      ref={root}
      style={track.theme}
      role="group"
      aria-label="Плеер Bezdna"
    >
      <audio
        ref={audio}
        preload="metadata"
        onPlay={syncPlay}
        onPause={syncPlay}
        onEnded={ended}
        onError={failed}
        loop={repeat}
      />
      <div className="bz-ambient" aria-hidden="true">
        <div key={track.file} style={track.background} />
      </div>
      <div className="bz-chrome">
        <img src={logo} alt="" width="16" height="16" />
        Bezdna <small>1.3</small>
        {document.fullscreenEnabled && (
          <Control
            label={full ? 'Свернуть' : 'На весь экран'}
            icon={full ? Minimise : Maximise}
            action={screen}
          />
        )}
      </div>
      <div className="bz-stage">
        <div className="bz-art">
          <div className="bz-glow" style={track.cover} />
          <div className="bz-face" aria-hidden="true">
            <img key={track.file} ref={prepareCover} src={track.image} alt="" decoding="async" />
            <div className="bz-dark-mask">
              <div style={track.cover} />
            </div>
            <div className="bz-bright-mask" style={track.cover} />
            <canvas className="bz-bass-light" />
            <canvas className="bz-light" />
          </div>
        </div>
        <div className="bz-now" aria-live="polite">
          <span>{track.title}</span>
          <span>{error || (track.artist ?? 'Неизвестный артист')}</span>
        </div>
      </div>
      <Queue queue={queue} track={track} select={select} />
      <div className="bz-dock">
        <Progress audio={audio} track={track} key={track.file} />
        <div className="bz-current">
          <div style={track.cover}>
            <Control
              label="Нравится"
              pressed={liked}
              icon={liked ? ThickHeartFilled : ThickHeart}
              action={like}
            />
          </div>
          <div>
            <span>{track.title}</span>
            <span>{track.artist ?? 'Неизвестный артист'}</span>
          </div>
        </div>
        <div className="bz-transport">
          <Control label="Перемешать" pressed={queue !== tracks} icon={Shuffle} action={shuffle} />
          <Control label="Предыдущий трек" icon={Previous} action={previous} />
          <Control
            label={playing ? 'Пауза' : 'Воспроизвести'}
            pressed={playing}
            icon={playing ? Pause : Play}
            action={toggle}
          />
          <Control label="Следующий трек" icon={Next} action={next} />
          <Control label="Повтор трека" pressed={repeat} icon={Loop} action={loop} />
        </div>
        <div className="bz-volume">
          <Control
            label={muted ? 'Включить звук' : 'Выключить звук'}
            icon={muted ? VolumeMute : volume >= 0.5 ? VolumeMax : Volume}
            action={mute}
          />
          <Slider label="Громкость" value={muted ? 0 : volume} max={1} onChange={changeVolume} />
        </div>
      </div>
    </div>
  );
}
