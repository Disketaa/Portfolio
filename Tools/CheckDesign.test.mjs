import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  violations,
  registryViolations,
  records,
  designViolations,
  styleFingerprint,
  previewLiteralRecords,
} from './CheckDesign.mjs';
test('approved tokens pass', () =>
  assert.deepEqual(
    violations('.x{color:var(--red);margin:var(--space-32);font:var(--font-body)}', 'Layout.css'),
    [],
  ));
test('token sheet may define values', () =>
  assert.deepEqual(
    violations(':root{--red:#ff392d;--space-32:32px}', 'Source/Styles/Tokens.css'),
    [],
  ));
for (const [kind, css] of [
  ['color', '.x{color:#ff392d}'],
  ['color function', '.x{color:rgb(1 2 3)}'],
  ['spacing', '.x{padding:10px}'],
  ['font', '.x{font-weight:550}'],
  ['family', '.x{font-family:Arial}'],
  ['inline token', '.x{--accent:#f00}'],
  ['motion', '.x{transition:all 200ms}'],
])
  test('reject ' + kind, () => assert.ok(violations(css, 'Layout.css').length));

test('approved registry rejects new selectors, declarations and tokens', () => {
  const css = '.x{color:var(--red)}';
  const allowed = records(css, 'Layout.css');
  assert.deepEqual(registryViolations('.x{color:var(--paper)}', 'Layout.css', allowed), []);
  assert.ok(
    registryViolations('.x{color:var(--red);padding:var(--space-32)}', 'Layout.css', allowed)
      .length,
  );
  assert.ok(registryViolations('.y{color:var(--red)}', 'Layout.css', allowed).length);
  assert.ok(
    registryViolations(
      ':root{--surprise:1px}',
      'Tokens.css',
      records(':root{--space:32px}', 'Tokens.css'),
    ).length,
  );
});

const sheet = 'Source/Styles/Tokens.css';
const layout = 'Source/Styles/Layout.css';

function inspect(tokens, css, sources = {}, dynamic = {}, approvedRaw = []) {
  const styles = { [sheet]: ':root{' + tokens + '}', [layout]: css };
  const registry = {
    ...Object.fromEntries(
      Object.entries(styles).map(([path, value]) => [path, records(value, path)]),
    ),
    $rawValues: { [layout]: approvedRaw },
    $dynamicReferences: dynamic,
  };
  return designViolations(styles, sources, registry);
}

const base = '--primitive-red:#ff392d;--color-accent:var(--primitive-red)';
test('valid two-level token graph and approved structural literals', () => {
  assert.deepEqual(inspect(base, '.x{color:var(--color-accent)}'), []);
  assert.deepEqual(
    inspect(base, '.x{color:var(--color-accent);width:100%}', {}, {}, ['.x | width | 100%']),
    [],
  );
});

test('rejects broken token graph, primitive bypass and duplicate literals', () => {
  for (const [tokens, css, expected] of [
    [base, '.x{color:var(--missing)}', /Undefined token --missing/],
    [
      base + ';--color-other:var(--missing)',
      '.x{color:var(--color-other)}',
      /Undefined token --missing/,
    ],
    [base, '.x{color:var(--primitive-red)}', /Use a semantic token/],
    [
      '--primitive-red:#f00;--primitive-other:#ff0000;--color-accent:var(--primitive-red)',
      '.x{color:var(--color-accent)}',
      /Duplicate primitive/,
    ],
    [
      '--primitive-fast:180ms;--primitive-other:0.18s;--motion-fast:var(--primitive-fast)',
      '.x{transition:color var(--motion-fast)}',
      /Duplicate primitive/,
    ],
    [
      '--color-one:var(--color-two);--color-two:var(--color-one)',
      '.x{color:var(--color-one)}',
      /Cyclic token dependency/,
    ],
    [
      base + ';--primitive-unused:99px;--spacing-unused:var(--primitive-unused)',
      '.x{color:var(--color-accent)}',
      /Unused token --primitive-unused/,
    ],
    ['--color-accent:#f00', '.x{color:var(--color-accent)}', /Semantic token must reference/],
  ]) {
    assert.match(inspect(tokens, css).join('\n'), expected);
  }
});

test('rejects raw values and changes to approved structural values', () => {
  assert.match(
    inspect(base, '.x{color:var(--color-accent);width:94%}').join('\n'),
    /Unapproved raw/,
  );
  assert.match(
    inspect(base, '.x{color:var(--color-accent);width:90%}', {}, {}, ['.x | width | 94%']).join(
      '\n',
    ),
    /Unapproved raw/,
  );
  assert.match(
    inspect(
      base + ';--primitive-gap:16px;--spacing-content:var(--primitive-gap)',
      '.x{color:var(--color-accent);padding:var(--spacing-content, 18px)}',
    ).join('\n'),
    /Use a dimension/,
  );
});

