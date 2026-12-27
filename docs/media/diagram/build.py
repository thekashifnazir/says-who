"""Draws the picture of one question's journey, wide and tall, for the README and the /built page.
Change the words or places here, then:

    uv run --with fonttools --with brotli --with uharfbuzz docs/media/diagram/build.py

It won't save if text overflows, boxes overlap, an arrow crosses something or text is faint.

Where each arrow is in the code:
  you to AssemblyAI to words   src/listen.ts, assemblyai in src/ears.ts
  words to Convex              say, then heard, in convex/games.ts
  Convex to Supermemory        fitting in convex/memory.ts, if there's any gossip about you
  Convex to Claude             brief in shared/brain.ts, with the name taken out
  Claude to our code           outcomeOf and wrongWith in shared/brain.ts
  our code to him              answered in convex/games.ts
"""
import base64
from pathlib import Path

from diagram_kit import Diagram, Face

HERE = Path(__file__).resolve().parent
FONTS = HERE.parents[2] / "node_modules"
BRICOLAGE = FONTS / "@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2"
FACES = {
    "heavy": Face(BRICOLAGE, wght=800, opsz=24),
    "bold": Face(BRICOLAGE, wght=700, opsz=18),
    "body": Face(BRICOLAGE, wght=550, opsz=18),
    "brand": Face(FONTS / "@fontsource/bagel-fat-one/files/bagel-fat-one-latin-400-normal.woff2"),
}
HIM = base64.b64encode((HERE / "him.webp").read_bytes()).decode()  # cut from public/studio/neighbour-open-phone.webp

# The game's own colours, from src/theme.ts. Here each one means one thing.
GROUND, DEEP, INK, WHITE = "#1f3590", "#15256b", "#14213d", "#ffffff"
YOU, CODE, HE, SERVICE = "#ff6f57", "#83cdff", "#ffe04a", WHITE
KEY = [(YOU, "You"), (SERVICE, "A service"), (CODE, "Our own code"), (HE, "Him")]

TITLE = "What happens when you ask him something"
DESC = (
    "Step 1: you talk, and AssemblyAI turns it into words. You ask: What does it say on that parcel? "
    "Step 2, out of sight: Convex guards his name and runs the clock. Supermemory finds gossip about you that fits, if there is any. "
    "Claude writes his answer, with a blank where his name would go, because it's never told the name. "
    "Step 3: our own code decides whether you've earned a clue, and checks his words. "
    "Step 4: he says it. This time: It just says D, with a little drawing of a teapot. "
    "And behind the door: Firecrawl finds the news each morning. ElevenLabs gives everybody a voice. "
    "Sentry raises the alarm when something breaks, and is never sent your words. Revyl tests the live site on simulated phones."
)
ASK, CLUE, ANSWER = "“What does it say on that parcel?”", "Starts with D", "It just says D, with a little drawing of a teapot."


