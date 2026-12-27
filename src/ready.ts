import { read, save } from "./keys";

/** Before anybody's first door, once ever: can they hear him, and can he hear them? The words and the asking are here, and the screen's in AskFirst.tsx. */

/** What the browser says about the microphone. "none" is a browser that hasn't got one to give, like the ones inside some other apps. */
export type Mic = "ask" | "yes" | "no" | "none";
export async function micNow(nav: Pick<Navigator, "permissions" | "mediaDevices"> = navigator): Promise<Mic> {
  if (!nav.mediaDevices?.getUserMedia) return "none";
  try { return ({ granted: "yes", denied: "no", prompt: "ask" } as const)[(await nav.permissions.query({ name: "microphone" as PermissionName })).state]; } catch { return "ask"; } // it can't say, so we'll have to ask
}

/** How to change your mind, in one line, for the browser they've got. */
export function howToAllow(agent: string): string {
  const iphone = /iPhone|iPad|iPod/.test(agent);
  if (iphone && !/Safari\//.test(agent)) return "To talk, open this page in Safari. This app won’t share the microphone."; // a page inside another app
  if (/; wv\)/.test(agent)) return "To talk, open this page in Chrome. This app won’t share the microphone.";
  if (iphone && /CriOS|FxiOS|EdgiOS/.test(agent)) return "To talk, open your phone’s Settings, find this browser, and turn on Microphone.";
  if (iphone) return "To talk, tap the button beside the address, then Website Settings, then Microphone.";
  if (/Android/.test(agent)) return "To talk, tap the icon left of the address, then Permissions, then Microphone.";
  if (/Chrome|Edg\//.test(agent)) return "To talk, click the icon left of the address and turn on Microphone.";
  return "To talk, allow the microphone for this site in your browser’s settings.";
}

export type Words = { mic: string | null; small: string | null; main: string; /** What the big button does. */ does: "ask" | "in" | "type"; /** Whether there's any point in offering typing as well. */ type: boolean };
/** What's said about the microphone, for each way it can be. `asked` is when they've just been asked and it wasn't a yes. */
export function micWords(mic: Mic, asked: boolean, agent: string): Words {
  switch (mic) {
    case "yes": return { mic: null, small: null, main: "I’m ready", does: "in", type: true };
    case "no": return { mic: "Your microphone’s blocked.", small: howToAllow(agent), main: "Carry on, typing", does: "type", type: false };
    case "none": return { mic: "There’s no microphone here.", small: /iPhone|iPad|iPod|; wv\)/.test(agent) ? howToAllow(agent) : "Typing works just as well.", main: "Carry on, typing", does: "type", type: false };
    case "ask": return { mic: asked ? "He still can’t hear you." : "Say yes to the microphone. He can’t hear you otherwise.", small: asked ? howToAllow(agent) : "It only listens when you press the button.", main: asked ? "Ask me again" : "Let him hear me", does: "ask", type: true };
  }
}

/** Why the microphone didn't start. It's all we're ever told about it. */
export type Trouble = "blocked" | "none" | "busy" | "stuck" | "line" | "unanswered";
/** Null if it's nothing to do with their microphone, or our server knows already. */
export function whyNot(error: unknown): Trouble | null {
  const { name = "", message = "" } = (error ?? {}) as { name?: string; message?: string };
  if (name === "NotAllowedError" || name === "SecurityError") return "blocked";
  if (name === "NotFoundError" || name === "OverconstrainedError" || name === "TypeError") return "none";
  if (name === "NotReadableError" || name === "AbortError") return "busy";
  if (error instanceof DOMException || message.startsWith("The microphone wouldn't")) return "stuck";
  return message.startsWith("The microphone service") ? "line" : null;
}
/** What it says over the typing box. */
export const noMic = (why: Trouble | null, agent = navigator.userAgent) => (why === "blocked" ? `Your microphone’s blocked, so type it instead. ${howToAllow(agent)}` : "No microphone here, so type it instead. It’s just as good.");

let asking: ((go: boolean) => void) | null = null, going: Promise<boolean> | null = null;
const watchers = new Set<() => void>(), tell = () => { for (const w of watchers) w(); };
export const watchReady = (w: () => void) => { watchers.add(w); return () => { watchers.delete(w); }; };
export const isAsking = () => asking !== null;
export const needsReady = () => !read("ready");
/** Call it before a door opens. It's true straight away for anybody who's done this, and false if they back out. */
export function ready(): Promise<boolean> {
  if (!needsReady()) return Promise.resolve(true);
  return (going ??= new Promise<boolean>((yes) => { asking = yes; tell(); }));
}
export function doneAsking(go: boolean) {
  if (go) save("ready", "yes");
  const settle = asking; asking = going = null; tell(); settle?.(go);
}