test('literal and registered computed TypeScript references count as consumers', () => {
  const path = 'Source/Example.tsx';
  assert.deepEqual(inspect(base, '', { [path]: "const paint = 'var(--color-accent)';" }), []);
  const computed = { [path]: 'element.style.getPropertyValue(token);' };
  assert.match(inspect(base, '', computed).join('\n'), /Register computed token/);
  assert.deepEqual(
    inspect(base, '', computed, {
      [path]: [{ reason: 'Theme color selection', tokens: ['--color-accent'] }],
    }),
    [],
  );
  assert.match(
    inspect(base, '', computed, {
      [path]: [{ reason: 'Theme color selection', tokens: ['--missing'] }],
    }).join('\n'),
    /Undefined token --missing/,
  );
  assert.match(inspect(base, '', { [path]: '// var(--color-accent)' }).join('\n'), /Unused token/);
});

test('interpolated custom-property names use an explicit manifest, not partial names', () => {
  const path = 'Source/Example.tsx';
  const computed = {
    [path]: 'const token = `--color-${kind}`; element.style.getPropertyValue(token);',
  };
  assert.deepEqual(
    inspect(base, '', computed, {
      [path]: [{ reason: 'Known theme selection', tokens: ['--color-accent'] }],
    }),
    [],
  );
});

test('registered typography roles require every parameter and shorthand', () => {
  const styles = { [sheet]: ':root{' + base + '}', [layout]: '.x{color:var(--color-accent)}' };
  const registry = {
    ...Object.fromEntries(
      Object.entries(styles).map(([path, value]) => [path, records(value, path)]),
    ),
    $typographyRoles: ['body'],
  };
  assert.match(
    designViolations(styles, {}, registry).join('\n'),
    /Missing typography role parameter --text-body-family/,
  );
});

test('allows token-based round for pixel sizes but rejects raw strides', () => {
  const pixel =
    '--primitive-px-22:22px;--primitive-number-0-75:0.75;--primitive-px-1:1px;' +
    '--text-pixel-size:round(down,calc(var(--primitive-px-22)*var(--primitive-number-0-75)),var(--primitive-px-1))';
  const css = '.x{color:var(--color-accent);font-size:var(--text-pixel-size)}';
  assert.deepEqual(inspect(base + ';' + pixel, css), []);
  assert.match(
    inspect(base + ';' + pixel.replace('var(--primitive-px-1))', '1px)'), css).join('\n'),
    /Semantic token must reference/,
  );
});

test('approved @font-face descriptors remain exact and local', () => {
  const fontSheet = 'Source/Styles/Fonts.css';
  const face = (family, weight, asset, display = 'block') =>
    `@font-face {font-family: '${family}'; font-weight: ${weight}; font-style: normal; src: url('../Assets/Fonts/Prepared/${asset}.woff2') format('woff2'); font-display: ${display};}`;
  const css =
    face('Tinylorder', '400', 'Tinylorder') +
    face('Onest', '100 900', 'Onest') +
    face('Galactic Prank', '400', 'GalacticPrank', 'swap');
  assert.deepEqual(violations(css, fontSheet), []);
  for (const invalid of [
    css.replace('100 900', '100 800'),
    css.replace('Tinylorder.woff2', 'Onest.woff2'),
    css.replace('../Assets/Fonts/Prepared/', 'https://example.com/'),
    css.replace(/font-display: swap;\}$/u, 'font-display: block;}'),
    css.replace('font-display: block;', 'font-display: swap;'),
    css.replace('font-style: normal;', 'font-style: normal; font-style: normal;'),
    css + face('Tinylorder', '400', 'Tinylorder'),
    css + face('Tinylorder', '700', 'TinylorderBold'),
    css + '.new{font-family:Tinylorder}',
  ])
    assert.ok(violations(invalid, fontSheet).length);
  assert.ok(violations(css, 'SomeOther.css').length);
  assert.ok(violations(css, 'Source/Styles/Tokens.css').length);

  const debugSheet = 'Source/Components/Unorthodox/UnorthodoxCase.css';
  const debugCss = `
    @font-face {font-family: 'BlobSpongey'; font-weight: 400; font-style: normal;
      src: url('../../Assets/Unorthodox/BlobSpongey.ttf') format('truetype'); font-display: swap;}
    @font-face {font-family: 'Shantell Sans'; font-weight: 300 800; font-style: normal;
      src: url('../../Assets/Unorthodox/ShantellSans.woff2') format('woff2'); font-display: swap;}
    .uq-static > .name, .uq-creation-card h4, .uq-bubble {
      font-family: 'BlobSpongey', var(--text-heading-family);}
    .uq-column > .hero-study-copy, .uq-case .uq-kicker, .uq-author small, .uq-creation-card > p {font-family: 'Shantell Sans', var(--text-heading-family); font-weight: 500;}
    .uq-creation-card > p {font-size: calc(var(--spacing-4) * 1.125);}
    .uq-creation-card > p strong, .uq-column > .hero-study-copy {font-weight: 700;}
  `;
  assert.deepEqual(violations(debugCss, debugSheet), []);
  assert.ok(violations(debugCss.replace('1.125', '1.25'), debugSheet).length);
  assert.ok(
    violations(debugCss.replace('font-weight: 500', 'font-weight: 600'), debugSheet).length,
  );
  assert.ok(violations(debugCss.replace('300 800', '400'), debugSheet).length);
  assert.ok(violations(debugCss.replace('> p strong', '> p em'), debugSheet).length);
  assert.ok(violations(debugCss.replace('.uq-bubble', '.uq-step'), debugSheet).length);
  assert.ok(violations(debugCss.replace('.uq-creation-card > p', '.uq-case p'), debugSheet).length);
  assert.ok(violations(debugCss, 'Source/Debug/Other.css').length);
});

