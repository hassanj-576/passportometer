import { afterEach, expect, test, vi } from "vitest";
import { addSeen, loadCountry, loadSeen, saveCountry } from "../src/app/storage.ts";

afterEach(() => vi.unstubAllGlobals());

function stubStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  });
}

test("remembers seen questions per country", () => {
  stubStorage();
  addSeen("pk", "pk-001");
  addSeen("pk", "pk-002");
  expect([...loadSeen("pk")]).toEqual(["pk-001", "pk-002"]);
  expect(loadSeen("tr").size).toBe(0);
});
test("remembers the country", () => {
  stubStorage();
  expect(loadCountry()).toBeNull();
  saveCountry("pk");
  expect(loadCountry()).toBe("pk");
});
test("damaged data counts as nothing seen", () => {
  stubStorage({ "seen:pk": "{oops" });
  expect(loadSeen("pk").size).toBe(0);
});
test("storage works when localStorage throws", () => {
  const blocked = () => {
    throw new Error("blocked");
  };
  vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked });
  addSeen("ar", "ar-001");
  expect(loadSeen("ar").has("ar-001")).toBe(true);
});
