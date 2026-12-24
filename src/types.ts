import type { FunctionReturnType } from "convex/server";
import { ConvexError } from "convex/values";
import type { api } from "../convex/_generated/api";

export type Room = NonNullable<FunctionReturnType<typeof api.rooms.view>>;
export type Player = Room["players"][number];
export type Mine = FunctionReturnType<typeof api.votes.mine> | undefined;

export function sayError(error: unknown): string {
  if (error instanceof ConvexError && typeof error.data === "string") return error.data;
  return "That didn’t work. Try again.";
}
