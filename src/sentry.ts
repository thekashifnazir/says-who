import { captureException, init } from "@sentry/react";

/** Fetched after the front door's up, because nobody's waiting for it. */
export function begin(dsn: string, missed: unknown[]) {
  init({
    dsn,
    environment: location.hostname.endsWith(".convex.site") ? "live" : "practice",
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
  for (const error of missed) captureException(error);
  return captureException;
}
