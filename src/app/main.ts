import "./styles.css";
import { findCountry } from "../shared/countries.ts";
import { pickGame } from "../shared/picking.ts";
import type { Country, Question } from "../shared/types.ts";
import { count, detectCountry } from "./api.ts";
import { h } from "./dom.ts";
import { showLanding } from "./screens/landing.ts";
import { showQuiz } from "./screens/quiz.ts";
import { showShared } from "./screens/shared.ts";
import { showVerdict } from "./screens/verdict.ts";
import { loadCountry, loadSeen, saveCountry } from "./storage.ts";

const root = document.getElementById("app")!;
let leave: () => void = () => {};

function go(country: Country | null, show: () => () => void) {
  leave();
  const style = document.documentElement.style;
  for (const key of ["tint", "accent", "ink"] as const)
    if (country) style.setProperty(`--${key}`, country[key]);
    else style.removeProperty(`--${key}`);
  leave = show();
  scrollTo(0, 0);
}

export function parseResultPath(path: string): { country: Country; score: number } | null {
  const match = /^\/([a-z]{2})\/(\d|10)\/?$/.exec(path);
  const country = match && findCountry(match[1]!);
  return country?.ready ? { country, score: Number(match![2]) } : null;
}

const loading = new Map<string, Promise<Question[]>>();
function loadQuestions(code: string): Promise<Question[]> {
  let request = loading.get(code);
  if (!request) {
    request = fetch(`/questions/${code}.json`, { signal: AbortSignal.timeout(10_000) }).then((r) => {
      if (!r.ok) throw new Error(`Questions: ${r.status}`);
      return r.json() as Promise<Question[]>;
    });
    loading.set(code, request);
    request.then((q) => ready.set(code, q)).catch(() => loading.delete(code));
  }
  return request;
}
/** Questions that have arrived. Starting straight from a tap lets phones open the keyboard. */
const ready = new Map<string, Question[]>();

function landing(country: Country | null, missing: string | null = null) {
  if (country?.ready) void loadQuestions(country.code).catch(() => {});
  go(country, () =>
    showLanding(root, {
      country,
      missing,
      onPick: (picked) => {
        saveCountry(picked.code);
        landing(picked);
      },
      onStart: start,
    }),
  );
}

function start(country: Country) {
  const pool = ready.get(country.code);
  if (pool) return quiz(country, pool);
  notice(country, h("h1", { role: "status" }, "Opening your passport…"));
  loadQuestions(country.code).then(
    // Wait for a tap: phones only open the keyboard straight after one, and the clock starts at once.
    () => notice(country, h("h1", {}, "Your passport is ready."), tapToStart("I'm ready")),
    () => notice(country, h("h1", {}, "Couldn't load the questions."), h("p", {}, "Check your connection, then try again."), tapToStart("Try again")),
  );

  function tapToStart(label: string) {
    return h("button", { class: "main", type: "button", onclick: () => start(country) }, label);
  }
}

function notice(country: Country, ...content: HTMLElement[]) {
  go(country, () => {
    root.replaceChildren(h("div", { class: "screen landing" }, ...content));
    return () => {};
  });
}

function quiz(country: Country, pool: Question[]) {
  count("start", country.code);
  const questions = pickGame(pool, loadSeen(country.code));
  go(country, () =>
    showQuiz(root, {
      country,
      questions,
      onDone: (score) => {
        count("finish", country.code, score);
        go(country, () => showVerdict(root, { country, score, onAgain: () => start(country) }));
      },
    }),
  );
}

async function open() {
  const shared = parseResultPath(location.pathname);
  if (shared) return go(shared.country, () => showShared(root, shared));
  if (location.pathname !== "/") history.replaceState(null, "", "/");
  root.replaceChildren(h("p", { class: "checking", role: "status" }, "Checking your papers…"));
  const code = loadCountry() ?? (await detectCountry());
  const country = (code && findCountry(code)) || null;
  landing(country, code && !country ? regionName(code) : null);
}

function regionName(code: string): string | null {
  try {
    return new Intl.DisplayNames(["en"], { type: "region", fallback: "none" }).of(code.toUpperCase()) ?? null;
  } catch {
    return null;
  }
}

void open();
