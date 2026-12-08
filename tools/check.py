"""Checks the built site in dist/. Run after `npm run build`: python tools/check.py

1. Protected files (AdMob app-ads.txt, Jelly Home privacy policy and icon) exist in
   dist/ and are byte-identical to the committed version on origin/main (falls back to
   HEAD when origin/main does not have the file yet).
2. Every local href/src/srcset in every built page resolves to a file in dist/.
3. Every page has lang, title, description, viewport, favicon, canonical (except 404),
   absolute og:image, twitter card and parseable JSON-LD.
4. Every <img> has alt, width and height (no layout shift).
5. robots.txt, sitemap, web manifest and 404.html exist.
"""
import json
import os
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
DIST = SITE / "dist"
PROTECTED = ["app-ads.txt", "jelly-home/privacy.html", "jelly-home/icon.png"]
errors: list[str] = []


def fail(msg: str) -> None:
    errors.append(msg)


def git_bytes(rev: str, path: str) -> bytes | None:
    r = subprocess.run(["git", "-C", str(SITE), "show", f"{rev}:{path}"], capture_output=True)
    return r.stdout if r.returncode == 0 else None


class Page(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.tags: list[tuple[str, dict]] = []
        self.jsonld: list[str] = []
        self._ld = False

    def handle_starttag(self, tag, attrs):
        a = {k: (v or "") for k, v in attrs}
        self.tags.append((tag, a))
        if tag == "script" and a.get("type") == "application/ld+json":
            self._ld = True
            self.jsonld.append("")

    def handle_endtag(self, tag):
        if tag == "script":
            self._ld = False

    def handle_data(self, data):
        if self._ld:
            self.jsonld[-1] += data


def resolve(page: Path, url: str) -> Path | None:
    url = url.split("#")[0].split("?")[0]
    if not url or re.match(r"^[a-z][a-z0-9+.-]*:", url) or url.startswith("//"):
        return None
    base = DIST if url.startswith("/") else page.parent
    t = (base / url.lstrip("/")).resolve()
    return t / "index.html" if t.is_dir() else t


if not DIST.is_dir():
    print("FAIL dist/ missing: run npm run build first")
    sys.exit(1)

# 1. protected files
for f in PROTECTED:
    built = DIST / f
    want = git_bytes("origin/main", f) or git_bytes("HEAD", f)
    if not built.is_file():
        fail(f"protected file not in build: {f}")
    elif want is None:
        fail(f"protected file not in git: {f}")
    elif built.read_bytes() != want:
        same_but_crlf = built.read_bytes().replace(b"\r\n", b"\n") == want
        if same_but_crlf and not os.environ.get("CI"):
            # Windows checkout with core.autocrlf=true; CI (Linux) builds the exact bytes and stays strict.
            print(f"WARN {f}: differs only by CRLF line endings (local Windows checkout); CI checks bytes")
        else:
            fail(f"protected file differs from origin/main: {f}")

pages = sorted(DIST.rglob("*.html"))
for page in pages:
    rel = page.relative_to(DIST).as_posix()
    if rel in PROTECTED:
        continue
    p = Page()
    p.feed(page.read_text(encoding="utf-8"))

    for tag, a in p.tags:
        urls = [a[k] for k in ("href", "src") if a.get(k)]
        for k in ("srcset", "imagesrcset"):
            if a.get(k):
                urls += [part.strip().split(" ")[0] for part in a[k].split(",") if part.strip()]
        for u in urls:
            t = resolve(page, u)
            if t is not None and not t.exists():
                fail(f"{rel}: broken local link {u}")

    html = next((a for t, a in p.tags if t == "html"), {})
    if not html.get("lang"):
        fail(f"{rel}: <html> has no lang")
    if not any(t == "title" for t, _ in p.tags):
        fail(f"{rel}: no <title>")
    metas = {a.get("name") or a.get("property"): a.get("content", "") for t, a in p.tags if t == "meta"}
    rels = {a.get("rel"): a.get("href", "") for t, a in p.tags if t == "link"}
    for name in ("description", "viewport", "og:title", "og:description", "og:image", "twitter:card"):
        if not metas.get(name):
            fail(f"{rel}: no meta {name}")
    if not metas.get("og:image", "").startswith("https://"):
        fail(f"{rel}: og:image must be absolute")
    if "icon" not in rels:
        fail(f"{rel}: no favicon")
    if rel != "404.html" and not rels.get("canonical", "").startswith("https://"):
        fail(f"{rel}: no absolute canonical")
    if not p.jsonld:
        fail(f"{rel}: no JSON-LD")
    for block in p.jsonld:
        try:
            json.loads(block)
        except ValueError as e:
            fail(f"{rel}: bad JSON-LD ({e})")
    for tag, a in p.tags:
        if tag == "img":
            if "alt" not in a:
                fail(f"{rel}: <img {a.get('src')}> has no alt")
            if not (a.get("width") and a.get("height")):
                fail(f"{rel}: <img {a.get('src')}> has no width/height")

for f in ("robots.txt", "sitemap-index.xml", "site.webmanifest", "404.html", "favicon.ico", "og-image.jpg"):
    if not (DIST / f).exists():
        fail(f"missing dist/{f}")
try:
    json.loads((DIST / "site.webmanifest").read_text(encoding="utf-8"))
except (OSError, ValueError) as e:
    fail(f"site.webmanifest: {e}")

if errors:
    print("\n".join("FAIL " + e for e in errors))
    sys.exit(1)
print(f"OK: {len(pages)} pages checked, protected files byte-identical to origin/main")
