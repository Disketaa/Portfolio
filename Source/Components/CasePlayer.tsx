import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { ChangeEvent, CSSProperties, ReactNode } from 'react';
import './Unorthodox/Trailer.css';

function clock(seconds: number) {
  return String(Math.floor(seconds / 60)) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}

type MobileVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };
const defaultVolume = 0.5;
const subscribeFullscreenSupport = () => () => undefined;
const fullscreenSupported = () =>
  document.fullscreenEnabled || 'webkitEnterFullscreen' in HTMLVideoElement.prototype;
const serverFullscreenSupport = () => true;

type RangeControlProps = {
  kind: 'seek' | 'volume';
  label: string;
  valueText: string;
  value: number;
  max: number;
  step: number;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
};

function RangeControl({
  kind,
  label,
  valueText,
  value,
  max,
  step,
  onChange,
  disabled,
}: RangeControlProps) {
  return (
    <div className={kind === 'volume' ? 'uq-seek uq-volume' : 'uq-seek'}>
      <progress aria-hidden="true" value={value} max={max} />
      <input
        type="range"
        min="0"
        max={max}
        step={step}
        value={value}
        onChange={onChange}
        disabled={disabled}
        aria-label={label}
        aria-valuetext={valueText}
      />
    </div>
  );
}

export function CasePlayButton({
  playing,
  label,
  onClick,
}: {
  playing: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="uq-play"
      onClick={onClick}
      title={label}
      aria-label={label}
      data-playing={playing}
    />
  );
}

