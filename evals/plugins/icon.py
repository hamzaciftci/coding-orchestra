#!/usr/bin/env python3
"""Regenerate the seven-bar Coding Orchestra icon with Pillow."""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
SIZE = 1024
SCALE = 2


def mix(start, end, ratio):
    return tuple(round(a + (b - a) * ratio) for a, b in zip(start, end))


def box(x, y, width, height):
    return tuple(v * SCALE for v in (x, y, x + width, y + height))


def draw():
    canvas = Image.new("RGB", (SIZE * SCALE, SIZE * SCALE))
    paint = ImageDraw.Draw(canvas)
    for y in range(canvas.height):
        colour = mix((30, 23, 47), (11, 9, 20), y / canvas.height)
        paint.line((0, y, canvas.width, y), colour)
    glow = Image.new("RGBA", canvas.size)
    light = ImageDraw.Draw(glow)
    light.ellipse(box(-320, -420, 1110, 1010), (110, 86, 207, 105))
    light.ellipse(box(450, 630, 940, 860), (217, 119, 87, 75))
    canvas = Image.alpha_composite(canvas.convert("RGBA"), glow.filter(ImageFilter.GaussianBlur(190 * SCALE)))
    paint = ImageDraw.Draw(canvas)
    # Six specialists surround the tallest bar, the delivery orchestrator.
    for i, height in enumerate((144, 338, 490, 690, 384, 518, 206)):
        colour = mix((148, 124, 255), (255, 151, 96), i / 6)
        x = 512 + (i - 3) * 118 - 42
        paint.rounded_rectangle(box(x, 512 - height // 2, 84, height), 42 * SCALE, colour)
    return canvas.convert("RGB").resize((SIZE, SIZE), Image.Resampling.LANCZOS)


if __name__ == "__main__":
    icon = draw()
    for root in (ROOT, ROOT / "locales/tr"):
        icon.save(root / ".claude-plugin/icon.png", optimize=True)
