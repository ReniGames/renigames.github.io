"""Site checks. Run before every PR: python tools/check.py

1. Protected files (AdMob app-ads.txt, Jelly Home privacy policy, old icon)
   are byte-identical to origin/main.
2. Every local href/src/srcset in every HTML page resolves to a file.
3. Every page has lang, title, description, canonical, viewport, favicon;
   index.html also has absolute Open Graph image, Twitter card and JSON-LD.
4. Every <img> has an alt attribute plus width and height (no layout shift).
5. JSON-LD and the web manifest parse.
"""
import json
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
PROTECTED = ["app-ads.txt", "jelly-home/privacy.html", "jelly-home/icon.png"]
errors = []


def fail(msg):
    errors.append(msg)


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = []
        self.jsonld = []
        self._in_ld = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        self.tags.append((tag, a))
        if tag == "script" and a.get("type") == "application/ld+json":
            self._in_ld = True
            self.jsonld.append("")

    def handle_endtag(self, tag):
        if tag == "script":
            self._in_ld = False

    def handle_data(self, data):
        if self._in_ld:
            self.jsonld[-1] += data


def local_target(page, url):
    url = url.split("#")[0].split("?")[0]
    if not url or re.match(r"^[a-z]+:", url) or url.startswith("//"):
        return None
    base = SITE if url.startswith("/") else page.parent
    target = (base / url.lstrip("/")).resolve()
    if target.is_dir():
        target = target / "index.html"
    return target


# 1. protected files
for f in PROTECTED:
    r = subprocess.run(["git", "-C", str(SITE), "diff", "--quiet", "origin/main", "--", f])
    if r.returncode != 0:
        fail(f"protected file changed: {f}")
    if not (SITE / f).is_file():
        fail(f"protected file missing: {f}")

pages = [p for p in SITE.rglob("*.html") if ".git" not in p.parts and "tools" not in p.parts]
for page in pages:
    rel = page.relative_to(SITE).as_posix()
    if rel in PROTECTED:
        continue
    p = Page()
    p.feed(page.read_text(encoding="utf-8"))
    tags = p.tags

    # 2. links
    for tag, a in tags:
        urls = [a[k] for k in ("href", "src") if a.get(k)]
        if a.get("srcset"):
            urls += [part.strip().split(" ")[0] for part in a["srcset"].split(",")]
        if tag == "meta" and a.get("content", "").startswith("/"):
            urls.append(a["content"])
        for u in urls:
            t = local_target(page, u)
            if t is not None and not t.exists():
                fail(f"{rel}: broken local link {u}")

    # 3. head
    html = next((a for t, a in tags if t == "html"), {})
    if not html.get("lang"):
        fail(f"{rel}: <html> has no lang")
    if not any(t == "title" for t, _ in tags):
        fail(f"{rel}: no <title>")
    metas = {a.get("name") or a.get("property"): a.get("content", "") for t, a in tags if t == "meta"}
    links = {a.get("rel"): a.get("href", "") for t, a in tags if t == "link"}
    for name in ("description", "viewport"):
        if not metas.get(name):
            fail(f"{rel}: no meta {name}")
    if "icon" not in links:
        fail(f"{rel}: no favicon link")
    if rel != "404.html" and "canonical" not in links:
        fail(f"{rel}: no canonical")
    if rel == "index.html":
        for prop in ("og:title", "og:description", "og:url", "og:image", "og:type", "twitter:card"):
            if not metas.get(prop):
                fail(f"{rel}: no {prop}")
        if not metas.get("og:image", "").startswith("https://"):
            fail(f"{rel}: og:image must be absolute")
        if "manifest" not in links:
            fail(f"{rel}: no manifest link")
        if not p.jsonld:
            fail(f"{rel}: no JSON-LD")

    # 4. images
    for tag, a in tags:
        if tag == "img":
            if "alt" not in a:
                fail(f"{rel}: <img src={a.get('src')}> has no alt")
            if not (a.get("width") and a.get("height")):
                fail(f"{rel}: <img src={a.get('src')}> has no width/height")

    # 5. JSON-LD
    for block in p.jsonld:
        try:
            json.loads(block)
        except ValueError as e:
            fail(f"{rel}: bad JSON-LD ({e})")

try:
    json.loads((SITE / "site.webmanifest").read_text(encoding="utf-8"))
except (OSError, ValueError) as e:
    fail(f"site.webmanifest: {e}")
for f in ("robots.txt", "sitemap.xml", ".nojekyll", "favicon.ico", "404.html"):
    if not (SITE / f).exists():
        fail(f"missing {f}")

if errors:
    print("\n".join("FAIL " + e for e in errors))
    sys.exit(1)
print(f"OK: {len(pages)} pages checked, protected files unchanged")
