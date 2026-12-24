/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as crons from "../crons.js";
import type * as find from "../find.js";
import type * as lib_demo from "../lib/demo.js";
import type * as lib_model from "../lib/model.js";
import type * as lib_proof from "../lib/proof.js";
import type * as lib_search from "../lib/search.js";
import type * as lib_settle from "../lib/settle.js";
import type * as lib_understand from "../lib/understand.js";
import type * as limits from "../limits.js";
import type * as rooms from "../rooms.js";
import type * as voice from "../voice.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  crons: typeof crons;
  find: typeof find;
  "lib/demo": typeof lib_demo;
  "lib/model": typeof lib_model;
  "lib/proof": typeof lib_proof;
  "lib/search": typeof lib_search;
  "lib/settle": typeof lib_settle;
  "lib/understand": typeof lib_understand;
  limits: typeof limits;
  rooms: typeof rooms;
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
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
};
