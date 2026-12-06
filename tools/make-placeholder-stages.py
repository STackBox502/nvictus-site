#!/usr/bin/env python3
"""
Generate PLACEHOLDER stage images for the scroll-build hero.

These are flat illustrations, clearly labeled "PLACEHOLDER", so the scroll
effect can be built and tested before the real AI-generated stage renders
exist. Replace the files in public/assets/stages/ with real renders that
follow the spec in README.md (same filenames, same dimensions).

Usage (from repo root):  python3 tools/make-placeholder-stages.py
Requires: Pillow
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = Path(__file__).resolve().parent.parent / "public" / "assets" / "stages"
OUT.mkdir(parents=True, exist_ok=True)

SIZES = {
    "": (1920, 1080),        # stage-N.webp (16:9). Mobile uses a right-biased crop of the same file.
}
LABELS = ["Empty lot", "Foundation", "Framing", "Roof & siding", "Finished home"]


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def font(size):
    for p in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",):
        try:
            return ImageFont.truetype(p, size)
        except OSError:
            pass
    return ImageFont.load_default()


def draw_stage(stage, w, h):
    img = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(img)

    # Sky: dusk gradient that warms slightly as the build progresses.
    top = lerp((38, 44, 56), (44, 46, 60), stage / 4)
    bot = lerp((150, 140, 128), (196, 160, 120), stage / 4)
    horizon = int(h * 0.64)
    for y in range(horizon):
        d.line([(0, y), (w, y)], fill=lerp(top, bot, y / horizon))

    # Distant tree line.
    import math
    for x in range(0, w, 6):
        th = int(h * 0.035 + h * 0.02 * (math.sin(x / 47) + math.sin(x / 13) * 0.4 + 1))
        d.rectangle([x, horizon - th, x + 6, horizon], fill=(52, 60, 52))

    # Ground.
    for y in range(horizon, h):
        t = (y - horizon) / (h - horizon)
        d.line([(0, y), (w, y)], fill=lerp((92, 98, 70), (60, 64, 46), t))

    # House geometry, centered, sized to the shorter side so portrait crops work.
    s = int(min(w, h) * 0.85)
    cx = int(w * 0.6)  # house right of center, like the real renders
    base = horizon + int(s * 0.12)
    hw = int(s * 0.36)          # half width of footprint
    wall_h = int(s * 0.22)
    roof_h = int(s * 0.16)
    left, right = cx - hw, cx + hw
    wall_top = base - wall_h

    soil = (110, 88, 64)
    if stage >= 0:
        # Graded pad.
        d.polygon([(left - 40, base + 18), (right + 40, base + 18),
                   (right + 10, base - 4), (left - 10, base - 4)], fill=soil)
    if stage == 0:
        # Survey stakes + string line.
        for x in (left, right):
            d.rectangle([x - 4, base - 46, x + 4, base + 10], fill=(214, 196, 160))
            d.rectangle([x - 6, base - 50, x + 6, base - 42], fill=(232, 96, 60))
        d.line([(left, base - 40), (right, base - 40)], fill=(240, 236, 220), width=2)
    if stage >= 1:
        # Concrete slab / foundation.
        d.rectangle([left, base - 14, right, base + 10], fill=(170, 168, 160))
        d.rectangle([left, base - 14, right, base - 10], fill=(196, 194, 186))
    if stage == 2:
        # Wall studs + top plate + roof trusses.
        wood = (204, 168, 112)
        for x in range(left, right + 1, int(s * 0.03)):
            d.rectangle([x - 3, wall_top, x + 3, base - 14], fill=wood)
        d.rectangle([left, wall_top - 6, right, wall_top], fill=wood)
        for x in range(left, right + 1, int(s * 0.06)):
            d.line([(left, wall_top), (cx, wall_top - roof_h)], fill=wood, width=5)
            d.line([(right, wall_top), (cx, wall_top - roof_h)], fill=wood, width=5)
            d.line([(x, wall_top), (cx, wall_top - roof_h)], fill=wood, width=3)
    if stage >= 3:
        # Siding + roof.
        siding = (214, 208, 196) if stage == 3 else (226, 220, 208)
        d.rectangle([left, wall_top, right, base - 14], fill=siding)
        for y in range(wall_top + 10, base - 14, 12):
            d.line([(left, y), (right, y)], fill=lerp(siding, (150, 144, 132), 0.35), width=1)
        d.polygon([(left - 30, wall_top + 4), (right + 30, wall_top + 4),
                   (cx, wall_top - roof_h)], fill=(58, 58, 62))
        # Openings.
        win_w, win_h = int(s * 0.07), int(s * 0.08)
        door_w, door_h = int(s * 0.06), int(s * 0.13)
        win_fill = (70, 74, 82) if stage == 3 else (246, 206, 128)
        for wx in (left + int(hw * 0.25), right - int(hw * 0.25) - win_w):
            d.rectangle([wx, wall_top + int(wall_h * 0.25), wx + win_w,
                         wall_top + int(wall_h * 0.25) + win_h], fill=win_fill,
                        outline=(240, 240, 236), width=4)
        d.rectangle([cx - door_w // 2, base - 14 - door_h, cx + door_w // 2, base - 14],
                    fill=(90, 70, 56) if stage == 4 else (120, 110, 100))
    if stage == 4:
        # Driveway and shrubs.
        d.polygon([(cx - 30, base + 10), (cx + 30, base + 10), (cx + 90, h), (cx - 90, h)],
                  fill=(150, 146, 138))
        for x in list(range(left + 20, cx - 60, 52)) + list(range(cx + 80, right - 10, 52)):
            d.ellipse([x - 26, base - 34, x + 26, base + 12], fill=(64, 92, 60))

    # Soften slightly so it reads as an illustration, then label it loudly.
    img = img.filter(ImageFilter.GaussianBlur(0.6))
    d = ImageDraw.Draw(img)
    label = f"PLACEHOLDER  ·  STAGE {stage + 1}: {LABELS[stage].upper()}"
    f = font(max(18, s // 42))
    tw = d.textlength(label, font=f)
    pad = 14
    y = int(h * 0.06) + 64 if h > w else int(h * 0.12)
    d.rectangle([cx - tw / 2 - pad, y - pad, cx + tw / 2 + pad, y + f.size + pad],
                fill=(255, 214, 0))
    d.text((cx - tw / 2, y), label, fill=(20, 20, 20), font=f)
    return img


for suffix, (w, h) in SIZES.items():
    for i in range(5):
        path = OUT / f"stage-{i + 1}{suffix}.webp"
        draw_stage(i, w, h).save(path, "WEBP", quality=72, method=6)
        print(path.relative_to(OUT.parent.parent.parent), path.stat().st_size // 1024, "KB")
