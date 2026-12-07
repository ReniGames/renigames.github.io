"""Builds the web images for the site from the Jelly Home repo.

Usage: python tools/build_assets.py ../jelly-home
Reads store/ and public/assets/ of the Jelly Home checkout and writes
optimized WebP/PNG/ICO files into assets/ and the site root.
Needs Pillow only. Sources and licenses: credits.html.
"""
import json
import sys
from pathlib import Path

from PIL import Image

SITE = Path(__file__).resolve().parent.parent
GAME = Path(sys.argv[1] if len(sys.argv) > 1 else SITE.parent / "jelly-home").resolve()
OUT = SITE / "assets" / "img"
OUT.mkdir(parents=True, exist_ok=True)


def webp(img, name, width=None, quality=82):
    im = img.copy()
    if width and im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    path = OUT / f"{name}.webp"
    im.save(path, "WEBP", quality=quality, method=6)
    print(f"{path.relative_to(SITE)}  {im.size}  {path.stat().st_size // 1024} KB")
    return im.size


sizes = {}

# Parallax layers: dusk forest (CraftPix, OGA-BY 3.0)
story = GAME / "public/assets/story"
for layer in ("dusk-back", "dusk-front"):
    src = story / (layer + (".jpg" if layer.endswith("back") else ".webp"))
    im = Image.open(src)
    im = im.convert("RGBA") if layer.endswith("front") else im.convert("RGB")
    for w in (960, 1920):
        sizes[f"{layer}-{w}"] = webp(im, f"{layer}-{w}", w, 78)

# Jelly characters (GameArt2D, CC0)
jelly = GAME / "public/assets/jelly"
for i in range(6):
    sizes[f"jelly-{i}"] = webp(Image.open(jelly / f"jelly-{i}.png").convert("RGBA"), f"jelly-{i}", 300, 86)
sizes["gloomy"] = webp(Image.open(jelly / "jelly-gray.png").convert("RGBA"), "gloomy", 300, 86)

# Store screenshots
shots = sorted((GAME / "store/screenshots").glob("*.png"))
for s in shots:
    im = Image.open(s).convert("RGB")
    for w in (360, 720):
        sizes[f"{s.stem}-{w}"] = webp(im, f"shot-{s.stem}-{w}", w, 80)

# World backgrounds (portrait), small cards
for i in range(7):
    im = Image.open(GAME / f"public/assets/bg/world-{i}.jpg").convert("RGB")
    sizes[f"world-{i}"] = webp(im, f"world-{i}", 360, 74)

# Feature graphic and icon
fg = Image.open(GAME / "store/feature-graphic.png").convert("RGB")
for w in (640, 1024):
    webp(fg, f"jelly-home-feature-{w}", w, 82)
icon = Image.open(GAME / "store/icon-512.png").convert("RGBA")
webp(icon, "jelly-home-icon", 256, 90)

# Open Graph image 1200x630 (JPG, widest support)
scale = 630 / fg.height
big = fg.resize((round(fg.width * scale), 630), Image.LANCZOS)
left = (big.width - 1200) // 2
og = big.crop((left, 0, left + 1200, 630))
og.save(SITE / "assets/og-image.jpg", "JPEG", quality=86, optimize=True, progressive=True)

# Favicons from the game icon
icon.resize((180, 180), Image.LANCZOS).save(SITE / "apple-touch-icon.png", optimize=True)
icon.resize((192, 192), Image.LANCZOS).save(SITE / "assets/icon-192.png", optimize=True)
icon.save(SITE / "assets/icon-512.png", optimize=True)
icon.save(SITE / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])

print("done")
