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
