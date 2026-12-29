type SectionBounds = { top: number; bottom: number };

// Layout is measured only on invalidation. Scrolling compares cached document bounds.
export function findVisibleSection(
  sections: readonly SectionBounds[],
  position: number,
  viewportHeight: number,
  maxScroll: number,
) {
  if (position <= 0) return 0;
  if (position >= maxScroll && maxScroll > 0) return Math.max(0, sections.length - 1);
  const viewportBottom = position + viewportHeight;
  let active = 0;
  let largest = 0;
  for (const [index, section] of sections.entries()) {
    const visible = Math.min(section.bottom, viewportBottom) - Math.max(section.top, position);
    if (visible > largest || (largest === 0 && section.top <= position)) {
      active = index;
      largest = Math.max(0, visible);
    }
  }
  return active;
}
