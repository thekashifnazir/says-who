"""Small drawing kit for system diagrams. Copy it next to your build.py.

Text is turned into shapes, so the picture looks the same on GitHub, on a site and on a
phone, with no web font. The build stops if text doesn't fit its box, if two boxes overlap,
if an arrow crosses a box or some text, or if text is too faint to read.
Run a build with: uv run --with fonttools --with brotli --with uharfbuzz build.py
"""
import io
from html import escape
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont


def _lum(c):
    v = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    v = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v]
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]


def contrast(a, b):
    hi, lo = sorted((_lum(a), _lum(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


class Face:
    """One font at one weight. Works with .ttf, .woff and .woff2, variable or not."""

    def __init__(self, path, **axes):
        font = TTFont(path)
        if "fvar" in font:
            want = {a.axisTag: axes.get(a.axisTag, a.defaultValue) for a in font["fvar"].axes}
            font = instantiateVariableFont(font, want)
        font.flavor = None
        raw = io.BytesIO()
        font.save(raw)
        self.hb = hb.Font(hb.Face(raw.getvalue()))
        self.upem = self.hb.face.upem
        self.glyphs = font.getGlyphSet()
        self.order = font.getGlyphOrder()

    def shape(self, text):
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(self.hb, buf)
        if any(i.codepoint == 0 for i in buf.glyph_infos):
            raise SystemExit(f"This font is missing a letter in: {text!r}")
        return list(zip(buf.glyph_infos, buf.glyph_positions))

    def width(self, text, size):
        return sum(p.x_advance for _, p in self.shape(text)) * size / self.upem


class Diagram:
    def __init__(self, width, height, faces, ink, side=0):
        """`side` is extra room left and right, so a frame can go round everything without moving it."""
        self.side = side
        self.w, self.h, self.faces, self.ink = width, height, faces, ink
        self.out, self.defs, self.boxes, self.arrows, self.words, self.problems = [], {}, [], [], [], []

    def raw(self, svg):
        self.out.append(svg)

    def rect(self, x, y, w, h, fill, r=16, line=4, stroke=None, dash=None):
        extra = f' stroke-dasharray="{dash}"' if dash else ""
        self.raw(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" stroke="{stroke or self.ink}" stroke-width="{line}"{extra}/>')

    def text(self, x, y, text, face, size, fill, on, anchor="start"):
        """y is the baseline. `on` is the colour behind it, so contrast can be checked."""
        f = self.faces[face]
        width = f.width(text, size)
        x -= {"start": 0, "middle": width / 2, "end": width}[anchor]
        ratio = contrast(fill, on)
        if ratio < 4.5:
            self.problems.append(f"too faint ({ratio:.1f} to 1): {text!r}")
        if x < 0 or x + width > self.w:
            self.problems.append(f"runs off the picture: {text!r}")
        k, pen, uses = size / f.upem, 0, []
        for info, pos in f.shape(text):
            name = f.order[info.codepoint]
            key = (face, name)
            if key not in self.defs:
                pen_ = SVGPathPen(f.glyphs, ntos=lambda n: str(round(n)))
                f.glyphs[name].draw(pen_)
                self.defs[key] = (f"g{len(self.defs)}", pen_.getCommands())
            gid, d = self.defs[key]
            if d:
                uses.append(f'<use href="#{gid}" x="{pen + pos.x_offset}"/>')
            pen += pos.x_advance
        self.raw(f'<g transform="translate({x:.1f} {y:.1f}) scale({k:.4f} {-k:.4f})" fill="{fill}">{"".join(uses)}</g>')
        self.words.append((x, y - size * 0.75, width, size, text))
        return width

    def wrap(self, text, face, size, width):
        lines, now = [], ""
        for word in text.split():
            trial = f"{now} {word}".strip()
            if now and self.faces[face].width(trial, size) > width:
                lines.append(now)
                now = word
            else:
                now = trial
        lines.append(now)
        for line in lines:
            if self.faces[face].width(line, size) > width:
                self.problems.append(f"word too wide for its box: {line!r}")
        return lines

    def para(self, x, y, text, face, size, fill, on, width, lead=1.25):
        """Wraps to width. y is the top. Returns the bottom."""
        for line in self.wrap(text, face, size, width):
            self.text(x, y + size * 0.86, line, face, size, fill, on)
            y += size * lead
        return y

    def chip(self, x, y, text, size, fill, colour, face="bold"):
        """A pill that names who does the step. y is the top. Returns its width."""
        w = self.faces[face].width(text, size) + size * 1.2
        self.raw(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{size * 1.6:.1f}" rx="{size * 0.8:.1f}" fill="{fill}"/>')
        self.text(x + size * 0.6, y + size * 1.15, text, face, size, colour, fill)
        return w

    def box(self, x, y, w, h, fill, title, body="", chip="", sizes=(24, 20, 18), pad=16, text=None, name=None, inside=None):
        """Title, a few words, and who does it. Says so if they don't fit."""
        text = text or self.ink
        big, small, tag = sizes
        self.rect(x, y, w, h, fill)
        self.boxes.append((x, y, w, h, name or title, inside))
        end = self.para(x + pad, y + pad, title, "heavy", big, text, fill, w - pad * 2, 1.12)
        if body:
            end = self.para(x + pad, end + 5, body, "body", small, text, fill, w - pad * 2)
        limit = y + h - pad * 0.7
        if chip:
            top = y + h - pad - tag * 1.6 + 2
            self.chip(x + pad, top, chip, tag, self.ink, "#ffffff")
            limit = top
        if end > limit + 1:
            self.problems.append(f"{title!r} is {end - limit:.0f} too tall for its box")

    def arrow(self, points, colour, line=5, head=11):
        """Straight runs only. The last point is the tip."""
        (x1, y1), (x2, y2) = points[-2:]
        dx, dy = (x2 > x1) - (x2 < x1), (y2 > y1) - (y2 < y1)
        stop = (x2 - dx * head, y2 - dy * head)
        d = "M" + "L".join(f"{x} {y}" for x, y in [*points[:-1], stop])
        self.raw(f'<path class="arrow" d="{d}" fill="none" stroke="{colour}" stroke-width="{line}" stroke-linejoin="round"/>')
        a, b = (x2 - dx * head * 1.5 - dy * head, y2 - dy * head * 1.5 - dx * head), (x2 - dx * head * 1.5 + dy * head, y2 - dy * head * 1.5 + dx * head)
        self.raw(f'<path d="M{x2} {y2}L{a[0]} {a[1]}L{b[0]} {b[1]}z" fill="{colour}"/>')
        self.arrows += [(p, q) for p, q in zip(points, points[1:])]

    def check(self):
        def hit(a, b, slack=0):
            return a[0] < b[0] + b[2] - slack and b[0] < a[0] + a[2] - slack and a[1] < b[1] + b[3] - slack and b[1] < a[1] + a[3] - slack
        for i, a in enumerate(self.boxes):
            for b in self.boxes[i + 1:]:
                if hit(a, b) and b[5] != a[4] and a[5] != b[4]:
                    self.problems.append(f"{a[4]!r} and {b[4]!r} overlap")
        for i, a in enumerate(self.words):
            for b in self.words[i + 1:]:
                if hit(a, b, 1):
                    self.problems.append(f"{a[4]!r} and {b[4]!r} are on top of each other")
        for (x1, y1), (x2, y2) in self.arrows:
            run = (min(x1, x2) - 2, min(y1, y2) - 2, abs(x2 - x1) + 4, abs(y2 - y1) + 4)
            for word in self.words:
                if hit(run, word):
                    self.problems.append(f"an arrow crosses {word[4]!r}")
            holders = {b[5] for b in self.boxes}
            for b in self.boxes:
                if b[4] not in holders and hit(run, b, 6):
                    self.problems.append(f"an arrow crosses the box {b[4]!r}")
        return self.problems

    def save(self, title, desc, *paths):
        if self.check():
            raise SystemExit("\n".join(["Not saved:", *self.problems]))
        glyphs = "".join(f'<path id="{i}" d="{d}"/>' for i, d in self.defs.values() if d)
        svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-self.side} 0 {self.w + 2 * self.side} {self.h}" width="{self.w + 2 * self.side}" height="{self.h}" role="img" aria-labelledby="t d">'
               f'<title id="t">{escape(title)}</title><desc id="d">{escape(desc)}</desc><defs>{glyphs}</defs>' + "\n".join(self.out) + "</svg>\n")
        for p in paths:
            Path(p).parent.mkdir(parents=True, exist_ok=True)
            Path(p).write_text(svg)
            print(f"{Path(p).name}: {self.w + 2 * self.side}x{self.h}, {len(svg) // 1024} KB")
