/**
 * Every colour that changes with the look: the page's and the hall's. To change it, change LOOK,
 * then take the still pictures in public/studio again, because they're photos of this same hall.
 * (VITE_LOOK=plum npm run build tries one on without touching the code.)
 */
export type LookName = "green" | "plum" | "snow" | "today";
export const LOOK: LookName = "today";

type Look = {
  page: {
    /** Signs hung in front of the door, and the words on them. */ panel: string; "on-panel": string; label: string;
    /** The calm page underneath, and the boards on it. */ page: string; "on-page": string; board: string; "on-board": string; "label-b": string;
    /** The one main button. */ main: string; "on-main": string;
    /** The name of the game, up in lights. Always has an ink outline. */ logo: string;
    /** Trouble: a live microphone, or being rumbled. */ hot: string;
    /** Names on the street's board. */ n1: string; n2: string; n3: string; n4: string;
    /** The mantelpiece's wallpaper. */ mantel: string; "mantel-2": string;
  };
  /** Paint for the 3D hall. */
  hall: Record<"door" | "deep" | "brass" | "wall" | "stripe" | "trim" | "floor" | "boards" | "mat" | "coat" | "scarf", number>;
  /** A different time of day outside: what each dusk colour turns into. Bottom to top for the sky. */
  street?: { swap: Record<number, number>; sky: [height: number, color: number][]; above: number; below: number };
};

export const LOOKS: Record<LookName, Look> = {
  // Bottle green, brass and a warm cream hall, with a pillar-box red button.
  green: {
    page: { panel: "#0f3d30", "on-panel": "#ffffff", label: "#a6e8c0", page: "#dcebdf", "on-page": "#0e2a20", board: "#ffffff", "on-board": "#0e2a20", "label-b": "#0b5e3f", logo: "#ffd84a", main: "#d12a22", "on-main": "#ffffff", hot: "#ffb43d", n1: "#b3201a", n2: "#0b5e3f", n3: "#7d4a00", n4: "#274690", mantel: "#f6e3b8", "mantel-2": "#f0d8a2" },
    hall: { door: 0x17694a, deep: 0x0f4c35, brass: 0xffc93c, wall: 0xfff3d2, stripe: 0xfbe6b8, trim: 0xffffff, floor: 0x9a5f3f, boards: 0x6b3d2b, mat: 0xb8402f, coat: 0xd13f33, scarf: 0x2f8f66 },
  },
  // An inky plum door and rosy walls by candlelight. The page stays dark, and the button's the candle.
  plum: {
    page: { panel: "#3a1440", "on-panel": "#fff1f4", label: "#ffb9cb", page: "#2b0f31", "on-page": "#fff1f4", board: "#4b1d53", "on-board": "#ffffff", "label-b": "#ffb9cb", logo: "#ffc75c", main: "#ffb52e", "on-main": "#14213d", hot: "#ff7d66", n1: "#ffc75c", n2: "#ffb9cb", n3: "#a6dcff", n4: "#ffffff", mantel: "#e79aa6", "mantel-2": "#df8c9a" },
    hall: { door: 0x642468, deep: 0x4a194f, brass: 0xffc35a, wall: 0xf0a9b3, stripe: 0xe99aa6, trim: 0xfff0ea, floor: 0x7d4436, boards: 0x57291f, mat: 0x2f8f8a, coat: 0x2f9a94, scarf: 0xffb52e },
  },
  // Christmas morning: a daffodil door, white snow and a light page, with a blue button.
  snow: {
    page: { panel: "#ffffff", "on-panel": "#10294f", label: "#1550b8", page: "#e4f1fd", "on-page": "#10294f", board: "#ffffff", "on-board": "#10294f", "label-b": "#1550b8", logo: "#ffffff", main: "#1747d4", "on-main": "#ffffff", hot: "#ff7d66", n1: "#1747d4", n2: "#b02f1b", n3: "#7a4a00", n4: "#0a6350", mantel: "#bfdcf5", "mantel-2": "#b0d2f0" },
    hall: { door: 0xffc21f, deep: 0xf0a60a, brass: 0xe9eff8, wall: 0xd3e7f9, stripe: 0xc4ddf4, trim: 0xffffff, floor: 0xcf9c6a, boards: 0xa87443, mat: 0x2f6fd0, coat: 0xff7a66, scarf: 0x2f6fd0 },
    street: {
      above: 0xffffff, below: 0xb9c8e6, sky: [[0, 0xfff0cf], [6, 0xffe9d2], [14, 0xd3ebfc], [26, 0xa3d4f8], [44, 0x74b8ef], [60, 0x5aa4e4]],
      swap: { 0x2742a6: 0x5aa4e4, 0xc9d6ff: 0xeaf3ff, 0xe4ebff: 0xffffff, 0x4a5cb4: 0x9db4d2, 0x3a4fae: 0xe7a08f, 0x4558c0: 0xf1cf9d, 0x33469c: 0x9cc7b6, 0x5a5fc4: 0xc6b2dc, 0x24347f: 0x51688f, 0x7f8fe0: 0xb4c8e6, 0x8d9ce8: 0xc7d8ef, 0x23786a: 0x3f9b6c, 0xffdf7a: 0xfff2c4, 0xfff3cf: 0xfffbe8 },
    },
  },
  // The colours it launched with, with the blues deepened so the door and the button jump out.
  today: {
    page: { panel: "#1f3590", "on-panel": "#ffffff", label: "#a9dcff", page: "#1f3590", "on-page": "#ffffff", board: "#15256b", "on-board": "#ffffff", "label-b": "#a9dcff", logo: "#ffe04a", main: "#ffe04a", "on-main": "#14213d", hot: "#ff7d66", n1: "#ffe04a", n2: "#a9dcff", n3: "#ffc0b4", n4: "#ffffff", mantel: "#3f5fd0", "mantel-2": "#3856c2" },
    hall: { door: 0xff6f57, deep: 0xdf533c, brass: 0xffc93c, wall: 0x1f3494, stripe: 0x263da6, trim: 0xffffff, floor: 0x7d4a35, boards: 0x552f24, mat: 0x4fae6e, coat: 0xffe04a, scarf: 0xff6f57 },
  },
};

export const pick = (name?: string): LookName => (name && name in LOOKS ? (name as LookName) : LOOK);
const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;
/** The same colours for the style sheet. The build writes them into the page, so they're there before anything's drawn. */
export const css = (name: LookName) => {
  const { page, hall } = LOOKS[name];
  return `:root{${[...Object.entries(page), ...(["door", "deep", "brass", "wall", "trim"] as const).map((k) => [`hall-${k}`, hex(hall[k])])].map(([k, v]) => `--${k}:${v}`).join(";")}}`;
};
