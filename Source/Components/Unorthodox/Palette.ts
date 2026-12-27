import type { CSSProperties } from 'react';

// Owner-approved paper case palette, captured from the final editorial preview.
export const casePalette = {
  '--color-accent': '#4d4424',
  '--color-background': '#f9f1dc',
  '--color-foreground': '#212121',
  '--color-muted': '#595040',
  '--color-text-secondary': '#4d483f',
  '--color-divider': '#cec7b7',
  '--color-media-placeholder': '#dbd4c2',
  '--color-surface-subtle': '#e8e0cd',
  '--color-section-caption': '#59503e',
  '--color-tone-red': '#5e4647',
  '--color-tone-orange': '#634d3b',
  '--color-tone-yellow': '#504732',
  '--color-tone-green': '#4e5744',
  '--color-tone-teal': '#415755',
  '--color-tone-blue': '#48535f',
  '--color-tone-violet': '#524b5f',
} as CSSProperties;
export const logoStyle = { '--color-accent': '#d3c296' } as CSSProperties;
export const introStyle = { '--color-accent': '#715814' } as CSSProperties;
export const answerPalette = {
  '--color-foreground': '#212121',
  '--color-background': '#f3a5bd',
  '--color-accent': '#e91e63',
  '--color-tone-red': '#83183c',
  '--color-tone-yellow': '#ffda72',
} as CSSProperties;
export const playerPalette = {
  '--color-accent': '#ffd22e',
  '--color-background': '#111110',
  '--color-foreground': '#f7e9ca',
  '--color-muted': '#917f5f',
  '--color-text-secondary': '#b5a484',
  '--color-divider': '#2d2b25',
  '--color-media-placeholder': '#272623',
  '--color-surface-subtle': '#1b1a18',
  '--color-section-caption': '#71644b',
} as CSSProperties;
export const unorthodoxMarkColor = '#e8aa00';
export const creationTints = {
  idea: { '--color-surface-subtle': 'color-mix(in srgb, var(--color-background) 58%, #c58f62)' },
  design: { '--color-surface-subtle': 'color-mix(in srgb, var(--color-background) 58%, #9b89bc)' },
  implementation: {
    '--color-surface-subtle': 'color-mix(in srgb, var(--color-background) 58%, #71a7a2)',
  },
} as const;
