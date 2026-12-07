# renigames.github.io

ReniGames studio website and game privacy policies. Plain static HTML, CSS and a small vanilla JS file, served by GitHub Pages from `main` (no build step).

## Do not move or edit

These URLs are used by AdMob, the Jelly Home app and its store listing:

- `app-ads.txt` → https://renigames.github.io/app-ads.txt
- `jelly-home/privacy.html` → https://renigames.github.io/jelly-home/privacy.html
- `jelly-home/icon.png`

`tools/check.py` fails if any of them differ from `origin/main`.

## Layout

| Path | What |
|---|---|
| `index.html` | Home: hero with parallax, Jelly Home, worlds, screenshots, games, studio, contact, privacy |
| `credits.html` | Art, font and license credits |
| `404.html` | Not found page (root-relative paths, served at any URL) |
| `assets/css/site.css` | All styles (design tokens at the top) |
| `assets/js/site.js` | Nav, scroll reveal, parallax, tilt, copy email. Optional: the page works without it |
| `assets/img/` | WebP images built by `tools/build_assets.py` |
| `assets/fonts/` | Fredoka and Nunito (SIL OFL 1.1) |
| `tools/` | Asset build and site checks |

## Working on it

```
python tools/build_assets.py ../jelly-home   # rebuild images from the game repo
python tools/check.py                        # run before every PR
python -m http.server 8765                   # preview at http://127.0.0.1:8765
```

CI (`.github/workflows/site-checks.yml`) runs the checks, html-validate and Lighthouse on every PR.

## When Jelly Home is live on Google Play

In `index.html`, replace the `store--soon` `<span>` with the link in the comment above it, and change the "Coming soon" badge and tag.

## Moving to renigames.com

1. Add a `CNAME` file containing `renigames.com` and set the domain in the repo's Pages settings (DNS: GitHub Pages A/AAAA records).
2. Replace `https://renigames.github.io` with `https://renigames.com` in `index.html`, `credits.html`, `robots.txt` and `sitemap.xml` (canonical, Open Graph and JSON-LD URLs).
3. GitHub redirects the old `github.io` addresses to the new domain, so the privacy and app-ads.txt URLs keep working. Update them in the Play listing and AdMob anyway.