test('color-state motion reuses the shared utility', () => {
  assert.match(
    violations(
      '.example{transition:color var(--motion-duration-fast)}',
      'Source/Styles/Example.css',
    ).join(' '),
    /Reuse the shared \.motion-color/,
  );
  assert.deepEqual(
    violations(
      '.motion-color{transition:color var(--motion-duration-fast)}',
      'Source/Styles/Base.css',
    ),
    [],
  );
  assert.deepEqual(violations('*{transition:none!important}', 'Source/Styles/Responsive.css'), []);
});

test('frozen production design rejects value changes while leaving dev preview isolated', () => {
  const styles = { [sheet]: ':root{' + base + '}', [layout]: '.x{color:var(--color-accent)}' };
  const registry = {
    ...Object.fromEntries(
      Object.entries(styles).map(([path, value]) => [path, records(value, path)]),
    ),
    $frozenStyleFingerprint: styleFingerprint(styles),
  };
  assert.deepEqual(designViolations(styles, {}, registry), []);
  assert.match(
    designViolations(
      { ...styles, [sheet]: styles[sheet].replace('#ff392d', '#ffd22e') },
      {},
      registry,
    ).join('\n'),
    /Production design is frozen/,
  );
  assert.equal(
    styleFingerprint({ ...styles, 'Source/Debug/Playground.css': '.test{color:red}' }),
    registry.$frozenStyleFingerprint,
  );
  assert.equal(
    styleFingerprint({ ...styles, [layout]: '/* documentation */\n' + styles[layout] }),
    registry.$frozenStyleFingerprint,
  );
});

test('approved Bezdna case literals are scoped and exact', () => {
  const preview = 'Source/Components/Bezdna.css';
  const faces = `
    @font-face {font-family: Geologica; src: url('../Assets/Bezdna/Geologica.woff2') format('woff2'); font-weight: 100 900; font-style: normal; font-display: swap;}
    @font-face {font-family: 'Golos Text'; src: url('../Assets/Bezdna/GolosText.woff2') format('woff2'); font-weight: 400 900; font-style: normal; font-display: swap;}
  `;
  const css = faces + '.bz{color:#cebafa;font-size:23px}';
  const allowed = previewLiteralRecords(css, preview);
  assert.equal(allowed.length, 2);
  assert.deepEqual(violations(css, preview, allowed), []);
  assert.ok(violations(css.replace('#cebafa', '#ff392d'), preview, allowed).length);
  assert.ok(violations(css.replace('.bz{', '.other{'), preview, allowed).length);
  assert.ok(violations(css, 'Source/Styles/Example.css', allowed).length);
  assert.ok(violations(css.replace('400 900', '400'), preview, allowed).length);
});

// The unselected Apricot prototypes stay in Debug, with exact literals only.
test('Apricot preview literals are scoped and exact', () => {
  const preview = 'Source/Debug/Apricot/Case.css';
  const css = '.ap-preview{color:#fb9f3a;font-size:23px}';
  const allowed = previewLiteralRecords(css, preview);
  assert.equal(allowed.length, 2);
  assert.deepEqual(violations(css, preview, allowed), []);
  assert.ok(violations(css.replace('#fb9f3a', '#ff392d'), preview, allowed).length);
  assert.ok(violations(css, 'Source/Components/Apricot.css', allowed).length);
});
