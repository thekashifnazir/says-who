/** A stamp of the files in public/. See pic.ts. */
declare const __PICS__: string;
/** The saved small talk a second AI marked, counted by vite.config.ts so /built can't fall behind it. */
declare const __CHAT__: { sense: number; of: number };
interface Window { /** Who was picked, before the game had arrived. */ picked?: "neighbour" | "gym" | "boss" | undefined; /** A button pressed before the game had arrived. See first.ts. */ tapped?: "answer" | "friend" | "learn" | "who" | undefined }