def number(d, x, y, n, r):
    d.raw(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{INK}" stroke="{WHITE}" stroke-width="4"/>')
    d.text(x, y + r * 0.42, str(n), "brand", r * 1.2, WHITE, INK, "middle")


def bubble(d, x, y, w, h, tip, r=20):
    """A speech bubble. `tip` is where it points."""
    tx, ty = tip
    side = ty > y + h or ty < y
    edge = y + h if ty > y + h else y
    tail = f"M{min(max(tx, x + 30), x + w - 40)} {edge}L{tx} {ty}L{min(max(tx, x + 30), x + w - 40) + 24} {edge}" if side else f"M{x} {ty - 14}L{tx} {ty}L{x} {ty + 14}"
    d.rect(x, y, w, h, WHITE, r)
    d.raw(f'<path d="{tail}" fill="#fff" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>')
    d.raw(f'<path d="{tail}z" fill="#fff" transform="translate({0 if side else 3} {(-3 if ty > y else 3) if side else 0})"/>')


def him(d, x, y, w, h, r, name):
    d.raw(f'<clipPath id="{name}"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}"/></clipPath>'
          f'<image x="{x}" y="{y}" width="{w}" height="{h}" preserveAspectRatio="xMidYMin slice" clip-path="url(#{name})" href="data:image/webp;base64,{HIM}"/>'
          f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="none" stroke="{INK}" stroke-width="5"/>')


# Little drawings, each about 100 wide and 74 high.
def mic(d, x, y, k=1):
    d.raw(f'<g transform="translate({x} {y}) scale({k})" stroke="{INK}" stroke-width="5" stroke-linecap="round" fill="none"><rect x="37" y="2" width="26" height="42" rx="13" fill="#ffe04a"/>'
          '<path d="M26 32a24 24 0 0 0 48 0M50 57v13M36 71h28M12 20v18M88 20v18M2 26v6M98 26v6"/></g>')


def locked(d, x, y, k=1):
    """A name badge with the name covered, and a clock."""
    d.raw(f'<g transform="translate({x} {y}) scale({k})" stroke="{INK}" stroke-width="4" stroke-linejoin="round"><rect x="2" y="8" width="70" height="56" rx="8" fill="{YOU}"/><rect x="10" y="28" width="54" height="24" fill="#fff" stroke-width="3"/>'
          f'<path d="M17 40h40" stroke-width="11"/><path d="M18 18h38" stroke-width="4" stroke="#fff"/><circle cx="82" cy="50" r="21" fill="#ffe04a"/><path d="M82 37v13l9 6" fill="none" stroke-linecap="round"/></g>')


def whisper(d, x, y, k=1):
    """Two bubbles, one behind the other: gossip."""
    d.raw(f'<g transform="translate({x} {y}) scale({k})" stroke="{INK}" stroke-width="4" stroke-linejoin="round"><path d="M46 4h40a11 11 0 0 1 11 11v20a11 11 0 0 1-11 11h-3l3 13-17-13H46a11 11 0 0 1-11-11V15a11 11 0 0 1 11-11z" fill="{CODE}"/>'
          f'<path d="M14 22h44a11 11 0 0 1 11 11v16a11 11 0 0 1-11 11H31L15 72l2-12h-3A11 11 0 0 1 3 49V33a11 11 0 0 1 11-11z" fill="#ffe04a"/><g fill="{INK}" stroke="none"><circle cx="21" cy="41" r="4.5"/><circle cx="36" cy="41" r="4.5"/><circle cx="51" cy="41" r="4.5"/></g></g>')


def blank(d, x, y, k=1):
    """A line of writing with a gap in it."""
    d.raw(f'<g transform="translate({x} {y}) scale({k})" stroke="{INK}" stroke-width="4" stroke-linejoin="round"><rect x="3" y="4" width="94" height="66" rx="8" fill="#fff6d8"/><path d="M15 20h68M15 54h34" stroke-width="6" stroke-linecap="round"/>'
          f'<rect x="38" y="30" width="46" height="16" rx="4" fill="#fff" stroke="#b3301c" stroke-dasharray="6 5"/><path d="M15 38h14" stroke-width="6" stroke-linecap="round"/></g>')


def stamp(d, x, y, k=1):
    """A tick and a cross: our code decides."""
    d.raw(f'<g transform="translate({x} {y}) scale({k})" stroke="{INK}" stroke-width="4"><circle cx="28" cy="38" r="25" fill="#7ed321"/><path d="M17 39l8 9 15-19" fill="none" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'
          f'<circle cx="76" cy="38" r="21" fill="{YOU}"/><path d="M68 30l16 16M84 30L68 46" stroke-width="7" stroke-linecap="round"/></g>')


STOPS = [
    (locked, "Convex", "Guards the name", "And runs the clock"),
    (whisper, "Supermemory", "Finds gossip", "About you, if any fits"),
    (blank, "Claude", "Writes his answer", "With a blank. It’s never told his name"),
]


def paper(d, x, y, k=1):
    """A newspaper."""
    d.raw(f'<g transform="translate({x} {y}) scale({k})" stroke="{INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M14 6h72v62H14z" fill="#fff6d8"/><path d="M24 18h52" stroke-width="7"/><rect x="24" y="30" width="24" height="26" fill="{CODE}"/><path d="M57 33h19M57 44h19M57 55h13"/></g>')


def voice(d, x, y, k=1):
    """A moustache with sound coming out."""
    d.raw(f'<g transform="translate({x} {y}) scale({k})" stroke="{INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M34 28c-6-9-20-6-22 4-1 5-5 7-9 6 4 12 24 13 31 2 7 11 27 10 31-2-4 1-8-1-9-6-2-10-16-13-22-4z" fill="#fff"/><path d="M22 52q12 13 24 0z" fill="{YOU}"/><path d="M74 26v24M84 16v44M94 28v20" stroke-width="6"/></g>')


def alarm(d, x, y, k=1):
    """A bell, ringing."""
    d.raw(f'<g transform="translate({x} {y}) scale({k})" stroke="{INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle cx="50" cy="62" r="8" fill="{YOU}"/><path d="M24 58c8-8 6-16 8-28a18 18 0 0 1 36 0c2 12 0 20 8 28z" fill="#ffe04a"/><path d="M50 11V5M16 20q-7 11-4 24M84 20q7 11 4 24" fill="none" stroke-width="5"/></g>')


def phones(d, x, y, k=1):
    """Two phones, with him on one of them."""
    d.raw(f'<g transform="translate({x} {y}) scale({k})" stroke="{INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><rect x="50" y="10" width="36" height="60" rx="7" fill="{CODE}"/><path d="M60 42l7 8 11-15" fill="none" stroke-width="6"/><rect x="14" y="3" width="40" height="68" rx="8" fill="{DEEP}"/><circle cx="34" cy="38" r="12" fill="#f3b49a" stroke-width="3"/><path d="M24 28l2-11 5 6 4-7 4 7 5-6v11z" fill="#3fae5a" stroke-width="3"/><path d="M30 37v1M39 37v1" stroke-width="4"/></g>')


# The ones that aren't part of every question.
HELPERS = [
    (paper, "Firecrawl", "Finds the news", "Real stories, each morning"),
    (voice, "ElevenLabs", "Gives him a voice", "And everybody else"),
    (alarm, "Sentry", "Raises the alarm", "Never sent your words"),
    (phones, "Revyl", "Tests it on phones", "Simulated ones, live site"),
]


def helper(d, x, y, w, h, art, chip, title, body, sizes, k):
    """A smaller stop, with its drawing on the left."""
    big, small, tag = sizes
    d.rect(x, y, w, h, SERVICE, 16)
    d.boxes.append((x, y, w, h, title, "helpers"))
    art(d, x + 10, y + (h - 74 * k) / 2, k)
    left, room = x + 20 + 100 * k, w - 30 - 100 * k
    d.chip(left, y + 11, chip, tag, INK, WHITE)
    end = d.para(left, y + 11 + tag * 1.6 + 5, title, "brand", big, INK, SERVICE, room, 1.08)
    end = d.para(left, end + 2, body, "body", small, INK, SERVICE, room, 1.2)
    if end > y + h - 4:
        d.problems.append(f"{title!r} is {end - y - h + 4:.0f} too tall")


def card(d, x, y, w, h, fill, art, chip, title, body, sizes, inside=None, across=False, slip="", paper=WHITE):
    """A stop. The drawing's on top, or on the left if there's more room across."""
    big, small, tag = sizes
    d.rect(x, y, w, h, fill, 18)
    d.boxes.append((x, y, w, h, title, inside))
    pad = 14
    if across:
        art(d, x + pad, y + ((124 if slip else h) - 74) / 2)
        left, top, room = x + pad + 114, y + 12, w - pad * 2 - 114
    else:
        art(d, x + pad, y + 18, 1.15)
        left, top, room = x + pad, y + 114, w - pad * 2
    d.chip(left, top, chip, tag, INK, WHITE)
    end = d.para(left, top + tag * 1.6 + 7, title, "brand", big, INK, fill, room, 1.08)
    end = d.para(left, end + 3, body, "body", small, INK, fill, room, 1.2)
    if slip:  # the real words, on a bit of paper
        lines = d.wrap(slip, "heavy", small, w - pad * 2 - 20)
        tall_ = len(lines) * small * 1.2 + 14
        top = y + h - tall_ - 12
        d.rect(x + pad - 2, top, w - pad * 2 + 4, tall_, paper, 8, 3)
        d.para(x + pad + 8, top + 7, slip, "heavy", small, INK, paper, w - pad * 2 - 16, 1.2)
        h = top - y
    if end > y + h - 6:
        d.problems.append(f"{title!r} is {end - y - h + 6:.0f} too tall")


def wide():
    d = Diagram(1200, 1034, FACES, INK)
    d.rect(3, 3, 1194, 1028, GROUND, 28, 6)
    d.text(40, 76, "You ask. He answers. What happens between?", "brand", 43, HE, GROUND)
    x = 42
    for colour, label in KEY:
        d.raw(f'<rect x="{x:.1f}" y="100" width="22" height="22" rx="5" fill="{colour}" stroke="{INK}" stroke-width="3"/>')
        x += 31
        x += d.text(x, 118, label, "bold", 21, WHITE, GROUND) + 26
    y, h, sizes = 164, 344, (27, 20, 18)
    card(d, 40, y, 214, h, YOU, mic, "AssemblyAI", "You talk", "Your voice becomes words", sizes, slip=ASK)
    d.rect(292, y, 646, h, DEEP, 22)
    d.boxes.append((292, y, 646, h, "panel", None))
    d.text(336, y + 34, "Out of sight", "heavy", 23, WHITE, DEEP)
    for i, (art, chip, title, body) in enumerate(STOPS):
        bx = 306 + i * 212
        card(d, bx, y + 50, 194, h - 64, SERVICE, art, chip, title, body, (24, 19, 17), "panel")
        if i:
            d.arrow([(bx - 17, y + 190), (bx - 2, y + 190)], WHITE, 5, 8)
    d.arrow([(256, y + 190), (288, y + 190)], WHITE)
    card(d, 976, y, 186, h, CODE, stamp, "Our code", "Earned a clue?", "It decides, then checks his words", sizes, slip=CLUE, paper="#fff6d8")
    d.arrow([(940, y + 190), (972, y + 190)], WHITE)
    d.arrow([(1069, y + h + 2), (1069, y + h + 41)], WHITE)
    b = y + h + 44
    d.rect(40, b, 1122, 184, HE, 24)
    d.boxes.append((40, b, 1122, 184, "He says it", None))
    him(d, 74, b - 28, 196, 228, 22, "a")
    bubble(d, 330, b + 36, 590, 112, (288, b + 92))
    d.para(358, b + 54, ANSWER, "heavy", 31, INK, WHITE, 540, 1.22)
    d.text(1138, b + 106, "He says it", "brand", 40, INK, HE, "end")
    for n, (nx, ny) in enumerate([(44, y + 4), (296, y + 4), (980, y + 4), (1152, b + 8)], 1):
        number(d, nx, ny, n, 21)
    u = b + 224
    d.rect(40, u, 1122, 226, DEEP, 22)
    d.boxes.append((40, u, 1122, 226, "helpers", None))
    d.text(60, u + 34, "And behind the door", "heavy", 23, WHITE, DEEP)
    for i, one in enumerate(HELPERS):
        helper(d, 54 + i * 275, u + 50, 269, 162, *one, (23, 18, 17), 0.9)
    d.save(TITLE, DESC, HERE.parent / "how-it-works-wide.svg")


def tall():
    d = Diagram(400, 1776, FACES, INK)
    d.rect(3, 3, 394, d.h - 6, GROUND, 22, 5)
    d.para(20, 20, "You ask. He answers. What happens between?", "brand", 29, HE, GROUND, 360, 1.1)
    for i, (colour, label) in enumerate(KEY):
        x = [21, 82, 194, 334][i]
        d.raw(f'<rect x="{x}" y="100" width="16" height="16" rx="4" fill="{colour}" stroke="{INK}" stroke-width="3"/>')
        d.text(x + 21, 114, label, "bold", 16, WHITE, GROUND)
    sizes, y = (23, 18, 16.5), 142
    card(d, 20, y, 360, 172, YOU, mic, "AssemblyAI", "You talk", "Your voice becomes words", sizes, across=True, slip=ASK)
    d.arrow([(200, y + 174), (200, y + 201)], WHITE)
    p = y + 204
    d.rect(10, p, 380, 492, DEEP, 22)
    d.boxes.append((10, p, 380, 492, "panel", None))
    d.text(50, p + 31, "Out of sight", "heavy", 20, WHITE, DEEP)
    for i, (art, chip, title, body) in enumerate(STOPS):
        by = p + 44 + i * 148
        card(d, 22, by, 356, 132, SERVICE, art, chip, title, body, sizes, "panel", True)
        if i:
            d.arrow([(200, by - 15), (200, by - 2)], WHITE, 5, 8)
    c = p + 520
    d.arrow([(200, p + 494), (200, c - 3)], WHITE)
    card(d, 20, c, 360, 172, CODE, stamp, "Our code", "Earned a clue?", "It decides, then checks his words", sizes, across=True, slip=CLUE, paper="#fff6d8")
    b = c + 200
    d.arrow([(200, c + 174), (200, b - 3)], WHITE)
    d.rect(20, b, 360, 190, HE, 22)
    d.boxes.append((20, b, 360, 190, "He says it", None))
    d.text(54, b + 34, "He says it", "brand", 25, INK, HE)
    him(d, 32, b + 48, 112, 130, 16, "b")
    bubble(d, 166, b + 60, 202, 92, (148, b + 108), 16)
    d.para(180, b + 71, ANSWER, "heavy", 19, INK, WHITE, 182, 1.2)
    for n, (nx, ny) in enumerate([(24, y + 4), (18, p + 8), (24, c + 4), (26, b + 6)], 1):
        number(d, nx, ny, n, 16)
    u = b + 214
    d.rect(10, u - 8, 380, 486, DEEP, 22)
    d.boxes.append((10, u - 8, 380, 486, "helpers", None))
    d.text(28, u + 22, "And behind the door", "heavy", 20, WHITE, DEEP)
    for i, one in enumerate(HELPERS):
        helper(d, 22, u + 36 + i * 108, 356, 98, *one, (22, 17, 16), 1)
    u += 486
    if abs(u + 10 - d.h) > 8:
        d.problems.append(f"make the tall picture {u + 10:.0f} high")
    d.save(TITLE, DESC, HERE.parent / "how-it-works-tall.svg")


tall()
wide()
