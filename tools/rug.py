"""A rug, one knot per grid cell. Colours are single letters, see PALETTE."""

PALETTE = {
    "r": "#9c2226",  # madder red, the field
    "d": "#741820",  # dark red
    "n": "#1c2342",  # indigo
    "c": "#ead9b4",  # undyed wool
    "g": "#cf9a45",  # saffron
    "m": "#7fd9b0",  # mint, the colour of the TV
    "b": "#4d6b93",  # faded blue
}

GLYPHS = {
    "G": "01110 10001 10000 10111 10001 10001 01110",
    "E": "11111 10000 10000 11110 10000 10000 11111",
    "O": "01110 10001 10001 10001 10001 10001 01110",
    "R": "11110 10001 10001 11110 10100 10010 10001",
    "Y": "10001 10001 01010 00100 00100 00100 00100",
    "L": "10000 10000 10000 10000 10000 10000 11111",
    "I": "111 010 010 010 010 010 111",
    "F": "11111 10000 10000 11110 10000 10000 10000",
    "S": "01111 10000 10000 01110 00001 00001 11110",
    "H": "10001 10001 10001 11111 10001 10001 10001",
    "T": "11111 00100 00100 00100 00100 00100 00100",
}

FLOWER = ["..g..", ".gcg.", "gcncg", ".gcg.", "..g.."]
BUD = [".m.", "mcm", ".m."]
STAR = [
    "...c...c...",
    "...cc.cc...",
    "...cgcgc...",
    "cccggcggccc",
    ".cggnnnggc.",
    "..ccnmncc..",
    ".cggnnnggc.",
    "cccggcggccc",
    "...cgcgc...",
    "...cc.cc...",
    "...c...c...",
]
CROSS = ["..b..", ".bcb.", "bcgcb", ".bcb.", "..b.."]
GOAT = [
    "....ccccc......",
    "...cc...cc.....",
    "...c.....cc....",
    "..........ccc..",
    "..........cncc.",
    "c.........cccc.",
    "cc.......ccc.c.",
    ".cccccccccc..c.",
    "..cgcgcgccc....",
    "..ccccccccc....",
    "..cccccccc.....",
    "..cc.....cc....",
    "..c.c....c.c...",
    "..c.c....c.c...",
    "..c.c....c.c...",
]


class Rug:
    def __init__(self, w, h, fill="r"):
        self.w, self.h = w, h
        self.k = [[fill] * w for _ in range(h)]

    def set(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.k[y][x] = c

    def rect(self, x, y, w, h, c):
        for j in range(y, y + h):
            for i in range(x, x + w):
                self.set(i, j, c)

    def stamp(self, art, cx, cy, flip=False):
        h, w = len(art), len(art[0])
        for j, row in enumerate(art):
            for i, c in enumerate(row[::-1] if flip else row):
                if c != ".":
                    self.set(cx - w // 2 + i, cy - h // 2 + j, c)

    def medallion(self, cx, cy, rx, ry, step, bands):
        """A stepped diamond. bands: [(size as a share of the radius, colour)], big to small."""
        for size, c in bands:
            for j in range(-ry, ry + 1):
                for i in range(-rx, rx + 1):
                    a = (abs(i) // step) * step / rx
                    b = (abs(j) // step) * step / ry
                    if a + b < size:
                        self.set(cx + i, cy + j, c)

    def cartouche(self, x, y, w, h, bands):
        """A panel with stepped corners. bands: [(inset, colour)]."""
        for inset, c in bands:
            for j in range(inset, h - inset):
                edge = min(j - inset, h - inset - 1 - j)
                cut = max(0, 9 - (edge // 3) * 3)
                self.rect(x + inset + cut, y + j, w - 2 * (inset + cut), 1, c)

    def text(self, s, x, y, scale, c, gap=3):
        for ch in s:
            g = grow(GLYPHS[ch].split(), scale)
            for j, row in enumerate(g):
                for i, on in enumerate(row):
                    if on:
                        self.set(x + i, y + j, c)
            x += len(g[0]) + gap

    def border(self, sides="tlr"):
        """Guard stripes and a band of stars, mitred at the corners."""
        depth = ["n", "c", "d", "d"] + ["n"] * 13 + ["d", "d", "c", "n", "g"]
        for y in range(self.h):
            for x in range(self.w):
                d = min(
                    y if "t" in sides else 999,
                    self.h - 1 - y if "b" in sides else 999,
                    x if "l" in sides else 999,
                    self.w - 1 - x if "r" in sides else 999,
                )
                if d < len(depth):
                    self.k[y][x] = depth[d]
                    # the "running dog" teeth on the two dark red stripes
                    along = x if d in (y, self.h - 1 - y) else y
                    if depth[d] == "d" and (along + d) % 4 == 0:
                        self.k[y][x] = "g"
        # stars every 15 knots: a rug 21 + 15n knots wide comes out even
        m, r, b = 10, self.w - 11, self.h - 11
        for p in range(m, self.w, 15):
            for y in [m] * ("t" in sides) + [b] * ("b" in sides):
                self.stamp(STAR, p, y)
                if p < r:
                    self.stamp(BUD, p + 7, y)
        for p in range(m, self.h, 15):
            for x in [m] * ("l" in sides) + [r] * ("r" in sides):
                self.stamp(STAR, x, p)
                if p < b or "b" not in sides:
                    self.stamp(BUD, x, p + 7)

    def lattice(self, dx=18, dy=9, x0=0, y0=0):
        for j, y in enumerate(range(y0, self.h + dy, dy)):
            for i, x in enumerate(range(x0 + (j % 2) * dx // 2, self.w + dx, dx)):
                self.stamp(FLOWER if (i + j) % 2 else CROSS, x, y)

    def paths(self, size, base, lap=0.35):
        """One SVG path per colour. Runs overlap a little so no seams show when scaled."""
        out = {}
        for y, row in enumerate(self.k):
            x = 0
            while x < self.w:
                c, s = row[x], x
                while x < self.w and row[x] == c:
                    x += 1
                if c != base:
                    X, Y, L = s * size, y * size, (x - s) * size + lap
                    out.setdefault(c, []).append(f"M{X:g} {Y:g}h{L:g}v{size + lap:g}h-{L:g}z")
        return "".join(f'<path fill="{PALETTE[c]}" d="{"".join(p)}"/>' for c, p in out.items())


def grow(rows, n):
    """Scale a glyph up and step its outer corners, the way a weaver rounds a letter."""
    src = [[c == "1" for c in r] for r in rows]
    h, w = len(src), len(src[0])
    at = lambda x, y: 0 <= x < w and 0 <= y < h and src[y][x]
    out = [[False] * (w * n) for _ in range(h * n)]
    for y in range(h):
        for x in range(w):
            for j in range(n):
                for i in range(n):
                    on = src[y][x]
                    sx, sy = (-1 if i == 0 else 1 if i == n - 1 else 0), (-1 if j == 0 else 1 if j == n - 1 else 0)
                    if not on and sx and sy and at(x + sx, y) and at(x, y + sy) and not at(x - sx, y) and not at(x, y - sy):
                        on = True
                    out[y * n + j][x * n + i] = on
    return out


def text_width(s, scale, gap=3):
    return sum(len(GLYPHS[c].split()[0]) * scale + gap for c in s) - gap
