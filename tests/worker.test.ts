import { expect, test } from "vitest";
import worker, { type Env } from "../worker/index.ts";

function setup(allowed = true) {
  const rows: unknown[][] = [];
  const env: Env = {
    ASSETS: { fetch: async () => new Response("page") },
    DB: { prepare: () => ({ bind: (...values: unknown[]) => ({ run: async () => void rows.push(values) }) }) },
    REPORT_LIMIT: { limit: async () => ({ success: allowed }) },
  };
  return { env, rows };
}
function country(code?: string) {
  const request = new Request("https://example.org/api/country");
  Object.defineProperty(request, "cf", { value: code ? { country: code } : undefined });
  return worker.fetch(request, setup().env);
}
const report = (body: string, s = setup()) =>
  worker.fetch(new Request("https://example.org/api/report", { method: "POST", body, headers: { "cf-connecting-ip": "203.0.113.9" } }), s.env);

test.each([["PK", "pk"], ["XX", null], ["T1", null], [undefined, null]])("country %s gives %s", async (cf, code) => {
  const response = await country(cf);
  expect(await response.json()).toEqual({ code });
  expect(response.headers.get("cache-control")).toBe("no-store");
});
test("stores only the question, the answer and the time", async () => {
  const s = setup();
  const response = await report(JSON.stringify({ questionId: "pk-001", typed: "1948" }), s);
  expect(response.status).toBe(204);
  expect(s.rows).toEqual([["pk-001", "1948", expect.stringMatching(/^\d{4}-\d\d-\d\dT/)]]);
});
test.each([
  ["bad id", JSON.stringify({ questionId: "pk-1; DROP", typed: "x" })],
  ["missing answer", JSON.stringify({ questionId: "pk-001" })],
  ["huge answer", JSON.stringify({ questionId: "pk-001", typed: "x".repeat(101) })],
  ["not JSON", "hello"],
  ["null", "null"],
])("refuses %s", async (_name, body) => {
  const s = setup();
  expect((await report(body, s)).status).toBe(400);
  expect(s.rows).toEqual([]);
});
test("limits repeated reports", async () => {
  const s = setup(false);
  expect((await report(JSON.stringify({ questionId: "pk-001", typed: "" }), s)).status).toBe(429);
  expect(s.rows).toEqual([]);
});
test("unknown API addresses are 404 and other pages come from files", async () => {
  expect((await worker.fetch(new Request("https://example.org/api/nope"), setup().env)).status).toBe(404);
  expect((await worker.fetch(new Request("https://example.org/api/report"), setup().env)).status).toBe(404);
  expect(await (await worker.fetch(new Request("https://example.org/"), setup().env)).text()).toBe("page");
});
