"""Draws the "how it works" picture, wide and tall. Change the words or places here, then:

    uv run --with fonttools --with brotli --with uharfbuzz docs/media/diagram/build.py

It won't save if text overflows, boxes overlap, an arrow crosses something or text is faint.
"""
from pathlib import Path

from diagram_kit import Diagram, Face

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
FONTS = ROOT / "node_modules"
BRICOLAGE = FONTS / "@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2"
FACES = {
    "heavy": Face(BRICOLAGE, wght=800, opsz=24),
    "bold": Face(BRICOLAGE, wght=700, opsz=18),
    "body": Face(BRICOLAGE, wght=550, opsz=18),
    "brand": Face(FONTS / "@fontsource/bagel-fat-one/files/bagel-fat-one-latin-400-normal.woff2"),
}

# The same colours as src/style.css. Here each one means one thing.
GROUND, DEEP, INK, WHITE = "#2742a6", "#1c3184", "#14213d", "#ffffff"
PEOPLE, CODE, PROOF, SERVICE = "#ff6f57", "#83cdff", "#ffe04a", WHITE
KEY = [(PEOPLE, "You"), (SERVICE, "A service"), (CODE, "Our own code"), (PROOF, "The proof")]

TITLE = "How Says Who? settles an argument"
DESC = (
    "Step 1: two people argue, and AssemblyAI turns their voices into words. "
    "Step 2: Claude works out one question and two sides, and the host can correct it. "
    "Step 3, two things at the same time. Everyone votes on their phones. Meanwhile Tavily searches the web, Claude offers the best line on each page, "
    "our own code throws the line out if it isn't on the page word for word, Claude takes a second look, and our own code makes the ruling. "
    "Firecrawl then photographs the winning page. "
    "Step 4: the host taps, the proof goes up on the big screen, then the scores move. "
    "A frame marked Convex goes round steps 1 to 4: Convex runs every step and keeps all the phones in sync. Sentry hears when something breaks, but never what was said. "
    "If AssemblyAI is down, ElevenLabs listens. If Tavily is down, Firecrawl searches. "
    "Two other ways to play use ready-made questions with no microphone and no search: a quick quiz with friends, and a solo game against an AI's saved answers."
)

SEARCH = [
    (SERVICE, "Search", "Reads whole web pages", "Tavily"),
    (SERVICE, "Offer a line", "Best line on each page, or none", "Claude"),
    (CODE, "Word for word?", "Not on the page? Thrown out", "Our code"),
    (SERVICE, "Second look", "Who does the line prove right?", "Claude"),
    (CODE, "Ruling", "Who’s right, or can’t settle it", "Our code"),
]

RUNS = "Convex runs every step and keeps all the phones in sync."

PUFFS = [(52, 92, 34), (88, 62, 42), (134, 70, 38), (164, 98, 28), (112, 100, 40), (80, 104, 34)]


def cloud(d, x, y, k):
    """The internet, looking smug. Copied from src/Internet.tsx."""
    back = "".join(f'<circle cx="{a}" cy="{b}" r="{r + 4}" fill="{INK}"/>' for a, b, r in PUFFS)
    front = "".join(f'<circle cx="{a}" cy="{b}" r="{r}" fill="#fff"/>' for a, b, r in PUFFS)
    d.raw(f'<g transform="translate({x} {y}) scale({k})">{back}{front}'
          f'<g fill="{INK}"><ellipse cx="84" cy="82" rx="7.5" ry="9"/><ellipse cx="128" cy="82" rx="7.5" ry="9"/></g>'
          '<circle cx="87" cy="78" r="2.6" fill="#fff"/><circle cx="131" cy="78" r="2.6" fill="#fff"/>'
          f'<path d="M72 81V68h24v13zM116 81V68h24v13z" fill="#fff"/><g fill="none" stroke="{INK}" stroke-width="4.5" stroke-linecap="round">'
          '<path d="M73 81h22M117 81h22M73 64q10-4 21 0M118 56q10-9 21-2M88 109q20 11 40-7"/></g></g>')


def phone(d, x, y, k, side):
    d.raw(f'<g transform="translate({x} {y}) scale({k})"><rect width="44" height="76" rx="9" fill="{INK}"/><rect x="5" y="8" width="34" height="58" rx="3" fill="#fff"/>'
          f'<rect x="9" y="13" width="26" height="22" rx="4" fill="{PEOPLE}" stroke="{INK}" stroke-width="{4 if side == "a" else 1.5}"/>'
          f'<rect x="9" y="39" width="26" height="22" rx="4" fill="{CODE}" stroke="{INK}" stroke-width="{4 if side == "b" else 1.5}"/></g>')


