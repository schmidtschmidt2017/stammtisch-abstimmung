"""Neutrales Logo der Stammtisch-Abstimmung (Feature 023).

Ein runder Tisch von oben mit sechs Plaetzen; in der Mitte ein Haken fuer
"abgestimmt". Keine Schrift, keine Marke. Aufruf:
python make_logo.py <logo.png> <icon.png>
"""
import math
import sys

from PIL import Image, ImageDraw

S = 2048  # gross zeichnen, dann verkleinern = glatte Kanten
PAPER = (255, 255, 255, 255)
TABLE = (111, 116, 38, 255)  # etwa --color-accent-strong
SEAT = (149, 152, 66, 255)  # etwa --color-accent (Kopfzeile)
HIGHLIGHT = (232, 137, 107, 255)  # warmer Akzent: "deine" Stimme
CHECK = (255, 255, 255, 255)


def draw_logo(size, background=True):
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if background:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.2), fill=PAPER)
    c = S / 2
    table_r = S * 0.25
    seat_r = S * 0.085
    ring = S * 0.375
    for i in range(6):
        angle = -math.pi / 2 + i * math.pi / 3
        x, y = c + ring * math.cos(angle), c + ring * math.sin(angle)
        d.ellipse([x - seat_r, y - seat_r, x + seat_r, y + seat_r], fill=HIGHLIGHT if i == 1 else SEAT)
    d.ellipse([c - table_r, c - table_r, c + table_r, c + table_r], fill=TABLE)
    w = int(S * 0.055)
    points = [(c - table_r * 0.48, c + table_r * 0.02), (c - table_r * 0.12, c + table_r * 0.38), (c + table_r * 0.52, c - table_r * 0.34)]
    d.line(points, fill=CHECK, width=w, joint="curve")
    for x, y in (points[0], points[-1]):
        d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=CHECK)
    return img.resize((size, size), Image.LANCZOS)


if __name__ == "__main__":
    draw_logo(512).save(sys.argv[1], optimize=True)
    draw_logo(256).save(sys.argv[2], optimize=True)
    print("ok")
