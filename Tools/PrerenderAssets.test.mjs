import assert from 'node:assert/strict';
import test from 'node:test';
import { resolvePrerenderAssets } from './PrerenderAssets.mjs';

test('prerender refers to the built hashed asset relative to a nested Pages path', () => {
  const manifest = {
    'Source/Assets/HeroPortrait.webp': { file: 'assets/HeroPortrait-a1b2c3.webp' },
    'Source/Assets/Unorthodox/Poster.webp': { file: 'assets/Poster-123.webp' },
    'Source/Assets/Unorthodox/Trailer.mp4': { file: 'assets/Trailer-456.mp4' },
  };
  const html =
    '<link rel="preload" href="/Source/Assets/HeroPortrait.webp"/><img src="/Source/Assets/HeroPortrait.webp"/><video poster="/Source/Assets/Unorthodox/Poster.webp" src="/Source/Assets/Unorthodox/Trailer.mp4"></video><a href="#profile">Profile</a>';
  const actual = resolvePrerenderAssets(html, manifest);
  assert.equal(
    actual,
    '<link rel="preload" href="./assets/HeroPortrait-a1b2c3.webp"/><img src="./assets/HeroPortrait-a1b2c3.webp"/><video poster="./assets/Poster-123.webp" src="./assets/Trailer-456.mp4"></video><a href="#profile">Profile</a>',
  );
  assert.throws(() => resolvePrerenderAssets(html, {}), /Missing built asset for prerender/);
});