def number(d, x, y, n, r=19):
    """A step number, sat on the corner of its box."""
    d.raw(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{WHITE}" stroke="{INK}" stroke-width="4"/>')
    d.text(x, y + r * 0.42, str(n), "heavy", r * 1.2, INK, WHITE, "middle")


def frame(d, x, y, w, h, size, r):
    """Convex, round everything it runs. The name sits on the line."""
    d.rect(x, y, w, h, GROUND, r, 4, WHITE)
    wide_ = d.faces["heavy"].width("Convex", size) + size * 1.4
    d.raw(f'<rect x="{x + 30}" y="{y - size * 0.8:.1f}" width="{wide_:.1f}" height="{size * 1.6:.1f}" rx="{size * 0.8:.1f}" fill="{INK}" stroke="{WHITE}" stroke-width="4"/>')
    d.text(x + 30 + size * 0.7, y + size * 0.35, "Convex", "heavy", size, WHITE, INK)


def key(d, x, y, size, gap):
    for colour, label in KEY:
        d.raw(f'<rect x="{x:.1f}" y="{y}" width="{size}" height="{size}" rx="5" fill="{colour}" stroke="{INK}" stroke-width="3"/>')
        x += size + 8
        x += d.text(x, y + size * 0.84, label, "bold", size, WHITE, GROUND) + gap


def wide():
    d = Diagram(1200, 1226, FACES, INK, side=26)
    d.rect(-24, 2, 1248, 1222, GROUND, 28)
    d.text(44, 74, "How an argument gets settled", "heavy", 44, WHITE, GROUND)
    key(d, 46, 98, 21, 26)
    frame(d, 12, 156, 1176, 868, 25, 30)

    d.box(44, 200, 350, 150, PEOPLE, "Two people argue", "Voices become words", "AssemblyAI", (27, 21, 19))
    d.box(446, 200, 350, 150, SERVICE, "One question, two sides", "The host can correct it", "Claude", (27, 21, 19))
    d.arrow([(396, 275), (443, 275)], WHITE)
    number(d, 44, 200, 1)
    number(d, 446, 200, 2)
    cloud(d, 940, 150, 1.16)
    d.raw(f'<path d="M842 62h204a18 18 0 0 1 18 18v40a18 18 0 0 1-18 18h-28l-2 26-24-26H842a18 18 0 0 1-18-18V80a18 18 0 0 1 18-18z" fill="#fff" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>')
    d.text(944, 112, "Says who?", "brand", 37, INK, WHITE, "middle")

    d.arrow([(621, 352), (621, 397)], WHITE)
    d.rect(44, 400, 1112, 414, DEEP, 22)
    d.boxes.append((44, 400, 1112, 414, "panel", None))
    number(d, 44, 400, 3)
    d.text(76, 436, "At the same time", "heavy", 26, WHITE, DEEP)
    w, gap, y = 188, 35, 454
    for i, (fill, title, body, chip) in enumerate(SEARCH):
        x = 60 + i * (w + gap)
        d.box(x, y, w, 172, fill, title, body, chip, (22, 20, 18), 14, inside="panel")
        if i:
            d.arrow([(x - gap + 2, y + 86), (x - 3, y + 86)], WHITE, head=9)
    photo = 60 + 4 * (w + gap)
    d.box(photo, 666, w, 132, SERVICE, "Photo", "The line, lit up", "Firecrawl", (22, 20, 18), 14, inside="panel")
    d.arrow([(photo + w / 2, 628), (photo + w / 2, 663)], WHITE, head=9)
    d.box(60, 666, 857, 132, PEOPLE, "Everyone votes", "Pick a side, and say how sure you are", "On your phone", (28, 21, 19), 16, inside="panel")
    for i, s in enumerate("abaab"):
        phone(d, 588 + i * 62, 688, 1.15, s)

    d.arrow([(488, 800), (488, 855)], WHITE)
    d.arrow([(photo + w / 2, 800), (photo + w / 2, 855)], WHITE)
    d.box(44, 858, 1112, 104, PROOF, "Proof on the big screen", "The exact line, its link and the page it’s on. Then the scores move.", "", (32, 23, 19), 18)
    number(d, 44, 858, 4)
    d.text(600, 1001, RUNS, "heavy", 25, WHITE, GROUND, "middle")

    row = 1046
    d.box(12, row, 580, 84, INK, "Sentry hears faults", "Never what anyone said", "", (23, 20, 18), 16, WHITE)
    d.box(608, row, 580, 84, INK, "If one is down", "ElevenLabs listens, Firecrawl searches", "", (23, 20, 18), 16, WHITE)

    d.text(44, 1168, "No arguing?", "heavy", 22, WHITE, GROUND)
    d.text(188, 1168, "Quick quiz with friends, or solo against an AI’s saved answers.", "body", 21, WHITE, GROUND)
    d.text(188, 1200, "Ready-made questions, proof found in advance. No mic, no search.", "body", 21, WHITE, GROUND)
    d.save(TITLE, DESC, HERE.parent / "how-it-works-wide.svg", ROOT / "public/diagram/how-it-works-wide.svg")


def tall():
    d = Diagram(400, 1966, FACES, INK, side=14)
    d.rect(-12, 2, 424, d.h - 4, GROUND, 22)
    d.para(20, 24, "How an argument gets settled", "heavy", 27, WHITE, GROUND, 236, 1.15)
    cloud(d, 264, 6, 0.62)
    for i, (colour, label) in enumerate(KEY):
        x, y = 21 + (i % 2) * 150, 108 + (i // 2) * 28
        d.raw(f'<rect x="{x}" y="{y}" width="18" height="18" rx="5" fill="{colour}" stroke="{INK}" stroke-width="3"/>')
        d.text(x + 26, y + 15, label, "bold", 17, WHITE, GROUND)

    band = 1484
    frame(d, 1, 184, 398, band + 112 + 74 - 184, 18, 24)
    sizes = (23, 18, 16)
    d.box(24, 220, 352, 122, PEOPLE, "Two people argue", "Voices become words", "AssemblyAI", sizes)
    number(d, 26, 222, 1, 16)
    d.arrow([(200, 344), (200, 375)], WHITE)
    d.box(24, 378, 352, 122, SERVICE, "One question, two sides", "The host can correct it", "Claude", sizes)
    number(d, 26, 380, 2, 16)
    d.arrow([(200, 502), (200, 533)], WHITE)

    top, h, step = 586, 120, 146
    end = top + 5 * step + h
    d.rect(14, 536, 372, end + 14 - 536, DEEP, 18)
    d.boxes.append((14, 536, 372, end + 14 - 536, "panel", None))
    number(d, 26, 538, 3, 16)
    d.text(52, 569, "At the same time", "heavy", 22, WHITE, DEEP)
    for i, (fill, title, body, chip) in enumerate([*SEARCH, (SERVICE, "Photo", "The line, lit up", "Firecrawl")]):
        y = top + i * step
        d.box(146, y, 228, h, fill, title, body, chip, (20, 17, 15), 12, inside="panel")
        if i:
            d.arrow([(260, y - step + h + 2), (260, y - 3)], WHITE, line=4, head=8)
    d.box(26, top, 108, end - top, PEOPLE, "Everyone votes", "Pick a side on your phone, and say how sure you are", "", (18, 17, 15), 10, inside="panel")
    for i, side in enumerate("abaab"):
        phone(d, 54, top + 238 + i * 106, 1.2, side)

    if band != end + 48:
        d.problems.append(f"the frame should be measured from {end + 48}")
    d.arrow([(80, end + 2), (80, band - 3)], WHITE)
    d.arrow([(260, end + 2), (260, band - 3)], WHITE)
    d.box(24, band, 352, 112, PROOF, "Proof on the big screen", "The exact line, its link and the page it’s on. Then the scores move.", "", (24, 18, 16), 18)
    number(d, 26, band + 2, 4, 16)

    d.para(26, band + 126, RUNS, "heavy", 17.5, WHITE, GROUND, 350)

    y = band + 206
    for title, body, tall_ in [
        ("Sentry hears faults", "Never what anyone said", 72),
        ("If one is down", "ElevenLabs listens, Firecrawl searches", 72),
    ]:
        d.box(1, y, 398, tall_, INK, title, body, "", (20, 17, 15), 13, WHITE)
        y += tall_ + 10
    d.text(24, y + 24, "No arguing?", "heavy", 20, WHITE, GROUND)
    y = d.para(24, y + 32, "Quick quiz with friends, or solo against an AI’s saved answers. Ready-made questions, proof found in advance. No mic, no search.", "body", 17, WHITE, GROUND, 352)
    if abs(y + 16 - d.h) > 6:
        d.problems.append(f"make the tall picture {y + 16:.0f} high")
    d.save(TITLE, DESC, HERE.parent / "how-it-works-tall.svg", ROOT / "public/diagram/how-it-works-tall.svg")


wide()
tall()
