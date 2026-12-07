# renigames.github.io

The ReniGames studio website: <https://renigames.github.io>.

Built with [Astro](https://astro.build) (static output), [GSAP](https://gsap.com) with ScrollTrigger, and [Lenis](https://lenis.darkroom.engineering) smooth scroll. It is deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.

## Do not move or edit

AdMob, the Jelly Home app and its store listing use these URLs:

| File | URL |
|---|---|
| `app-ads.txt` | https://renigames.github.io/app-ads.txt |
| `jelly-home/privacy.html` | https://renigames.github.io/jelly-home/privacy.html |
| `jelly-home/icon.png` | https://renigames.github.io/jelly-home/icon.png |

They live at the repo root, outside `src/` and `public/`. The `protectedFiles()` integration in `astro.config.mjs` copies them into `dist/` byte for byte, and the build fails if a page would take their path. `tools/check.py` fails CI if the copies in `dist/` differ from `origin/main`.

## Commands

| Command | What |
|---|---|
| `npm ci` | Install |
| `npm run dev` | Dev server at http://localhost:4321 |
| `npm run build` | Build to `dist/` |
| `npm run check` | Build, then run `tools/check.py` |
| `npx html-validate "dist/**/*.html"` | HTML validation (also runs in CI) |

CI (`.github/workflows/site-checks.yml`) runs the build, `tools/check.py`, html-validate and Lighthouse (mobile) on every PR.

## Layout

| Path | What |
|---|---|
| `src/content/games/*.md` | One file per game: the single source for the home page, `/games/` and `/<slug>/` |
| `src/content.config.ts` | Game schema (zod). A `released` game must have a `storeUrl` |
| `src/pages/index.astro` | Home: hero, parallax stage, pinned story, games index, studio, contact, privacy |
| `src/pages/[slug]/index.astro` | Game page template |
| `src/pages/games/index.astro` | All games |
| `src/pages/credits.astro`, `404.astro` | Credits, not found |
| `src/layouts/Base.astro` | Head, SEO, Open Graph, JSON-LD, nav, footer |
| `src/components/` | Nav, Footer, Button, StatusPill, StoreButton |
| `src/styles/global.css` | Design tokens and shared components |
| `src/scripts/motion.ts` | All motion. Respects `prefers-reduced-motion`; pages read fine without JS |
| `src/assets/` | Source images (Astro converts them to AVIF and WebP) |
| `public/` | Favicons, OG image, manifest, robots.txt, font licenses |

## Add a game

1. Put its art in `src/assets/games/<slug>/` (icon, cover, screenshots, optional world images).
2. Copy `src/content/games/jelly-home.md` to `src/content/games/<slug>.md` and fill it in. Set `order` to place it in lists.
3. Publish its privacy policy as a plain HTML file at `<slug>/privacy.html` at the repo root, add it to `PROTECTED` in `astro.config.mjs` and `tools/check.py`, and set `privacyUrl`.
4. `npm run check`. The page appears at `/<slug>/`.

## Go live on Google Play

In the game's md file, set `status: released` and `storeUrl: https://play.google.com/store/apps/details?id=…`. The store button turns into a live link everywhere.

## Move to renigames.com

1. Change `SITE` in `astro.config.mjs` (canonical URLs, Open Graph, sitemap and JSON-LD all follow it).
2. Add `public/CNAME` containing `renigames.com` and set the custom domain under Settings → Pages.
3. AdMob reads `app-ads.txt` from the developer website in the Play listing: update that field too, and keep the old URLs working until the listing points at the new domain.

## Credits

Art, font and code licenses are listed on [/credits/](https://renigames.github.io/credits/). Font licenses are in `public/licenses/`.
