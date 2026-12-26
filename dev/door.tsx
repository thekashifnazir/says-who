/** Not part of the game: one guest at the real door. window.setDoor({ open: true, talking: true }) changes anything Door takes, and ?seed= picks somebody else. */
import "@fontsource/bagel-fat-one/latin-400.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { Door } from "../src/studio/Door";
import { somebody } from "./somebody";

type Props = Omit<Parameters<typeof Door>[0], "onNo3D" | "children">;
const seed = Number(new URLSearchParams(location.search).get("seed") ?? 1);
const START: Props = { person: "guest", guest: { look: somebody(seed), they: seed % 2 ? "he" : "she" }, open: false, mood: "warm", talking: false, listening: false, suspicion: 0, partner: 0, ending: null };
function Try() {
  const [p, set] = useState(START); Object.assign(window, { setDoor: (more: Partial<Props>) => set((was) => ({ ...was, ...more })), somebody });
  return <Door {...p} onNo3D={() => Object.assign(window, { flat: true })} />;
}
createRoot(document.getElementById("root")!).render(<Try />);
