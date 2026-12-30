import { useEffect } from 'react';
import type { RefObject } from 'react';
import { observeStepMotion } from './StepMotion.ts';
import { formatCount } from './CountFormat.ts';

export function useActivityCountUp(sectionRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const counters = Array.from(
      section.querySelectorAll<HTMLElement>('[data-activity-count]'),
      (element) => {
        const value = Number(element.dataset.activityCount);
        return {
          element,
          value,
          text: element.firstChild instanceof Text ? element.firstChild : null,
          displayed: value,
        };
      },
    );
    const styles = getComputedStyle(document.documentElement);
    const durationToken = styles.getPropertyValue('--motion-counter-half-duration').trim();
    const duration =
      2 * Number.parseFloat(durationToken) * (durationToken.endsWith('ms') ? 1 : 1000);
    if (!Number.isFinite(duration) || duration <= 0 || !counters.length) return;
    type Counter = (typeof counters)[number];
    const show = (counter: Counter, value: number) => {
      if (counter.displayed === value) return;
      counter.displayed = value;
      const meta = counter.element.dataset;
      const formatted = formatCount(value, meta.countFormat, meta.countPrefix, meta.countSuffix);
      if (counter.text) counter.text.data = formatted;
      else counter.element.textContent = formatted;
    };
    let played = section.hasAttribute('data-count-played');
    let frame = 0;
    let previous: number | undefined;
    let elapsed = 0;
    let blurs: Animation[] = [];
    const finish = () => {
      cancelAnimationFrame(frame);
      for (const blur of blurs) blur.cancel();
      for (const counter of counters) show(counter, counter.value);
      if (played) section.setAttribute('data-count-complete', '');
    };
    const tick = (now: number) => {
      // Keep late frames from jumping over the visible final deceleration.
      elapsed = Math.min(duration, elapsed + Math.min(50, Math.max(0, now - (previous ?? now))));
      previous = now;
      const progress = elapsed / duration;
      for (const blur of blurs) blur.currentTime = elapsed;
      const eased = 1 - (1 - progress) ** 2.5;
      for (const counter of counters)
        show(counter, progress === 1 ? counter.value : Math.floor(counter.value * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
      else finish();
    };
    const stop = observeStepMotion(section, (_visible, running) => {
      section.toggleAttribute('data-count-visible', running);
      if (!running) {
        if (played) finish();
        return;
      }
      if (played) return;
      played = true;
      section.setAttribute('data-count-played', '');
      for (const counter of counters) show(counter, 0);
      blurs = counters.map((counter) => {
        const { element } = counter;
        const blur = element.animate(
          [
            { filter: 'blur(var(--motion-text-blur-radius))', opacity: 0.5 },
            { filter: 'blur(0px)', opacity: 1 },
          ],
          { duration, easing: 'ease-out' },
        );
        blur.pause();
        blur.currentTime = 0;
        return blur;
      });
      frame = requestAnimationFrame(tick);
    });
    return () => {
      stop();
      section.removeAttribute('data-count-visible');
      finish();
    };
  }, [sectionRef]);
}
