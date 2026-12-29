import assert from 'node:assert/strict';
import test from 'node:test';
import { findVisibleSection } from '../Source/Components/ScrollTimelinePosition.ts';

// Measured desktop geometry: Apricot is short, with a large gap before Bezdna.
const sections = [
  { top: 0, bottom: 1411 },
  { top: 1411, bottom: 1779 },
  { top: 1966, bottom: 2546 },
  { top: 2748, bottom: 4056 },
  { top: 4258, bottom: 5349 },
  { top: 5551, bottom: 7215 },
  { top: 7402, bottom: 8131 },
  { top: 8131, bottom: 8634 },
];

test('timeline selects the section occupying most of the viewport, before its top reaches the screen edge', () => {
  for (const [position, expected] of [
    [1666, 2],
    [2448, 3],
    [3958, 4],
    [2348, 3],
    [2100, 2],
  ]) {
    assert.equal(findVisibleSection(sections, position, 900, 7734), expected);
  }
});

test('timeline retains first and last destinations and handles a viewport in a section gap', () => {
  assert.equal(findVisibleSection(sections, 0, 900, 7734), 0);
  assert.equal(findVisibleSection(sections, 7734, 900, 7734), 7);
  assert.equal(findVisibleSection(sections, 2600, 100, 8534), 2);
});

// Opt in after a production build; the ordinary unit suite stays browser-free.
test(
  'timeline ignores player clocks but tracks dynamic fallback headings',
  {
    skip: process.env.TIMELINE_BROWSER_TEST !== '1',
  },
  async () => {
    const { server } = await import('./Performance/Server.ts');
    const { chromium } = await import('playwright');
    const preview = await server();
    let browser;
    try {
      browser = await chromium.launch({
        channel:
          process.env.PERF_BROWSER_CHANNEL ??
          (process.platform === 'win32' ? 'msedge' : 'chromium'),
      });
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      await page.goto(preview.url);
      await page.locator('html[data-site-motion-ready]').waitFor({ state: 'attached' });
      await page.locator('.scroll-timeline-segment').first().waitFor();
      await page.evaluate(() => globalThis.document.fonts.ready.then(() => undefined));
      const result = await page.evaluate(async () => {
        const doc = globalThis.document;
        const wait = () =>
          new Promise((resolve) =>
            globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(resolve)),
          );
        const section = doc.createElement('section');
        section.hidden = true;
        section.id = 'timeline-fixture';
        const heading = doc.createElement('h2');
        heading.textContent = 'First';
        const clock = doc.createElement('time');
        section.append(heading, clock);
        doc.querySelector('main.frame').append(section);
        const label = () => doc.querySelector('nav a[href="#timeline-fixture"]')?.title;
        await wait();
        const labels = [label()];
        let rects = 0;
        const originalRect = section.getBoundingClientRect.bind(section);
        section.getBoundingClientRect = () => {
          rects++;
          return originalRect();
        };
        // Observing a newly discovered section schedules an initial resize delivery;
        // wait for it (and page startup) to settle before measuring unrelated mutations.
        let quiet = 0;
        for (let i = 0; i < 60 && quiet < 6; i++) {
          const previous = rects;
          await wait();
          quiet = rects === previous ? quiet + 1 : 0;
        }
        const settled = quiet === 6;
        rects = 0;
        for (let i = 0; i < 4; i++) {
          clock.textContent = String(i);
          clock.setAttribute('aria-label', String(i));
          await wait();
        }
        const clockReads = rects;
        heading.firstChild.data = 'Second';
        await wait();
        labels.push(label());
        section.setAttribute('aria-label', 'Explicit');
        await wait();
        labels.push(label());
        section.removeAttribute('aria-label');
        heading.remove();
        await wait();
        labels.push(label());
        section.remove();
        await wait();
        labels.push(label());
        return { clockReads, labels, settled };
      });
      assert.ok(result.settled, 'navigation did not settle before measuring clocks');
      assert.equal(result.clockReads, 0);
      assert.deepEqual(result.labels, [
        'First',
        'Second',
        'Explicit',
        'timeline-fixture',
        undefined,
      ]);
    } finally {
      await browser?.close();
      await preview.close();
    }
  },
);
