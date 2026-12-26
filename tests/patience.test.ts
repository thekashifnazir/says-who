import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { inTime, LONG, TooSlow } from "../src/patience";
import { sayError } from "../src/types";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

it("hands over what it was waiting for, good or bad", async () => {
  await expect(inTime(Promise.resolve("in"))).resolves.toBe("in");
  await expect(inTime(Promise.reject(new Error("no")))).rejects.toThrow("no");
  expect(vi.getTimerCount()).toBe(0);
});

it("gives up in the end, and says so kindly", async () => {
  const late = inTime(new Promise(() => {})).catch((e: unknown) => e);
  await vi.advanceTimersByTimeAsync(LONG);
  const why = await late;
  expect(why).toBeInstanceOf(TooSlow);
  expect(sayError(why)).toBe("Nobody’s come to the door. That’s us, not you. Try again.");
});
