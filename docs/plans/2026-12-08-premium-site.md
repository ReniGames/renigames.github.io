# Premium studio site (2026-12-08)

## Goal

Replace the old one-page static site with a premium, mobile-first studio site that can hold many games. Jelly Home is the first.

## Decisions

- **Stack:** Astro (static) + GSAP/ScrollTrigger + Lenis, chosen by the user. Hosted on GitHub Pages via an Actions workflow.
- **Design:** light editorial look. Warm paper background, ink type, Geist + Instrument Serif italic accents, game art doing the talking. A dark neon/glass direction was tried and rejected as "AI-looking".
- **Many games:** each game is one md file in a typed content collection. The home index, `/games/` and `/<slug>/` all render from it.
- **Protected URLs:** `app-ads.txt` and `jelly-home/privacy.html` stay byte-identical, copied by a build integration and checked in CI.
- **Domain move:** `SITE` is defined in one place, ready for renigames.com.

## Steps

- [x] Astro scaffold, content collection, layouts and components
- [x] Home, game page, games list, credits and 404
- [x] Motion: line reveals, parallax stage, pinned story, horizontal gallery, word fill, reduced-motion fallbacks
- [x] SEO: canonical, Open Graph, Twitter card, JSON-LD, sitemap, robots, manifest, favicons
- [x] Verified at 390x844 and 1440x900 (temporary preview branch)
- [x] CI: build, `tools/check.py`, html-validate, Lighthouse; deploy workflow
- [ ] Merge sequence (needs the user's approval):
  1. `gh api -X PUT repos/ReniGames/renigames.github.io/pages -f build_type=workflow`
  2. `curl -sI` both protected URLs (expect 200; if they fail, switch back to `legacy`)
  3. `gh pr merge --squash`
  4. Watch the deploy, then curl both protected URLs again and compare the bytes with `main`
