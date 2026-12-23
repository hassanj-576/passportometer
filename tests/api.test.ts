import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { detectCountry, reportQuestion } from "../src/app/api.ts";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const reply = (r: () => Promise<Response>) => vi.stubGlobal("fetch", vi.fn(r));

test("gives the detected country", async () => {
  reply(async () => Response.json({ code: "pk" }));
  expect(await detectCountry()).toBe("pk");
});
test.each([
  ["over the daily limit", async () => new Response("no", { status: 429 })],
  ["a network error", async () => Promise.reject(new TypeError("offline"))],
  ["something that isn't JSON", async () => new Response("<html>")],
])("gives null for %s", async (_name, r) => {
  reply(r);
  expect(await detectCountry()).toBeNull();
});
test("gives up after 2 seconds", async () => {
  reply(() => new Promise(() => {}));
  const result = detectCountry();
  await vi.advanceTimersByTimeAsync(2000);
  expect(await result).toBeNull();
});
test("reports say whether they were stored", async () => {
  reply(async () => new Response(null, { status: 204 }));
  expect(await reportQuestion("pk-001", "x")).toBe(true);
  reply(async () => new Response(null, { status: 429 }));
  expect(await reportQuestion("pk-001", "x")).toBe(false);
  reply(async () => Promise.reject(new TypeError("offline")));
  expect(await reportQuestion("pk-001", "x")).toBe(false);
});
