import "@fontsource/bagel-fat-one/latin-400.css";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/source-serif-4";
import "./style.css";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { Component, StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { api } from "../convex/_generated/api";
import { App } from "./App";

const client = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);

/** Anything that breaks before Sentry's here waits for it. */
const missed: unknown[] = [];
let report = (error: unknown) => { if (missed.length < 5) missed.push(error); };
const early = (e: ErrorEvent | PromiseRejectionEvent) => report("reason" in e ? e.reason : e.error);
addEventListener("error", early); addEventListener("unhandledrejection", early);

/** The address comes from our own server, so turning Sentry on or off never needs a new build. */
void client.query(api.alerts.address).then(async (dsn) => {
  if (!dsn) return;
  const { begin } = await import("./sentry");
  removeEventListener("error", early); removeEventListener("unhandledrejection", early); // it listens for itself now
  report = begin(dsn, missed);
}).catch(() => {});

class Safe extends Component<{ children: ReactNode }, { broke: boolean }> {
  state = { broke: false };
  static getDerivedStateFromError() { return { broke: true }; }
  componentDidCatch(error: unknown) { report(error); }
  render() {
    return this.state.broke
      ? <main className="words"><h1>That broke.</h1><p>Refresh and you’ll be back at the door.</p><button className="btn main" onClick={() => location.reload()}>Refresh</button></main>
      : this.props.children;
  }
}

createRoot(document.getElementById("root")!).render(<StrictMode><Safe><ConvexProvider client={client}><App /></ConvexProvider></Safe></StrictMode>);
