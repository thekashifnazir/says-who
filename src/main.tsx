import "@fontsource/bagel-fat-one/latin-400.css";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/source-serif-4";
import "./style.css";
import * as Sentry from "@sentry/react";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { api } from "../convex/_generated/api";
import { App } from "./App";

const client = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);

/** The address comes from our own server, so turning Sentry on or off never needs a new build. */
void client.query(api.alerts.address).then((dsn) => {
  if (!dsn) return;
  Sentry.init({
    dsn,
    dataCollection: { userInfo: false },
    // What people said stays out of error reports: no clicks, page text or addresses.
    beforeBreadcrumb: () => null,
    beforeSend: (event) => ({
      ...event,
      user: undefined,
      request: undefined,
      extra: undefined,
      exception: { values: event.exception?.values?.map((x) => ({ ...x, value: x.type === "ConvexError" ? "hidden" : x.value })) },
    }),
  });
}).catch(() => {});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Sentry.ErrorBoundary fallback={<main className="words"><h1>That broke.</h1><p>Refresh and you’ll be back at the door.</p><button className="btn main" onClick={() => location.reload()}>Refresh</button></main>}>
      <ConvexProvider client={client}><App /></ConvexProvider>
    </Sentry.ErrorBoundary>
  </StrictMode>,
);
