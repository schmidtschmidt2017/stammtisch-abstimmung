"""Erzeugt die 4 vordefinierten Hintergrundbilder (Feature 022).

Alles rein rechnerisch (numpy + Pillow), keine fremden Fotos:
abendrot, wald, lichter, wellen. Aufruf: python make_backgrounds.py <zielordner>
"""
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1920, 1200
rng = np.random.default_rng(22)


def hex_rgb(value):
    value = value.lstrip("#")
    return np.array([int(value[i : i + 2], 16) for i in (0, 2, 4)], dtype=np.float32)


def vertical_gradient(stops):
    """stops: Liste (position 0..1, '#rrggbb'). Liefert H x W x 3 float."""
    ys = np.linspace(0, 1, H)
    out = np.zeros((H, 3), dtype=np.float32)
    positions = [p for p, _ in stops]
    colors = [hex_rgb(c) for _, c in stops]
    for ch in range(3):
        out[:, ch] = np.interp(ys, positions, [c[ch] for c in colors])
    return np.repeat(out[:, None, :], W, axis=1)


def ridge(base, amplitude, seed, octaves=5, roughness=0.5):
    """Weiche Huegellinie (y-Werte je x-Spalte) aus ueberlagerten Sinuswellen."""
    r = np.random.default_rng(seed)
    xs = np.linspace(0, 1, W)
    y = np.zeros(W)
    amp, freq = 1.0, 1.5
    for _ in range(octaves):
        phase = r.uniform(0, 2 * math.pi)
        y += amp * np.sin(xs * freq * 2 * math.pi + phase)
        amp *= roughness
        freq *= 2.1
    y = y / np.max(np.abs(y))
    return base + amplitude * y


def fill_below(img, line, color, alpha=1.0, feather=1.5):
    ys = np.arange(H)[:, None]
    mask = np.clip((ys - line[None, :]) / feather + 0.5, 0, 1) * alpha
    img[:] = img * (1 - mask[..., None]) + hex_rgb(color) * mask[..., None]


def add_grain(img, strength=3.0):
    img += rng.normal(0, strength, img.shape[:2])[..., None]


def save(img, path):
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(path, quality=84, optimize=True, progressive=True)


def glow(img, cx, cy, radius, color, strength):
    yy, xx = np.mgrid[0:H, 0:W]
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / radius
    m = np.exp(-(d**2)) * strength
    img[:] = img * (1 - m[..., None]) + hex_rgb(color) * m[..., None]


def abendrot(path):
    img = vertical_gradient([(0, "#27315e"), (0.28, "#5b4b8a"), (0.5, "#c97b84"), (0.64, "#f2b27c"), (0.72, "#f9d9a8"), (1, "#f9d9a8")])
    glow(img, W * 0.66, H * 0.6, 520, "#ffd9a0", 0.55)
    glow(img, W * 0.66, H * 0.6, 90, "#fff4dc", 0.95)
    layers = [
        (0.63, 40, "#b77a8f", 11),
        (0.68, 55, "#8f5f86", 12),
        (0.75, 60, "#674a7a", 13),
        (0.83, 70, "#46366a", 14),
        (0.92, 60, "#2c2550", 15),
    ]
    for base, amp, color, seed in layers:
        fill_below(img, ridge(H * base, amp, seed), color, feather=2.0)
    add_grain(img)
    save(img, path)


def pine_line(ground, tree_h, seed, gap):
    """Oberkante einer Reihe Tannen (gestufte Dreiecke) ueber der Bodenlinie."""
    r = np.random.default_rng(seed)
    top = ground.copy()
    x = r.uniform(0, gap)
    while x < W:
        h = tree_h * r.uniform(0.75, 1.25)
        half = h * 0.32
        cx = int(x)
        g = ground[min(max(cx, 0), W - 1)]
        for dx in range(-int(half), int(half) + 1):
            px = cx + dx
            if 0 <= px < W:
                rel = abs(dx) / half
                # drei Stufen: Zacken an den Seiten
                tier = (1 - rel) * h
                tier -= (rel * 3 % 1) * h * 0.08
                top[px] = min(top[px], g - tier)
        x += gap * r.uniform(0.6, 1.4)
    return top


