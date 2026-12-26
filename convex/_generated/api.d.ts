/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as alerts from "../alerts.js";
import type * as crons from "../crons.js";
import type * as games from "../games.js";
import type * as guests from "../guests.js";
import type * as http from "../http.js";
import type * as lib_here from "../lib/here.js";
import type * as lib_host from "../lib/host.js";
import type * as lib_outside from "../lib/outside.js";
import type * as lib_polite from "../lib/polite.js";
import type * as lib_quote from "../lib/quote.js";
import type * as lib_speech from "../lib/speech.js";
import type * as lib_street from "../lib/street.js";
import type * as limits from "../limits.js";
import type * as memory from "../memory.js";
import type * as news from "../news.js";
import type * as presence from "../presence.js";
import type * as speech from "../speech.js";
import type * as trial from "../trial.js";
import type * as twos from "../twos.js";
import type * as voice from "../voice.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  alerts: typeof alerts;
  crons: typeof crons;
  games: typeof games;
  guests: typeof guests;
  http: typeof http;
  "lib/here": typeof lib_here;
  "lib/host": typeof lib_host;
  "lib/outside": typeof lib_outside;
  "lib/polite": typeof lib_polite;
  "lib/quote": typeof lib_quote;
  "lib/speech": typeof lib_speech;
  "lib/street": typeof lib_street;
  limits: typeof limits;
  memory: typeof memory;
  news: typeof news;
  presence: typeof presence;
  speech: typeof speech;
  trial: typeof trial;
  twos: typeof twos;
  voice: typeof voice;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  staticHosting: import("@convex-dev/static-hosting/_generated/component.js").ComponentApi<"staticHosting">;
  workflow: import("@convex-dev/workflow/_generated/component.js").ComponentApi<"workflow">;
  making: import("@convex-dev/workflow/_generated/component.js").ComponentApi<"making">;
  presence: import("@convex-dev/presence/_generated/component.js").ComponentApi<"presence">;
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
  pausableClock: import("../components/pausableClock/_generated/component.js").ComponentApi<"pausableClock">;
};
