import { defineConfig, type Plugin } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { readFile } from 'node:fs/promises';
// @ts-expect-error plain ESM module shared with the production server
import { createCensus } from './server/census.mjs';
import { GAMES } from './src/lib/games';
import { GLYPHS } from './src/lib/glyphs';
import { manifest, tiles } from './src/lib/family';

// The same Census forwarder the production server uses (with no target it counts nothing), so
// dev and prod answer /_e.js and /_e alike.
function census(): Plugin {
  const handle = createCensus({ site: 'aale-spiele' });
  const middleware = async (req: any, res: any, next: (error?: unknown) => void) => {
    try {
      if (await handle(req, res)) return;
      next();
    } catch (error) {
      next(error);
    }
  };
  return {
    name: 'aale-spiele-census',
    configureServer: (server) => void server.middlewares.use(middleware),
    configurePreviewServer: (server) => void server.middlewares.use(middleware),
  };
}

// Dashboard's manifest and the games as Atrium's tile draws them, written from the list into the
// build (src/lib/family.ts); the production server reads both from dist/.
function family(): Plugin {
  return {
    name: 'aale-spiele-family',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'ewo.config.json', source: `${JSON.stringify(manifest(GAMES), null, 2)}\n` });
      this.emitFile({ type: 'asset', fileName: 'games.json', source: JSON.stringify(tiles(GAMES, GLYPHS)) });
    },
  };
}

// public/boot.js runs before the first paint (the language, the splash). As a file it would put a network
// round trip in front of the first pixel, which an installed app shows as a white screen, so the build
// writes it into the page (Fundus's pattern). The server allows it by its hash (server/server.mjs).
function inlineBoot(): Plugin {
  return {
    name: 'aale-spiele-inline-boot',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      async handler(html) {
        const tag = '<script src="/boot.js"></script>';
        if (!html.includes(tag)) throw new Error('index.html no longer loads /boot.js the same way');
        const code = await readFile('public/boot.js', 'utf8');
        if (/<\/script/i.test(code)) throw new Error('boot.js holds a </script and cannot be inlined');
        return html.replace(tag, () => `<script>\n${code.trimEnd()}\n    </script>`);
      },
    },
  };
}

export default defineConfig({
  plugins: [svelte(), census(), family(), inlineBoot()],
  // 5600 is the NAS port; locally Libretto's dev server holds it (its Spotify redirect URI).
  server: { port: 5620, strictPort: true },
  preview: { port: 5621, strictPort: true },
  build: {
    target: 'es2022',
    // Browsers with native light-dark(): the default target makes Lightning CSS resolve the
    // tokens once at :root (Folio's finding), and the page relies on them following the theme.
    cssTarget: ['chrome123', 'safari17.5', 'firefox120'],
  },
});
