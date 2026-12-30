import { useCallback, useEffect, useRef } from 'react';
import { observeStepMotion } from './StepMotion.ts';

type RGB = [number, number, number];

// Bezdna's six edge samples clockwise from the right, plus the dominant colour.
// Keep the gradient static and composite the light layers instead of repainting every stop.
const orbs = [
  [84, 50, 58],
  [78, 82, 62],
  [22, 82, 60],
  [16, 50, 58],
  [22, 18, 60],
  [78, 18, 60],
  [50, 48, 54],
] as const;

export type CoverTheme = {
  title: string;
  artist: string | null;
  image: string;
  accent: string;
  wash: string;
  playing: boolean;
  toggle: () => void;
  readBands: () => number[];
};
export type CoverProps = { onCover: (theme: CoverTheme) => void };

export function backdrop(colors: RGB[], stretch = false) {
  return colors
    .map(([r, g, b], i) => {
      const [x, y, radius] = orbs[i] ?? orbs[6];
      const lum = (r * 0.2126 + g * 0.7152 + b * 0.0722) / 255;
      const edge =
        lum > 0.65
          ? Math.max(0.09, 0.24 - (lum - 0.65) * 0.36)
          : 0.14 + Math.min(1, lum * 1.4) * 0.14;
      const alpha = (i === 6 ? (lum > 0.65 ? 0.07 : 0.15) : edge) * 0.74;
      const color = 'rgb(' + [r, g, b].join(' ') + ' / ';
      return (
        'radial-gradient(' +
        (stretch
          ? 'ellipse ' + String(radius) + '% ' + String(radius) + '%'
          : 'circle ' + String(radius) + 'cqi') +
        ' at ' +
        String(x) +
        '% ' +
        String(y) +
        '%, ' +
        color +
        String(alpha) +
        '), ' +
        color +
        String(alpha * 0.44) +
        ') 50%, transparent)'
      );
    })
    .join(',');
}

// Adapted from Bezdna src/modules/artwork-peaks.ts.
function updateArtworkPeaks(
  pixels: ImageData,
  layers: HTMLCanvasElement[],
  setBlurMask: (blob: Blob | null) => void,
  setLightMask: (blob: Blob | null) => void,
): void {
  const size = pixels.width;
  const histogram = new Uint32Array(256);
  const luminance = new Uint8Array(size * size);
  for (let i = 0; i < luminance.length; i += 1) {
    const offset = i * 4;
    const value = Math.round(
      (pixels.data[offset] ?? 0) * 0.2126 +
        (pixels.data[offset + 1] ?? 0) * 0.7152 +
        (pixels.data[offset + 2] ?? 0) * 0.0722,
    );
    luminance[i] = value;
    histogram[value] = (histogram[value] ?? 0) + 1;
  }
  let total = 0;
  let midpoint = 128;
  for (let i = 0; i < histogram.length; i += 1) {
    total += histogram[i] ?? 0;
    if (total >= luminance.length / 2) {
      midpoint = i;
      break;
    }
  }
  for (const [index, layer] of layers.entries()) {
    layer.width = size;
    layer.height = size;
    const output = layer.getContext('2d');
    if (!output) continue;
    const result = output.createImageData(size, size);
    for (let i = 0; i < luminance.length; i += 1) {
      const offset = i * 4;
      const blend = Math.max(0, Math.min(1, ((luminance[i] ?? 0) - midpoint + 28) / 56));
      const mask = index === 0 ? 1 - blend : blend;
      for (let channel = 0; channel < 3; channel += 1) {
        const value = pixels.data[offset + channel] ?? 0;
        result.data[offset + channel] = Math.min(255, value * 1.15 + 45);
      }
      result.data[offset + 3] = Math.round(mask * (pixels.data[offset + 3] ?? 0));
    }
    output.putImageData(result, 0, 0);
    if (index === 0) layer.toBlob(setBlurMask);
    if (index === 1) layer.toBlob(setLightMask);
  }
}