def wald(path):
    img = vertical_gradient([(0, "#cfe3e8"), (0.5, "#eaf0e6"), (1, "#eaf0e6")])
    glow(img, W * 0.3, H * 0.22, 600, "#fbf6e4", 0.6)
    layers = [
        (0.45, 70, "#b9cfca", 21, 0),
        (0.55, 70, "#98b8af", 22, 0),
        (0.66, 50, "#739d8f", 23, 70),
        (0.77, 40, "#507e6c", 24, 110),
        (0.90, 30, "#30594a", 25, 170),
    ]
    for base, amp, color, seed, tree_h in layers:
        ground = ridge(H * base, amp, seed, roughness=0.45)
        line = pine_line(ground, tree_h, seed + 100, tree_h * 0.5) if tree_h else ground
        fill_below(img, line, color, feather=1.5)
        ys = np.arange(H)[:, None]
        fog = np.exp(-(((ys - (ground[None, :] + 50)) / 60.0) ** 2)) * 0.3
        img[:] = img * (1 - fog[..., None]) + hex_rgb("#eef3ee") * fog[..., None]
    add_grain(img, 2.5)
    save(img, path)


def lichter(path):
    img = vertical_gradient([(0, "#16152f"), (0.55, "#2f1f47"), (1, "#4a2443")])
    glow(img, W * 0.5, H * 1.1, 900, "#7a3c52", 0.5)
    palette = ["#ffc35a", "#ff9e45", "#ff7a5c", "#ffd98a", "#f58bb0"]
    r = np.random.default_rng(33)
    yy, xx = np.mgrid[0:H, 0:W]
    light = np.zeros((H, W, 3), dtype=np.float32)
    for count, size, soft, power in [(18, (70, 140), 0.55, 0.32), (40, (28, 60), 0.35, 0.45), (90, (6, 16), 0.5, 0.8)]:
        for _ in range(count):
            x = r.uniform(-50, W + 50)
            garland = H * 0.38 + 150 * math.sin(x / W * 2.4 * math.pi + 0.6)
            y = r.normal(garland, H * 0.16)
            s = r.uniform(*size)
            x0, x1 = int(max(0, x - s * 1.5)), int(min(W, x + s * 1.5))
            y0, y1 = int(max(0, y - s * 1.5)), int(min(H, y + s * 1.5))
            if x0 >= x1 or y0 >= y1:
                continue
            d = np.sqrt((xx[y0:y1, x0:x1] - x) ** 2 + (yy[y0:y1, x0:x1] - y) ** 2) / s
            # Bokeh-Scheibe: flach mit weichem Rand
            disc = np.clip((1 - d) / soft, 0, 1) ** 1.5 * power
            color = hex_rgb(palette[r.integers(len(palette))])
            light[y0:y1, x0:x1] += disc[..., None] * color
    img = 255 - (255 - img) * (1 - np.clip(light / 255, 0, 1))
    add_grain(img, 2.5)
    save(img, path)


def wellen(path):
    img = vertical_gradient([(0, "#f6efe4"), (1, "#f3e6d6")])
    glow(img, W * 0.8, H * 0.15, 700, "#fffaf2", 0.7)
    bands = [
        (0.30, "#cfe6dc"),
        (0.42, "#a9d6c8"),
        (0.54, "#f5c9a8"),
        (0.66, "#ee9f8a"),
        (0.78, "#7fbfb2"),
        (0.90, "#4f9a92"),
    ]
    xs = np.linspace(0, 1, W)
    for index, (base, color) in enumerate(bands):
        phase = index * 0.9
        line = H * base + 70 * np.sin(xs * 2 * math.pi * 0.9 + phase) + 30 * np.sin(xs * 2 * math.pi * 2.3 + phase * 1.7)
        # weicher Schatten oberhalb jeder Welle
        ys = np.arange(H)[:, None]
        shadow = np.clip(1 - (line[None, :] - ys) / 30.0, 0, 1) * (ys < line[None, :]) * 0.12
        img[:] = img * (1 - shadow[..., None])
        fill_below(img, line, color, feather=1.5)
    add_grain(img, 2.0)
    save(img, path)


if __name__ == "__main__":
    target = Path(sys.argv[1])
    target.mkdir(parents=True, exist_ok=True)
    for name, fn in [("abendrot", abendrot), ("wald", wald), ("lichter", lichter), ("wellen", wellen)]:
        fn(target / f"{name}.jpg")
        print(name, (target / f"{name}.jpg").stat().st_size // 1024, "KB")
