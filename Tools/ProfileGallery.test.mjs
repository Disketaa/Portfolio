import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import postcss from 'postcss';
import { ProfileGalleryLayout } from '../Source/Components/ProfileGalleryLayout.ts';
import { ProfileServices } from '../Source/Content/Portfolio.ts';

test('gallery periods fill every cell and separate repeated service IDs on every adjacent row including the seam', () => {
  const { cards, rowCount, columns } = ProfileGalleryLayout;
  assert.equal(rowCount % 6, 0);
  assert.equal(cards.length, columns * rowCount);
  const rows = Array.from({ length: rowCount }, (_, row) =>
    cards.filter((card) => card.row === row),
  );
  const unique = new Set();
  for (const [index, row] of rows.entries()) {
    assert.equal(row.length, columns);
    const ids = new Set();
    const previousIds = new Set(
      rows[(index + rowCount - 1) % rowCount].map(({ service }) => service.id),
    );
    for (const [nextColumn, { service, column }] of row.entries()) {
      assert.equal(column, nextColumn);
      assert.ok(!ids.has(service.id));
      assert.ok(!previousIds.has(service.id));
      ids.add(service.id);
      unique.add(service.id);
    }
  }
  assert.deepEqual(
    [...unique].sort((a, b) => a - b),
    ProfileServices.map(({ id }) => id),
  );
  assert.equal(new Set(ProfileServices.map(({ icon }) => icon)).size, 20);
});

test('motion period and duration resolve on the host that owns the actual row count', () => {
  const css = postcss.parse(
    readFileSync(new URL('../Source/Styles/Tokens.css', import.meta.url), 'utf8'),
  );
  const expected = new Map([
    ['--layout-gallery-period', 'var(--layout-gallery-row-count)'],
    ['--motion-gallery-duration', 'var(--layout-gallery-period)'],
  ]);
  css.walkDecls((decl) => {
    const reference = expected.get(decl.prop);
    if (!reference) return;
    assert.equal(decl.parent.selector, '.profile-gallery-window');
    assert.ok(decl.value.includes(reference));
    expected.delete(decl.prop);
  });
  assert.equal(expected.size, 0);
});
