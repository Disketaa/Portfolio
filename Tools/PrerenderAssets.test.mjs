import assert from 'node:assert/strict';
import test from 'node:test';
import { resolvePrerenderAssets } from './PrerenderAssets.mjs';

test('prerender refers to the built hashed asset relative to a nested Pages path', () => {
  const manifest = {
    'Source/Assets/HeroPortrait.webp': { file: 'assets/HeroPortrait-a1b2c3.webp' },
    'Source/Assets/Unorthodox/Poster.webp': { file: 'assets/Poster-123.webp' },
    'Source/Assets/Unorthodox/Trailer.mp4': { file: 'assets/Trailer-456.mp4' },
    'Source/Assets/Apricot/StudioIcons.svg': { file: 'assets/StudioIcons-789.svg' },
    'Source/Assets/Apricot/PortraitPreview.webp': { file: 'assets/PortraitPreview-abc.webp' },
    'Source/Assets/Apricot/Portrait.jpg': { file: 'assets/Portrait-def.jpg' },
  };
  const html =
    '<link rel="preload" href="/Source/Assets/HeroPortrait.webp"/><img src="/Source/Assets/HeroPortrait.webp"/><video poster="/Source/Assets/Unorthodox/Poster.webp" src="/Source/Assets/Unorthodox/Trailer.mp4"></video><img srcSet="/Source/Assets/Apricot/PortraitPreview.webp 960w, /Source/Assets/Apricot/Portrait.jpg 2160w"/><svg><use href="/Source/Assets/Apricot/StudioIcons.svg#Check"/></svg><a href="#profile">Profile</a>';
  const actual = resolvePrerenderAssets(html, manifest);
  assert.equal(
    actual,
    '<link rel="preload" href="./assets/HeroPortrait-a1b2c3.webp"/><img src="./assets/HeroPortrait-a1b2c3.webp"/><video poster="./assets/Poster-123.webp" src="./assets/Trailer-456.mp4"></video><img srcSet="./assets/PortraitPreview-abc.webp 960w, ./assets/Portrait-def.jpg 2160w"/><svg><use href="./assets/StudioIcons-789.svg#Check"/></svg><a href="#profile">Profile</a>',
  );
  assert.throws(() => resolvePrerenderAssets(html, {}), /Missing built asset for prerender/);
});
