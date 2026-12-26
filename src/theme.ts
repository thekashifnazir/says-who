import type { Who } from "../shared/game";

/**
 * Everybody's got their own colours: the page's and the hall's. Whoever's at the door, `data-who` on the page (or on one
 * card or button) puts their colours on. Change any, and the still pictures in public/studio need taking again.
 */
type Look = {
  page: {
    /** Theirs, for a ring or a tab. Ink's what's written on it. */ who: string;
    /** Signs hung in front of the door, and the words on them. */ panel: string; "on-panel": string; label: string;
    /** The calm page underneath, and the boards on it. */ page: string; "on-page": string; board: string; "on-board": string; "label-b": string;
    /** The dark round the edges of the hall. */ shade: string;
    /** The one main button. */ main: string; "on-main": string;
    /** The name of the game, up in lights. Always has an ink outline. */ logo: string;
    /** Trouble: a live microphone, or being rumbled. */ hot: string;
    /** Another way to play. */ other: string;
    /** The mantelpiece's wallpaper. */ mantel: string; "mantel-2": string;
  };
  /** Paint for the 3D hall. `trim` is the skirting and anything white; `frame` goes round the door. */
  hall: Record<"door" | "deep" | "brass" | "wall" | "stripe" | "trim" | "frame" | "floor" | "boards" | "scarf", number>;
};

/** The same whoever it is, so the button to press never changes. */
const ALWAYS = { "on-panel": "#ffffff", "on-page": "#ffffff", "on-board": "#ffffff", logo: "#ffe04a", main: "#ffe04a", "on-main": "#14213d", hot: "#ff7d66", other: "#6cc4f7" };

export const COLOURS: Record<Who, Look> = {
  // A coral door in a blue hall.
  neighbour: {
    page: { ...ALWAYS, who: "#ff6f57", panel: "#1f3590", label: "#a9dcff", page: "#1f3590", board: "#15256b", "label-b": "#a9dcff", shade: "#0b1440b0", mantel: "#3f5fd0", "mantel-2": "#3856c2" },
    hall: { door: 0xff6f57, deep: 0xdf533c, brass: 0xffc93c, wall: 0x1f3494, stripe: 0x263da6, trim: 0xffffff, frame: 0xffffff, floor: 0x7d4a35, boards: 0x552f24, scarf: 0xff6f57 },
  },
  // Changing-room green, with orange fittings.
  gym: {
    page: { ...ALWAYS, who: "#35d07f", panel: "#0a4d50", label: "#a8f5cf", page: "#0a4d50", board: "#06363a", "label-b": "#a8f5cf", shade: "#021f22b0", mantel: "#1f8f7c", "mantel-2": "#1b8371" },
    hall: { door: 0x2fc977, deep: 0x1b9f5a, brass: 0xffa63c, wall: 0x0b5054, stripe: 0x0f6064, trim: 0xffffff, frame: 0xffffff, floor: 0x7d5a3a, boards: 0x553a24, scarf: 0xff8a3c },
  },
  // Purple and gold. She'll have noticed the skirting board.
  boss: {
    page: { ...ALWAYS, who: "#c79bff", panel: "#4a1b66", label: "#ffd98a", page: "#4a1b66", board: "#34104a", "label-b": "#ffd98a", shade: "#1c0529b0", mantel: "#8a4bb0", "mantel-2": "#7f43a4" },
    hall: { door: 0x8f45d6, deep: 0x7030b0, brass: 0xffd24a, wall: 0x4c1c69, stripe: 0x5a2579, trim: 0xfff3df, frame: 0xffcb45, floor: 0x5f3434, boards: 0x40211f, scarf: 0xffcb45 },
  },
  // Anybody else: a sky blue door in a berry red hall.
  guest: {
    page: { ...ALWAYS, who: "#6ec6ff", panel: "#7a1b45", label: "#ffd3e2", page: "#7a1b45", board: "#570f30", "label-b": "#ffd3e2", shade: "#2b0517b0", mantel: "#c23d6e", "mantel-2": "#b53564" },
    hall: { door: 0x4fb4f7, deep: 0x2f92d8, brass: 0xffd24a, wall: 0x7c1d47, stripe: 0x8c2854, trim: 0xffffff, frame: 0xffffff, floor: 0x7d4a35, boards: 0x552f24, scarf: 0xffd24a },
  },
};

/** The page's colours for the style sheet. The build writes them into the page, so they're there before anything's drawn. */
export const css = () => (Object.keys(COLOURS) as Who[]).map((who) => {
  const { page, hall } = COLOURS[who];
  return `${who === "neighbour" ? ":root," : ""}[data-who="${who}"]{${Object.entries(page).map(([k, v]) => `--${k}:${v}`).join(";")};--hall-door:#${hall.door.toString(16).padStart(6, "0")}}`;
}).join("");