export function CasePlayer({
  film,
  poster,
  label,
  initialDuration = 0,
  callout,
  palette,
}: {
  film: string;
  poster: string;
  label: string;
  initialDuration?: number;
  callout?: ReactNode;
  palette: CSSProperties;
}) {
  const canFullscreen = useSyncExternalStore(
    subscribeFullscreenSupport,
    fullscreenSupported,
    serverFullscreenSupport,
  );
  const frame = useRef<HTMLDivElement>(null);
  const endPoster = useRef<HTMLImageElement>(null);
  const [showPoster, setShowPoster] = useState(false);
  const video = useRef<MobileVideo>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(defaultVolume);
  const lastVolume = useRef(defaultVolume);
  const [full, setFull] = useState(false);
  const [duration, setDuration] = useState(initialDuration);
  const [time, setTime] = useState(0);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    function syncScreen() {
      setFull(document.fullscreenElement === frame.current);
    }
    document.addEventListener('fullscreenchange', syncScreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncScreen);
    };
  }, []);

  useEffect(() => {
    const player = video.current;
    if (!player) return;
    player.volume = defaultVolume;
    if (typeof IntersectionObserver === 'undefined') {
      player.preload = 'metadata';
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        player.preload = 'metadata';
        observer.disconnect();
      },
      { rootMargin: '480px' },
    );
    observer.observe(player);
    return () => {
      observer.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    const posterElement = endPoster.current;
    const player = video.current;
    if (!showPoster || !posterElement || !player) return;
    function reset() {
      if (player?.ended) player.currentTime = 0;
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      reset();
      return;
    }
    const fade = posterElement.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 400,
      easing: 'ease-out',
    });
    void fade.finished.then(reset, () => undefined);
    return () => {
      fade.cancel();
    };
  }, [showPoster]);

  function toggle() {
    const player = video.current;
    if (!player) return;
    if (!player.paused) {
      player.pause();
      return;
    }
    setError('');
    player.play().catch((reason: unknown) => {
      if (reason instanceof DOMException && reason.name === 'AbortError') return;
      setError('Не удалось запустить видео.');
    });
  }

  function sound() {
    const player = video.current;
    if (!player) return;
    if (player.volume === 0) {
      player.volume = lastVolume.current;
      player.muted = false;
    } else {
      player.muted = !player.muted;
    }
  }

  function changeVolume(event: ChangeEvent<HTMLInputElement>) {
    const player = video.current;
    if (!player) return;
    const value = event.currentTarget.valueAsNumber;
    player.volume = value;
    player.muted = false;
    setVolume(value);
    setMuted(value === 0);
    if (value > 0) lastVolume.current = value;
  }

  function screen() {
    if (!document.fullscreenEnabled) {
      video.current?.webkitEnterFullscreen?.();
      return;
    }
    const action = full ? document.exitFullscreen() : frame.current?.requestFullscreen();
    action?.catch(() => {
      setError('Полный экран недоступен.');
    });
  }

  function seek(event: ChangeEvent<HTMLInputElement>) {
    const target = event.currentTarget.valueAsNumber;
    setShowPoster(false);
    setTime(target);
    if (video.current) video.current.currentTime = target;
  }

  function syncPlaying() {
    if (video.current) setPlaying(!video.current.paused);
  }

  function syncSound() {
    const player = video.current;
    if (!player) return;
    setVolume(player.volume);
    setMuted(player.muted || player.volume === 0);
    if (player.volume > 0) lastVolume.current = player.volume;
  }

  function syncTime() {
    if (video.current) setTime(video.current.ended ? 0 : video.current.currentTime);
  }

  function metadata() {
    const player = video.current;
    if (!player || !Number.isFinite(player.duration) || player.duration <= 0) return;
    setDuration(player.duration);
    setReady(true);
  }

  function finished() {
    setShowPoster(true);
    setTime(0);
    setPlaying(false);
  }

  function beganPlaying() {
    setShowPoster(false);
  }

  function failed() {
    setError('Не удалось загрузить видео.');
  }

  const playLabel = playing ? 'Пауза' : 'Смотреть трейлер';
  const soundLabel = muted ? 'Включить звук' : 'Выключить звук';
  const screenLabel = full ? 'Выйти из полноэкранного режима' : 'На весь экран';
  return (
    <div className="uq-trailer">
      {callout}
      <div className="uq-player pixel-corner-mask-1" ref={frame} style={palette}>
        <div className="uq-video-stage">
          <video
            ref={video}
            width="1920"
            height="1080"
            playsInline
            preload="none"
            src={film}
            poster={poster}
            aria-label={label}
            onClick={toggle}
            onPlay={syncPlaying}
            onPause={syncPlaying}
            onVolumeChange={syncSound}
            onTimeUpdate={syncTime}
            onEnded={finished}
            onPlaying={beganPlaying}
            onLoadedMetadata={metadata}
            onError={failed}
          />
          {showPoster && (
            <img className="uq-end-poster" ref={endPoster} src={poster} alt="" aria-hidden="true" />
          )}
        </div>
        {error && (
          <div role="alert">
            {error} <a href={film}>Открыть MP4</a>
          </div>
        )}
        <div className="uq-controls">
          <CasePlayButton playing={playing} label={playLabel} onClick={toggle} />
          <span className="mono pixel-text">
            {clock(time)}
            <span className="uq-duration"> / {clock(duration)}</span>
          </span>
          <RangeControl
            kind="seek"
            label="Позиция в трейлере"
            valueText={clock(time)}
            value={time}
            max={duration}
            step={0.1}
            onChange={seek}
            disabled={!ready}
          />
          <button
            type="button"
            className="uq-sound"
            onClick={sound}
            title={soundLabel}
            aria-label={soundLabel}
            data-muted={muted}
          />
          <RangeControl
            kind="volume"
            label="Громкость"
            valueText={String(Math.round((muted ? 0 : volume) * 100)) + '%'}
            value={muted ? 0 : volume}
            max={1}
            step={0.05}
            onChange={changeVolume}
          />
          {canFullscreen && (
            <button
              type="button"
              className="uq-screen"
              onClick={screen}
              title={screenLabel}
              aria-label={screenLabel}
              data-full={full}
            />
          )}
        </div>
      </div>
    </div>
  );
}
