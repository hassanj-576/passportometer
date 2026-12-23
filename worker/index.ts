import { findCountry } from "../src/shared/countries.ts";

export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DB: { prepare(sql: string): { bind(...values: unknown[]): { run(): Promise<unknown> } } };
  REPORT_LIMIT: Limiter;
  COUNT_LIMIT: Limiter;
}

interface Limiter { limit(o: { key: string }): Promise<{ success: boolean }> }

const status = (code: number) => new Response(null, { status: code });

export default {
  async fetch(request: Request, env: Env, ctx?: { waitUntil(p: Promise<unknown>): void }): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/country" && request.method === "GET") return country(request, env, ctx);
    if (pathname === "/api/report" && request.method === "POST") return report(request, env);
    if (pathname === "/api/count" && request.method === "POST") return count(request, env);
    if (pathname.startsWith("/api/")) return status(404);
    return env.ASSETS.fetch(request);
  },
};

async function country(request: Request, env: Env, ctx?: { waitUntil(p: Promise<unknown>): void }): Promise<Response> {
  const code = (request as Request & { cf?: { country?: string } }).cf?.country;
  // XX is unknown, T1 is Tor.
  const known = code && code !== "XX" && code !== "T1";
  const saved = addOne(env, known ? code.toLowerCase() : "xx", "visit").catch(() => {});
  // Reply straight away and finish counting afterwards.
  if (ctx) ctx.waitUntil(saved);
  else await saved;
  return Response.json({ code: known ? code.toLowerCase() : null }, { headers: { "cache-control": "no-store" } });
}

/** Adds one to today's total. Only totals are stored, nothing about the visitor. */
function addOne(env: Env, countryCode: string, event: string, score = -1): Promise<unknown> {
  return env.DB.prepare("INSERT INTO counts (day, country, event, score, total) VALUES (?, ?, ?, ?, 1) ON CONFLICT DO UPDATE SET total = total + 1")
    .bind(new Date().toISOString().slice(0, 10), countryCode, event, score)
    .run();
}

async function count(request: Request, env: Env): Promise<Response> {
  const { success } = await env.COUNT_LIMIT.limit({ key: request.headers.get("cf-connecting-ip") ?? "unknown" });
  if (!success) return status(429);

  const body = (await request.json().catch(() => null)) as { event?: unknown; country?: unknown; score?: unknown } | null;
  const { event, country: code, score } = body ?? {};
  if (typeof code !== "string" || !findCountry(code)) return status(400);
  if (event === "start" && score === undefined) await addOne(env, code.toLowerCase(), event);
  else if ((event === "finish" || event === "x" || event === "share") && Number.isInteger(score) && Number(score) >= 0 && Number(score) <= 10)
    await addOne(env, code.toLowerCase(), event, Number(score));
  else return status(400);
  return status(204);
}

async function report(request: Request, env: Env): Promise<Response> {
  // The address is only used to count requests. It is never stored.
  const { success } = await env.REPORT_LIMIT.limit({ key: request.headers.get("cf-connecting-ip") ?? "unknown" });
  if (!success) return status(429);

  const body = (await request.json().catch(() => null)) as { questionId?: unknown; typed?: unknown } | null;
  const { questionId, typed } = body ?? {};
  if (typeof questionId !== "string" || !/^[a-z]{2}-\d{3}$/.test(questionId)) return status(400);
  if (typeof typed !== "string" || typed.length > 100) return status(400);

  await env.DB.prepare("INSERT INTO reports (question_id, typed, created_at) VALUES (?, ?, ?)")
    .bind(questionId, typed, new Date().toISOString())
    .run();
  return status(204);
}
