// @ts-check
import { copyFile, mkdir, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// The one place the domain lives. Moving to renigames.com = change this line + add public/CNAME.
const SITE = 'https://renigames.github.io';

// Files that AdMob, the Jelly Home app and its store listing link to.
// They stay at the repo root, untouched, and are copied byte-for-byte into the build.
const PROTECTED = ['app-ads.txt', 'jelly-home/privacy.html', 'jelly-home/icon.png'];

/** @returns {import('astro').AstroIntegration} */
function protectedFiles() {
  return {
    name: 'renigames:protected-files',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = new URL('./', import.meta.url);
        for (const rel of PROTECTED) {
          const out = new URL(rel, dir);
          const exists = await access(out).then(() => true, () => false);
          if (exists) throw new Error(`Build emitted ${rel}; that path is reserved for the protected copy.`);
          await mkdir(new URL('./', out), { recursive: true });
          await copyFile(fileURLToPath(new URL(rel, root)), fileURLToPath(out));
          logger.info(`copied protected ${rel}`);
        }
      },
    },
  };
}

export default defineConfig({
  site: SITE,
  base: process.env.PREVIEW_BASE ?? '/',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  integrations: [
    sitemap({ filter: (page) => !/^\/404\/?$/.test(new URL(page).pathname) }),
    protectedFiles(),
  ],
  image: { responsiveStyles: false },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
});
