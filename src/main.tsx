import "@fontsource/bagel-fat-one/latin-400.css";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/source-serif-4";
import "./style.css";
import * as Sentry from "@sentry/react";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";

const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
if (dsn) {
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
}

const client = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL as string);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Sentry.ErrorBoundary fallback={<main className="plain"><h1>That broke.</h1><p>Refresh and you'll be back in the room.</p><button className="btn" onClick={() => location.reload()}>Refresh</button></main>}>
      <ConvexProvider client={client}><App /></ConvexProvider>
    </Sentry.ErrorBoundary>
  </StrictMode>,
);