// Match the 128 px centre crop in redesign's artwork-glow.ts. Sample once per
// cover, keeping both masks and the two colour-dodge layers off the audio loop.
export function prepareCover(image: HTMLImageElement) {
  const face = image.parentElement;
  const dark = face?.querySelector<HTMLElement>('.bz-dark-mask');
  const bright = face?.querySelector<HTMLElement>('.bz-bright-mask');
  const layers = face?.querySelectorAll('canvas');
  if (!dark || !bright || !layers) return;
  const urls: string[] = [];
  let disposed = false;
  function paintMask(layer: HTMLElement, blob: Blob | null) {
    if (disposed || !blob) return;
    const url = URL.createObjectURL(blob);
    urls.push(url);
    layer.style.maskImage = 'url("' + url + '")';
  }
  function prepare() {
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    if (!side || !layers || !dark || !bright) return;
    const source = document.createElement('canvas');
    const size = 128;
    source.width = size;
    source.height = size;
    const ctx = source.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(
      image,
      (image.naturalWidth - side) / 2,
      (image.naturalHeight - side) / 2,
      side,
      side,
      0,
      0,
      size,
      size,
    );
    updateArtworkPeaks(
      ctx.getImageData(0, 0, size, size),
      Array.from(layers),
      (blob) => {
        paintMask(dark, blob);
      },
      (blob) => {
        paintMask(bright, blob);
      },
    );
  }
  if (image.complete) prepare();
  else image.addEventListener('load', prepare, { once: true });
  return () => {
    disposed = true;
    image.removeEventListener('load', prepare);
    for (const layer of [dark, bright]) layer.style.removeProperty('mask-image');
    for (const layer of layers) layer.getContext('2d')?.clearRect(0, 0, layer.width, layer.height);
    for (const url of urls) URL.revokeObjectURL(url);
  };
}
// Web Audio applies a Blackman window. Undo its mean square gain and
// include the mirrored bins to estimate the RMS of each positive band.
function bandLevel(bins: Float32Array, from: number, to: number, gain = 1) {
  let power = 0;
  for (let i = from; i < to; i++) power += 10 ** ((bins[i] ?? -Infinity) / 10);
  const rms = Math.sqrt((2 * power) / 0.3046) * gain;
  return Math.min(1, Math.max(0, (rms - 0.006) / 0.24)) ** 0.75;
}

function peakLevel(input: number, average: number) {
  return Math.round(Math.min(1, Math.max(0, input - average) * 3) * 32) / 32;
}

function connect(audio: HTMLAudioElement) {
  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.12;
  const source = context.createMediaElementSource(audio);
  const output = context.createGain();
  source.connect(output);
  output.connect(context.destination);
  source.connect(analyser);
  const binWidth = context.sampleRate / analyser.fftSize;
  return {
    analyser,
    context,
    output,
    spectrum: new Float32Array(analyser.frequencyBinCount),
    bassEnd: Math.ceil(180 / binWidth),
    middle: Math.ceil(750 / binWidth),
    trebleStart: Math.ceil(3200 / binWidth),
  };
}

// Fade the output, not the user's volume or the signal driving the artwork.
function observeCaseAudio(
  frame: HTMLElement,
  player: HTMLAudioElement,
  output: () => GainNode | undefined,
) {
  const chapter = frame.closest('.bz');
  if (!chapter) return;
  let coverage = 1;
  let pauseTimer: number | undefined;
  function cancelPause() {
    window.clearTimeout(pauseTimer);
    pauseTimer = undefined;
  }
  function pause() {
    cancelPause();
    player.pause();
  }
  function sync() {
    if (document.hidden) {
      pause();
      return;
    }
    const amount = document.fullscreenElement === frame ? 1 : coverage;
    const gain = output();
    if (gain) {
      const now = gain.context.currentTime;
      gain.gain.setTargetAtTime(amount, now, 0.035);
    }
    if (amount > 0 || player.paused) {
      cancelPause();
      return;
    }
    if (!gain) {
      pause();
      return;
    }
    // A jump via the site navigation can skip all intermediate visibility steps.
    pauseTimer ??= window.setTimeout(pause, 140);
  }
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry) return;
      const height = Math.min(
        entry.boundingClientRect.height,
        entry.rootBounds?.height ?? window.innerHeight,
      );
      coverage = Math.min(1, entry.intersectionRect.height / Math.max(1, height * 0.65));
      sync();
    },
    { threshold: Array.from({ length: 201 }, (_, i) => i / 200) },
  );
  observer.observe(chapter);
  player.addEventListener('play', sync);
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', pause);
  return () => {
    observer.disconnect();
    cancelPause();
    player.removeEventListener('play', sync);
    document.removeEventListener('fullscreenchange', sync);
    document.removeEventListener('visibilitychange', sync);
    window.removeEventListener('pagehide', pause);
  };
}

