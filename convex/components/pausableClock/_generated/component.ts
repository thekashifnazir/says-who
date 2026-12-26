/* eslint-disable */
/**
 * Generated `ComponentApi` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type { FunctionReference } from "convex/server";

/**
 * A utility for referencing a Convex component's exposed API.
 *
 * Useful when expecting a parameter like `components.myComponent`.
 * Usage:
 * ```ts
 * async function myFunction(ctx: QueryCtx, component: ComponentApi) {
 *   return ctx.runQuery(component.someFile.someQuery, { ...args });
 * }
 * ```
 */
export type ComponentApi<Name extends string | undefined = string | undefined> =
  {
    lib: {
      add: FunctionReference<
        "mutation",
        "internal",
        { key: string; seconds: number },
        {
          endsAt: number | null;
          from: number | null;
          left: number;
          setAt: number;
        } | null,
        Name
      >;
      hold: FunctionReference<
        "mutation",
        "internal",
        { atMost?: number; key: string },
        {
          endsAt: number | null;
          from: number | null;
          left: number;
          setAt: number;
        } | null,
        Name
      >;
      read: FunctionReference<
        "query",
        "internal",
        { key: string },
        {
          endsAt: number | null;
          from: number | null;
          left: number;
          setAt: number;
        } | null,
        Name
      >;
      resume: FunctionReference<
        "mutation",
        "internal",
        { at?: number; key: string },
        {
          endsAt: number | null;
          from: number | null;
          left: number;
          setAt: number;
        } | null,
        Name
      >;
      start: FunctionReference<
        "mutation",
        "internal",
        {
          at?: number;
          key: string;
          onDone: import("convex/server").FunctionHandle_future<
            "mutation",
            { key: string },
            null
          >;
          seconds: number;
        },
        {
          endsAt: number | null;
          from: number | null;
          left: number;
          setAt: number;
        },
        Name
      >;
      stop: FunctionReference<
        "mutation",
        "internal",
        { key: string },
        boolean,
        Name
      >;
    };
  };
