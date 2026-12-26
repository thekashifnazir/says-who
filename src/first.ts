/**
 * Runs inside index.html, before anything else has arrived. It hangs the right picture of the door on the front page
 * that's already written there, and remembers anything you press until the game's ready. Built into the page by vite.config.ts.
 */
import { hasPlayed, isNew } from "./keys";
import { stillAt } from "./studio/layout";

const root = document.documentElement, img = document.querySelector<HTMLImageElement>("#shell .still");
if (!/^\/(index\.html)?$/.test(location.pathname) || !img) root.classList.add("elsewhere");
else {
  // First, because it changes how much room the door gets.
  const sheet = document.querySelector("#shell .sheet")!;
  if (isNew()) sheet.classList.add("new");
  const hang = (who: string) => {
    const { width, height } = img.parentElement!.getBoundingClientRect(), s = stillAt(who, "shut", width, height);
    Object.assign(img.style, { left: `${s.x}px`, top: `${s.y}px`, width: `${s.w}px`, height: `${s.h}px`, backgroundImage: `var(--${s.name})` });
    img.src = `/studio/${s.name}.webp?v=${__PICS__}`;
  };
  // Browsers put your last choice back when you come back to a page. This one always opens on your neighbour.
  document.querySelector<HTMLInputElement>("#shell [value=neighbour]")!.checked = true;
  hang("neighbour");
  document.getElementById("shell")!.addEventListener("change", (e) => { const who = (e.target as HTMLInputElement).value as NonNullable<Window["picked"]>; window.picked = who; root.dataset.who = who; hang(who); });
  try { if (localStorage.getItem("sound") === "off") document.querySelector("#shell .sound")!.setAttribute("aria-pressed", "false"); } catch { /* no storage, so the sound's on */ }
  document.getElementById("shell")!.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>("[data-tap]");
    if (!b) return;
    const what = b.dataset.tap!;
    if (what === "sound") { const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", String(on)); try { localStorage.setItem("sound", on ? "on" : "off"); } catch { /* it'll be on */ } return; }
    if (what === "played") { hasPlayed(); sheet.classList.remove("new"); hang(window.picked ?? "neighbour"); return; }
    window.tapped = what as "answer" | "friend" | "learn" | "who";
    if (what === "answer") { b.textContent = "Coming…"; b.disabled = true; }
  });
}
