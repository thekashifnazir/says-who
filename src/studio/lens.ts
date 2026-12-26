/** Lets the clip (../clip.ts) see each picture as the doorstep draws it, because the browser throws it away straight after. */
export const lens: { frame: ((picture: HTMLCanvasElement) => void) | null; /** Pictures a second, lately. 0 till it's been going a while. */ fps: number } = { frame: null, fps: 0 };
