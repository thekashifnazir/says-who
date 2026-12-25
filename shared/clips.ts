/** Three short arguments between two AI voices. Playing one through the real thing shows it all working with no microphone. */
export const CLIPS = [
  { id: "lightning", names: { a: "Sam", b: "Kat" } },
  { id: "goldfish", names: { a: "Sam", b: "Kat" } },
  { id: "bulls", names: { a: "Sam", b: "Kat" } },
] as const;
export type Clip = (typeof CLIPS)[number];
