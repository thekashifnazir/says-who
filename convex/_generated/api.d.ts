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
import type * as argue from "../argue.js";
import type * as checked from "../checked.js";
import type * as crons from "../crons.js";
import type * as dare from "../dare.js";
import type * as find from "../find.js";
import type * as http from "../http.js";
import type * as lib_here from "../lib/here.js";
import type * as lib_host from "../lib/host.js";
import type * as lib_lineup from "../lib/lineup.js";
import type * as lib_outside from "../lib/outside.js";
import type * as lib_search from "../lib/search.js";
import type * as limits from "../limits.js";
import type * as presence from "../presence.js";
import type * as progress from "../progress.js";
import type * as quiz from "../quiz.js";
import type * as rival from "../rival.js";
import type * as rooms from "../rooms.js";
import type * as solo from "../solo.js";
import type * as voice from "../voice.js";
import type * as votes from "../votes.js";
import type * as will from "../will.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  alerts: typeof alerts;
  argue: typeof argue;
  checked: typeof checked;
  crons: typeof crons;
  dare: typeof dare;
  find: typeof find;
  http: typeof http;
  "lib/here": typeof lib_here;
  "lib/host": typeof lib_host;
  "lib/lineup": typeof lib_lineup;
  "lib/outside": typeof lib_outside;
  "lib/search": typeof lib_search;
  limits: typeof limits;
  presence: typeof presence;
  progress: typeof progress;
  quiz: typeof quiz;
  rival: typeof rival;
  rooms: typeof rooms;
  solo: typeof solo;
  voice: typeof voice;
  votes: typeof votes;
  will: typeof will;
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
  presence: import("@convex-dev/presence/_generated/component.js").ComponentApi<"presence">;
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
};
