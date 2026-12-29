"""Weaves the rug pieces in ../img, one pixel per knot. Needs Pillow. Usage: python3 make_rug.py"""
from pathlib import Path
from PIL import Image
from rug import *

OUT = Path(__file__).parent.parent / "img"
RGB = {c: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,) for c, h in PALETTE.items()} | {" ": (0, 0, 0, 0)}


def save(rug, name):
    im = Image.new("RGBA", (rug.w, rug.h))
    im.putdata([RGB[c] for row in rug.k for c in row])
    im.quantize(16).save(OUT / f"{name}.png", optimize=True)


# The border, sliced 18 knots from each edge by border-image. Between the slices
# the pattern repeats every 15 knots, so any size of wall comes out whole.
b = Rug(21 + 15 * 3, 21 + 15 * 3, " ")
b.border("tlrb")
for y in range(18, b.h - 18):
    for x in range(18, b.w - 18):
        b.k[y][x] = " "
save(b, "rug-border")

f = Rug(18, 18)
f.lattice(x0=4, y0=4)
f.lattice(x0=4 - 18, y0=4 - 18)
save(f, "rug-field")

m = Rug(169, 125, " ")
m.medallion(84, 62, 84, 62, 3, [(1, "n"), (.94, "c"), (.9, "d"), (.8, "g"), (.77, "n"), (.62, "r")])
for sx in (-1, 1):
    m.stamp(STAR, 84 + sx * 57, 62)
    m.stamp(BUD, 84 + sx * 67, 62)
for sy in (-1, 1):
    m.stamp(STAR, 84, 62 + sy * 42)
save(m, "rug-medallion")

n = Rug(144, 65, " ")
n.cartouche(0, 0, 144, 65, [(0, "c"), (1, "n"), (3, "g"), (4, "n")])
left = (144 - text_width("LIFSHITS", 3, 2)) // 2
n.text("GEORGY", left, 10, 3, "c", 3)
n.text("LIFSHITS", left, 34, 3, "c", 2)
n.stamp(GOAT, left + text_width("GEORGY", 3, 3) + 13, 20)
save(n, "rug-name")
