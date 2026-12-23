export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DB: { prepare(sql: string): { bind(...values: unknown[]): { run(): Promise<unknown> } } };
  REPORT_LIMIT: { limit(o: { key: string }): Promise<{ success: boolean }> };
}

const status = (code: number) => new Response(null, { status: code });

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/country" && request.method === "GET") return country(request);
    if (pathname === "/api/report" && request.method === "POST") return report(request, env);
    if (pathname.startsWith("/api/")) return status(404);
    return env.ASSETS.fetch(request);
  },
};

function country(request: Request): Response {
  const code = (request as Request & { cf?: { country?: string } }).cf?.country;
  // XX is unknown, T1 is Tor.
  const known = code && code !== "XX" && code !== "T1";
  return Response.json({ code: known ? code.toLowerCase() : null }, { headers: { "cache-control": "no-store" } });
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
