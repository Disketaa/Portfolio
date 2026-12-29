import { useLayoutEffect, useRef } from 'react';

export function useFullBleedLayer(anchorId?: string) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const layer = ref.current;
    const chapter = layer?.parentElement;
    if (!layer || !chapter) return;
    const fit = () => {
      const left = chapter.getBoundingClientRect().left + chapter.clientLeft;
      layer.style.left = String(-left) + 'px';
      layer.style.width = String(document.documentElement.clientWidth) + 'px';
    };
    fit();
    window.addEventListener('resize', fit, { passive: true });
    if (anchorId && location.hash === '#' + anchorId)
      chapter.scrollIntoView({ behavior: 'instant' });
    return () => {
      window.removeEventListener('resize', fit);
    };
  }, [anchorId]);
  return ref;
}
