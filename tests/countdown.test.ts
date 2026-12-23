import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { QUESTION_MS, startCountdown } from "../src/app/countdown.ts";

let page: EventTarget;
beforeEach(() => {
  vi.useFakeTimers();
  page = new EventTarget();
  vi.stubGlobal("document", page);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("expires once at 15 seconds", () => {
  const onExpire = vi.fn();
  startCountdown({ ms: QUESTION_MS, onTick: () => {}, onExpire });
  vi.advanceTimersByTime(14_900);
  expect(onExpire).not.toHaveBeenCalled();
  vi.advanceTimersByTime(200);
  expect(onExpire).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(45_000);
  expect(onExpire).toHaveBeenCalledTimes(1);
});
test("reports the time left, never below zero", () => {
  const left: number[] = [];
  startCountdown({ ms: 250, onTick: (ms) => left.push(ms), onExpire: () => {} });
  vi.advanceTimersByTime(1000);
  expect(left[0]).toBe(250);
  expect(left.at(-1)).toBe(0);
});
test("never expires after stop", () => {
  const onExpire = vi.fn();
  const clock = startCountdown({ ms: QUESTION_MS, onTick: () => {}, onExpire });
  vi.advanceTimersByTime(14_000);
  clock.stop();
  vi.advanceTimersByTime(5_000);
  page.dispatchEvent(new Event("visibilitychange"));
  expect(onExpire).not.toHaveBeenCalled();
});
test("time passes while the phone is locked", () => {
  const onExpire = vi.fn();
  startCountdown({ ms: QUESTION_MS, onTick: () => {}, onExpire });
  vi.setSystemTime(Date.now() + 20_000);
  page.dispatchEvent(new Event("visibilitychange"));
  expect(onExpire).toHaveBeenCalledTimes(1);
});
