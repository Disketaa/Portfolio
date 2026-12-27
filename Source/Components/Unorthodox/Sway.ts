import { observeStepMotion } from '../StepMotion.ts';

// Match Unorthodox's SwayBob pose sequence, 3s cycle and per-instance stepped timing.
const timings = ['jump-none', 'jump-start', 'jump-end', 'jump-both'] as const;

function createSway(target: Element, additive: boolean): Animation {
  const tilt = (Math.random() * 2 - 1) * 2;
  const range = 1 / 3 + Math.random() * (2 / 3);
  const sway = (Math.random() * 2 - 1) * 1.5;
  const phaseDuration = 2400 + Math.random() * 2400;
  const steps = 2 + Math.floor(Math.random() * 2);
  const timing = timings[Math.floor(Math.random() * timings.length)] ?? 'jump-none';
  const easing = 'steps(' + String(steps) + ', ' + timing + ')';
  const pose = (offset: number, x: number, y: number, angle: number): Keyframe => ({
    offset,
    transform:
      'translateX(' +
      x.toFixed(2) +
      'px) translateY(' +
      y.toFixed(2) +
      'px) rotate(' +
      angle.toFixed(2) +
      'deg)',
    easing,
  });
  return target.animate(
    [
      pose(0, 0, 0, tilt * 0.5),
      pose(0.24, -sway, 0, tilt * -1.2),
      pose(0.5, 0, -range, tilt * 0.35),
      pose(0.76, sway, 0, tilt * 1.2),
      pose(1, 0, 0, tilt * 0.5),
    ],
    {
      duration: 3000,
      delay: -phaseDuration * Math.random(),
      iterations: Infinity,
      fill: 'both',
      composite: additive ? 'add' : 'replace',
    },
  );
}

export function observeUnorthodoxSway(
  root: HTMLElement,
  selector: string,
  additive = false,
): () => void {
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const targets = root.querySelectorAll(selector);
  let animations: Animation[] = [];
  let running = false;

  function sync() {
    if (media.matches) {
      for (const animation of animations) animation.cancel();
      animations = [];
      return;
    }
    if (running && animations.length === 0)
      animations = Array.from(targets, (target) => createSway(target, additive));
    for (const animation of animations) {
      if (running && animation.playState === 'paused') animation.play();
      else if (!running && animation.playState !== 'paused') animation.pause();
    }
  }

  const stop = observeStepMotion(root, (_, active) => {
    running = active;
    sync();
  });
  media.addEventListener('change', sync);
  return () => {
    stop();
    media.removeEventListener('change', sync);
    for (const animation of animations) animation.cancel();
  };
}
