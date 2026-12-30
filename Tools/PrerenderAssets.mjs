/** Translate Vite's SSR-only source URLs to files emitted by this exact client build. */
export function resolvePrerenderAssets(html, manifest) {
  function asset(source) {
    const [path, fragment] = source.split('#', 2);
    const file = manifest[path]?.file;
    if (typeof file !== 'string' || !file.startsWith('assets/')) {
      throw new Error('Missing built asset for prerender: ' + source);
    }
    return './' + file + (fragment ? '#' + fragment : '');
  }

  return html
    .replace(
      /(\b(?:src|href|poster)=")\/(Source\/Assets\/[^"]+)(")/g,
      (_match, prefix, source, suffix) => prefix + asset(source) + suffix,
    )
    .replace(
      /(\bsrcset=")([^"]+)(")/gi,
      (_match, prefix, candidates, suffix) =>
        prefix +
        candidates.replace(
          /(^|,\s*)\/(Source\/Assets\/[^\s,]+)(?=\s|,|$)/g,
          (_candidate, separator, source) => separator + asset(source),
        ) +
        suffix,
    );
}