export function useArtwork() {
  const root = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const analyser = useRef<ReturnType<typeof connect> | null>(null);
  useEffect(() => {
    const frame = root.current;
    const player = audio.current;
    if (!frame || !player) return;
    const stopAudio = observeCaseAudio(frame, player, () => analyser.current?.output);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const bassLight = frame.querySelector<HTMLElement>('.bz-bass-light');
    const light = frame.querySelector<HTMLElement>('.bz-light');
    const glow = frame.querySelector<HTMLElement>('.bz-glow');
    const ambient = frame.querySelector<HTMLElement>('.bz-ambient');
    let running = false;
    let started = false;
    let timer: number | undefined;
    let bass = 0,
      high = 0;
    let envelope = 0;
    let rawBass = 0;
    let rawHigh = 0;
    let previousBass = -1;
    let previousHigh = -1;
    let lastAccent = -Infinity;
    let lastSample = 0;
    let release: number | undefined;
    function clearAccent() {
      frame?.removeAttribute('data-artwork-accent');
      window.clearTimeout(release);
      release = undefined;
    }
    function stopVisual(staticArtwork = false) {
      window.clearInterval(timer);
      timer = undefined;
      clearAccent();
      frame?.removeAttribute('data-running');
      lastSample = bass = high = 0;
      envelope = rawBass = rawHigh = 0;
      previousBass = previousHigh = -1;
      lastAccent = -Infinity;
      if (staticArtwork)
        for (const layer of [bassLight, light, glow, ambient])
          layer?.style.removeProperty('opacity');
    }
    function pulse() {
      if (!light || !bassLight || !glow || !ambient || !analyser.current) {
        stopVisual(true);
        return;
      }
      if (!running || motion.matches) {
        stopVisual(true);
        return;
      }
      const active = !player?.paused;
      const now = performance.now();
      const elapsed = lastSample ? Math.min(150, now - lastSample) : 66;
      const smoothing = 1 - Math.exp(-elapsed / 650);
      lastSample = now;
      envelope += ((active ? 1 : 0) - envelope) * (1 - Math.exp(-elapsed / 145));
      if (active) {
        const { analyser: node, spectrum, bassEnd, trebleStart } = analyser.current;
        node.getFloatFrequencyData(spectrum);
        const low = bandLevel(spectrum, 1, bassEnd);
        const treble = bandLevel(spectrum, trebleStart, spectrum.length, 1.6);
        bass += (low - bass) * smoothing;
        high += (treble - high) * smoothing;
        rawBass = peakLevel(low, bass);
        rawHigh = peakLevel(treble, high);
        if (envelope > 0.65 && low > 0.8 && rawBass > 0.55 && now - lastAccent >= 2400) {
          lastAccent = now;
          frame?.setAttribute('data-artwork-accent', '');
          release = window.setTimeout(clearAccent, 140);
        }
      }
      const done = !active && envelope < 0.012;
      const amount = done ? 0 : envelope;
      const bassLevel = Math.round(rawBass * amount * 100) / 100;
      const highLevel = Math.round(rawHigh * amount * 100) / 100;
      const peak = Math.max(bassLevel, highLevel);
      const previousPeak = Math.max(previousBass, previousHigh);
      if (previousBass !== bassLevel) bassLight.style.opacity = String(0.24 * bassLevel);
      if (previousHigh !== highLevel) light.style.opacity = String(0.24 * highLevel);
      previousBass = bassLevel;
      previousHigh = highLevel;
      if (previousPeak !== peak) {
        glow.style.opacity = String(0.24 + 0.76 * peak);
        ambient.style.opacity = String(0.62 + 0.38 * peak);
      }
      if (done) stopVisual();
    }
    function sync() {
      if (player && !player.paused) started = true;
      const active = running && !motion.matches && !player?.paused;
      frame?.toggleAttribute('data-idle', running && !motion.matches && !started);
      if (active && analyser.current) {
        frame?.setAttribute('data-running', '');
        if (timer === undefined) {
          pulse();
          timer = window.setInterval(pulse, 66);
        }
      } else if (running && !motion.matches && envelope > 0) {
        clearAccent();
        // Keep the existing visual transitions active during release; the media pauses immediately.
        timer ??= window.setInterval(pulse, 66);
      } else {
        stopVisual(!running || motion.matches || !started);
      }
    }
    const stop = observeStepMotion(frame, (_, ready) => {
      running = ready;
      sync();
    });
    motion.addEventListener('change', sync);
    player.addEventListener('playing', sync);
    player.addEventListener('pause', sync);
    return () => {
      stop();
      stopAudio?.();
      window.clearInterval(timer);
      clearAccent();
      motion.removeEventListener('change', sync);
      player.removeEventListener('playing', sync);
      player.removeEventListener('pause', sync);
      player.pause();
      void analyser.current?.context.close();
      analyser.current = null;
    };
  }, []);
  const readBands = useCallback(() => {
    if (!analyser.current) return [];
    const { analyser: node, spectrum, bassEnd, middle, trebleStart } = analyser.current;
    node.getFloatFrequencyData(spectrum);
    return [
      bandLevel(spectrum, 1, bassEnd),
      bandLevel(spectrum, bassEnd, middle, 1.15),
      bandLevel(spectrum, middle, trebleStart, 1.35),
      bandLevel(spectrum, trebleStart, spectrum.length, 1.6),
    ];
  }, []);
  const play = useCallback(() => {
    const player = audio.current;
    if (!player) return;
    if (typeof AudioContext !== 'undefined') analyser.current ??= connect(player);
    if (analyser.current?.context.state === 'suspended') void analyser.current.context.resume();
    return player.play();
  }, []);
  return { root, audio, play, readBands };
}
