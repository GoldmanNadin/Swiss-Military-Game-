import { defineConfig } from 'vite';

/**
 * Öffentlicher Pfad auf GitHub Pages.
 * `npm run dev` bleibt bei `/`. Build und `vite preview` nutzen diesen Pfad,
 * damit der Smoke-Test dieselbe Basis prüft, die veröffentlicht wird.
 * `VITE_BASE` überschreibt beides, wenn er gesetzt ist (mit führendem und abschliessendem `/`).
 */
export const pagesBase = '/Swiss-Military-Game-/';

function normalizeBase(value) {
  const withLeadingSlash = value.startsWith('/') ? value : `/${value}`;
  return withLeadingSlash.endsWith('/') ? withLeadingSlash : `${withLeadingSlash}/`;
}

export default defineConfig(({ command, isPreview }) => {
  const devServer = command === 'serve' && !isPreview;
  const base = process.env.VITE_BASE
    ? normalizeBase(process.env.VITE_BASE)
    : devServer
      ? '/'
      : pagesBase;
  return { base };
});
