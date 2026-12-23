# Patriot Quiz Game (Plan 1 of 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The complete game, playable for Pakistan with 30 checked questions, online with working share cards.

**Architecture:** A static site with no UI framework. Pure logic (marking, picking, countdown, card drawing) lives in `src/shared` and is unit tested; screens live in `src/app`. A build script writes one preview image and one HTML page per country and score. A small Cloudflare Worker handles only `/api/country` and `/api/report`.

**Tech Stack:** TypeScript, Vite 8, Vitest 5, Playwright, `@resvg/resvg-js`, `flag-icons`, Wrangler 4 (4.36 or later), Cloudflare Workers static assets and D1.

**Spec:** `docs/superpowers/specs/2026-12-23-patriot-quiz-design.md`

**Not in this plan:** the question-writing pipeline, the other countries, Pakistan's remaining 70+ questions and per-country jokes. Those are Plan 2, written after this version has been played on a phone.

## Global Constraints

- No LLM at runtime. No accounts or leaderboards. English interface.
- 10 questions per game: 3 easy, 4 medium, 3 hard; 2 of them history.
- 15 seconds per question. One try each, with Skip.
- Round shapes everywhere: no square corners on any visible box. Visual reference: `.superpowers/brainstorm/57713-1798037003/content/border-soft.html`, option 2.
- Font: Fredoka, weights 500 and 600, self-hosted. No requests to third-party hosts at runtime.
- Text on a country's tint meets 4.5:1 contrast.
- `prefers-reduced-motion: reduce` replaces page turns and stamp bounces with fades.
- Quiz controls (question, timer ring, input, button) fit in 375x400 px, the space left above a phone keyboard.
- Cards never show questions or answers. Wide 1200x630, tall 1080x1920.
- Reports store question id, typed answer and time only. Never an IP address.
- The site name and address come only from `src/shared/site.ts`.
- Commit messages end with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

1. Pressing "Stamp it" as the clock hits zero: the question is marked once, and no question is skipped. (Task 4)
2. Answers typed with a phone's autocorrect: trailing space, curly apostrophe, full stop, capitals. All still match. (Task 2)
3. Country lookup is slow, blocked or over its daily cap: the country list appears within 2 seconds. (Task 6)
4. Phone locked or app switched mid-question: on return the time has really passed, and the question is marked. (Task 4)
5. A result link with nonsense in it (`/pk/99`, `/zz/3`): the normal landing page, no error. (Task 7)

## Files

| File | Responsibility |
|---|---|
| `src/shared/types.ts` | Shared types |
| `src/shared/site.ts` | Site name and address |
| `src/shared/countries.ts` | Country list, colours, ready flag |
| `src/shared/ranks.ts` | Rank and joke per score |
| `src/shared/marking.ts` | Is this answer right? |
| `src/shared/picking.ts` | Choose 10 questions |
| `src/shared/checkQuestions.ts` | Validate a question file |
| `src/shared/card.ts` | Draw either card as SVG |
| `src/app/countdown.ts`, `game.ts` | Clock and game state |
| `src/app/storage.ts` | Seen questions, chosen country |
| `src/app/screens/{landing,quiz,verdict,shared}.ts` | One file per screen |
| `src/app/share.ts`, `main.ts`, `styles.css` | Sharing, startup, styles |
| `public/questions/pk.json` | Pakistan's questions |
| `scripts/check-questions.ts`, `scripts/build-results.ts` | Command-line check; cards and result pages |
| `worker/index.ts`, `worker/schema.sql`, `wrangler.jsonc` | API and hosting |

---

### Task 1: Project setup, countries and ranks

**Files:** Create `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/shared/{types,site,countries,ranks}.ts`; Test `tests/countries.test.ts`

**Interfaces — Produces:**

```ts
// types.ts
export type Difficulty = "easy" | "medium" | "hard";
export type Subject = "history" | "food" | "sport" | "culture" | "places" | "people" | "everyday"; // culture = music and film
export interface Question {
  id: string;            // "pk-001"
  text: string; answer: string;
  accept: string[];      // other accepted answers
  reject: string[];      // look-alikes that must never pass
  subject: Subject; difficulty: Difficulty;
  source: string;        // https URL
  checked: boolean;
}
export interface Country {
  code: string;          // lowercase ISO, "pk"
  name: string;
  tint: string; accent: string; ink: string; // #rrggbb
  ready: boolean;
}
// site.ts
export const SITE: { name: string; url: string } // name "Passport Check" (placeholder); url from VITE_SITE_URL, default "http://localhost:5173"
// countries.ts
export const COUNTRIES: Country[];
export function findCountry(code: string): Country | undefined; // ignores case
// ranks.ts
export const RANKS: { rank: string; joke: string }[]; // index = score
```

Ranks 0 to 10: Traitor, Flight risk, Suspicious, Tourist, Exchange student, Visa pending, Resident, Local, Citizen, National treasure, True patriot.

Jokes 0 to 10: "Holder has been reported to their grandmother." / "Holder kept looking at the exit." / "Holder answered every question with a question." / "Holder asked the officer for directions." / "Holder has been here a semester, tops." / "Holder's paperwork is somewhere in a drawer." / "Holder knows the good bakery, not the history." / "Holder complained about the queue correctly." / "Holder may skip the line." / "Holder was asked for a selfie." / "Holder corrected the officer."

Countries: `pk` Pakistan tint `#bfe8d2` accent `#1d7a4c` ink `#17543a`, ready. To prove colours vary, also `tr` Türkiye tint `#ffd3d0` accent `#c8323a` ink `#6b1a20`, and `ar` Argentina tint `#cfe6fa` accent `#c98a00` ink `#1f4468`, both not ready.

- [ ] **Step 1:** Create the project files. Scripts: `dev`, `test` (`vitest run`), `typecheck` (`tsc --noEmit`), `build` (`vite build`). Run `npm install`.
- [ ] **Step 2: Write the failing tests**

```ts
test("there is a rank for every score", () => {
  expect(RANKS).toHaveLength(11);
  expect(RANKS[0].rank).toBe("Traitor");
  expect(RANKS[10].rank).toBe("True patriot");
});
test("lookup ignores case", () => expect(findCountry("PK")?.name).toBe("Pakistan"));
test("unknown country", () => expect(findCountry("zz")).toBeUndefined());
test.each(COUNTRIES)("$name text is readable on its tint", c =>
  expect(contrast(c.ink, c.tint)).toBeGreaterThanOrEqual(4.5)); // WCAG ratio helper in the test file
```

- [ ] **Step 3:** Run `npm test`. Expected: FAIL, modules missing.
- [ ] **Step 4:** Implement the four shared files.
- [ ] **Step 5:** Run `npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 6:** Commit `feat: project setup, countries and ranks`.

### Task 2: Marking answers

**Files:** Create `src/shared/marking.ts`; Test `tests/marking.test.ts`

**Interfaces — Consumes:** `Question`. **Produces:** `normalise(s: string): string`; `isCorrect(q: Pick<Question, "answer" | "accept" | "reject">, typed: string): boolean`

`normalise`: lowercase; NFKD and drop U+0300–036F and U+064B–065F; map ß→ss, ø→o, ł→l, æ→ae, œ→oe, đ→d, ı→i; drop a leading "the "; then remove everything that isn't a letter, mark or digit, including spaces.

`isCorrect`, in order: empty is false; exact match with answer or accept is true; exact match with reject is false; if the typed text or the candidate contains a digit, only exact counts; otherwise use edit distance where swapping two neighbouring letters costs 1. Allowance by candidate length: 0 up to 3, 1 for 4 to 7, 2 for 8 or more. If any reject is as close as or closer than the best candidate, false.

- [ ] **Step 1: Write the failing tests**

```ts
const q = (answer: string, accept: string[] = [], reject: string[] = []) => ({ answer, accept, reject });
test.each([
  [q("Karachi"), "karachi"], [q("Karachi"), "Karachj"], [q("Karachi"), "Kraachi"],
  [q("Karachi"), " Karachi. "],
  [q("Atatürk"), "ataturk"], [q("Minar-e-Pakistan"), "minar e pakistan"],
  [q("Shah Jahan's tomb"), "Shah Jahan’s tomb"],
  [q("The Beatles"), "beatles"], [q("Beatles"), "the beatles"],
  [q("John F. Kennedy", ["JFK", "Kennedy"]), "J.F.K."],
  [q("Lahore", ["لاہور"]), "لاہور"],
  [q("1947"), "1947"],
])("accepts %o typed as %s", (question, typed) => expect(isCorrect(question, typed)).toBe(true));
test.each([
  [q("Iraq", [], ["Iran"]), "Iran"], [q("Iraq", [], ["Iran"]), "Irn"],
  [q("1947"), "1948"], [q("1947"), "19477"],
  [q("Oud"), "Out"], [q("Karachi"), "Karac"],
  [q("Karachi"), ""], [q("Karachi"), "..."],
])("refuses %o typed as %s", (question, typed) => expect(isCorrect(question, typed)).toBe(false));
```

- [ ] **Step 2:** Run `npx vitest run tests/marking.test.ts`. Expected: FAIL, module missing.
- [ ] **Step 3:** Implement both functions.
- [ ] **Step 4:** Run it again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: forgiving answer marking`.

### Task 3: Pakistan's questions, the checker and picking

**Files:** Create `src/shared/checkQuestions.ts`, `src/shared/picking.ts`, `scripts/check-questions.ts`, `public/questions/pk.json`; Test `tests/questions.test.ts`, `tests/picking.test.ts`

**Interfaces — Consumes:** `Question`, `normalise`, `isCorrect`. **Produces:**
- `checkQuestions(code: string, questions: Question[], minimum: number): string[]` (problems; empty means good)
- `pickGame(pool: Question[], seen: ReadonlySet<string>, random?: () => number): Question[]`
- `npm run check:questions` (runs with `tsx`, minimum 30, exits 1 on any problem)

Checker rules, one message each naming the question id: id matches `^<code>-\d{3}$` and is unique; text at most 15 words; answer at most 15 characters; no two questions with the same normalised text; normalised answer (4+ characters) not inside the normalised text; no reject entry equal to an accepted answer; `source` starts with `https://`; `checked` is true. Whole file: at least `minimum` questions, and at least 3 easy, 4 medium, 3 hard and 2 history.

Picking: choose 2 history questions first, then fill the remaining difficulty slots with non-history questions, always taking the candidate that is unseen, then from the subject used least so far, then random. If a rule can't be met, relax subject first, then seen, never difficulty. Return them easy, medium, hard.

- [ ] **Step 1: Write the failing tests**

```ts
// questions.test.ts: a valid 30-question fixture gives []; then one test per rule above that
// breaks only that rule and expects exactly one message containing the question id (or "minimum").
// picking.test.ts, using a generated 60-question pool and a seeded random, repeated for 200 seeds:
expect(game.map(q => q.difficulty)).toEqual(["easy","easy","easy","medium","medium","medium","medium","hard","hard","hard"]);
expect(new Set(game.map(q => q.id)).size).toBe(10);
expect(game.filter(q => q.subject === "history")).toHaveLength(2);
// with exactly one valid unseen game left in the pool, that game is returned
// with every question seen, 10 questions are still returned
```

- [ ] **Step 2:** Run `npx vitest run tests/questions.test.ts tests/picking.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `checkQuestions`, `pickGame` and the script.
- [ ] **Step 4:** Run them again. Expected: PASS.
- [ ] **Step 5:** Draft 40 Pakistan questions: about 8 history, the rest spread over the other six subjects, 12 easy, 16 medium, 12 hard. Avoid disputed borders, live conflicts, religion and facts that change. Then open each source page and set `checked: true` only where the page states the answer. Delete the rest; keep at least 30.
- [ ] **Step 6:** Run `npm run check:questions`. Expected: `pk: N questions, 0 problems`, N at least 30.
- [ ] **Step 7:** Commit `feat: Pakistan questions with checker and picker`.

### Task 4: Clock and game state

**Files:** Create `src/app/countdown.ts`, `src/app/game.ts`, `src/app/storage.ts`; Test `tests/countdown.test.ts`, `tests/game.test.ts`, `tests/storage.test.ts`

**Interfaces — Produces:**

```ts
export const QUESTION_MS = 15_000;
export function startCountdown(o: { ms: number; onTick(left: number): void; onExpire(): void }): { stop(): void };
export interface Game {
  readonly index: number; readonly current: Question; readonly score: number;
  readonly results: (boolean | null)[];      // length 10, null = not answered yet
  readonly phase: "asking" | "feedback" | "done";
  answer(typed: string): boolean | null;     // null if not in "asking"
  next(): void;                              // does nothing unless in "feedback"
}
export function createGame(questions: Question[]): Game;
export function loadSeen(code: string): Set<string>;
export function addSeen(code: string, id: string): void;
export function loadCountry(): string | null;
export function saveCountry(code: string): void;
```

The countdown works from a `Date.now()` deadline, ticks every 100 ms and re-checks on `visibilitychange`. `onExpire` fires at most once and never after `stop()`. Skip is `answer("")`. Storage falls back to memory when `localStorage` throws.

- [ ] **Step 1: Write the failing tests** (fake timers)

```ts
test("expires once at 15 seconds");              // not at 14_900, once by 15_100, still once at 60_000
test("never expires after stop");
test("time passes while the phone is locked");   // jump the clock 20s without ticks, fire visibilitychange: expired once
test("submitting as time runs out marks once", () => {
  game.answer("Karachi"); expect(game.answer("")).toBeNull();
  expect(game.index).toBe(0); expect(game.results.filter(r => r !== null)).toHaveLength(1);
});
test("ten answers finish the game");             // phase "done", score equals number of true results
test("next does nothing while asking");
test("storage works when localStorage throws");
```

- [ ] **Step 2:** Run the three files. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run them again. Expected: PASS.
- [ ] **Step 5:** Commit `feat: countdown and game state`.

### Task 5: Cards and result pages

**Files:** Create `src/shared/card.ts`, `scripts/build-results.ts`, `src/assets/fonts/Fredoka-{Medium,SemiBold}.ttf` with the OFL licence; Modify `package.json` (`build` becomes `vite build && tsx scripts/build-results.ts`), `index.html`; Test `tests/card.test.ts`

**Interfaces — Produces:**
- `cardSvg(o: { country: Country; score: number; shape: "wide" | "tall"; flagSvg: string; siteLabel: string; fontCss?: string }): string`
- `resultHtml(index: string, country: Country, score: number, siteUrl: string): string`, exported from `scripts/build-results.ts`
- For each ready country and score: `dist/cards/pk-3.png` and `dist/pk/3.html` (Cloudflare serves the latter at `/pk/3`)

Layout follows the mockup's option 2 card: open passport on the country tint; round flag, name and joke on the left page; round stamp with rank and `3/10` on the right, "Entry not advised" around the top for 0 to 4, "Entry considered" for 5 to 7, "Welcome home" for 8 to 10; footer "Would your country let you in?" and the site address. The tall card stacks the pages, with everything inside the middle 1080x1420 so story buttons don't cover it. Longest rank, "National treasure", wraps to two lines.

Preview tags: `og:title` and `twitter:title` = `3/10 on Pakistan: Tourist`; description `Would your country let you in?`; absolute `og:image` URL; `twitter:card` = `summary_large_image`.

- [ ] **Step 1: Write the failing tests**

```ts
test("card shows country, rank, score, joke and address, for both shapes");
test("sizes are 1200x630 and 1080x1920");
test("names with & are escaped");              // "Trinidad & Tobago" appears as &amp;
test("result page has an absolute image URL and the large card type");
test("result page has exactly one og:image");
```

- [ ] **Step 2:** Run `npx vitest run tests/card.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. Use `flag-icons` 1x1 flags, and resvg with the two TTF files and system fonts turned off.
- [ ] **Step 4:** Run the tests, then `npm run build`. Expected: PASS; 11 PNGs and 11 pages.
- [ ] **Step 5:** Look at the 0, 3, 9 and 10 cards at full size and at 300 px wide. Text doesn't overlap or touch the stamp, and rank and score are readable when small.
- [ ] **Step 6:** Commit `feat: result cards and pages`.

### Task 6: Worker

**Files:** Create `worker/index.ts`, `worker/schema.sql`, `wrangler.jsonc`, `src/app/api.ts`; Test `tests/worker.test.ts`, `tests/api.test.ts`

**Interfaces — Produces:**
- `GET /api/country` returns `{ code: string | null }`, lowercase, from `request.cf.country`; `null` for missing, `XX` or `T1`; `cache-control: no-store`
- `POST /api/report` takes `{ questionId, typed }`; 204 when stored; 400 unless the id matches `^[a-z]{2}-\d{3}$` and typed is a string of at most 100 characters; 429 when rate limited
- `detectCountry(): Promise<string | null>` and `reportQuestion(questionId: string, typed: string): Promise<boolean>` in `src/app/api.ts`; neither ever throws; `detectCountry` gives up after 2 seconds

Config: assets from `dist`, binding `ASSETS`, `not_found_handling` `"single-page-application"`, `run_worker_first` `["/api/*"]`; D1 binding `DB`; rate limiter `REPORT_LIMIT`, 10 per 60 seconds, keyed by IP in memory only and never stored. Table: `reports(id INTEGER PRIMARY KEY, question_id TEXT NOT NULL, typed TEXT NOT NULL, created_at TEXT NOT NULL)`. Insert with bound parameters.

- [ ] **Step 1: Write the failing tests:** each response above against stub bindings; the inserted values are exactly question id, typed and time; `detectCountry` gives `null` for a 429, a network error, and no reply after 2 seconds.
- [ ] **Step 2:** Run both files. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run them again, then `npm run build && npx wrangler dev` and `curl localhost:8787/api/country`. Expected: PASS, and JSON with a `code` field.
- [ ] **Step 5:** Commit `feat: country lookup and question reports`.

### Task 7: Screens

**Files:** Create `src/app/main.ts`, `src/app/styles.css`, `src/app/screens/{landing,quiz,verdict,shared}.ts`; Test `tests/e2e/game.spec.ts`, `playwright.config.ts`

**Interfaces — Consumes:** everything above. **Produces:** each screen exports `show<Name>(root: HTMLElement, props): () => void`, returning a clean-up function. `parseResultPath(path: string): { country: Country; score: number } | null` in `main.ts`; score must be 0 to 10.

- **Landing:** closed passport in the country's colours, name and flag, "Start", "Not your country?". A saved choice beats detection. The list is searchable. A country that isn't ready says "The officer for Türkiye isn't on duty yet. Pick another passport."
- **Quiz:** one text input stays in the page for the whole game so the phone keyboard never closes. It has autocomplete, autocorrect, autocapitalize and spellcheck off. The clock starts when the page turn ends (450 ms; 0 with reduced motion). The ring drains round the stamp spot and turns coral and pulses in the last 5 seconds. Enter submits.
- **Feedback:** the stamp lands. Right: moves on after 1.5 seconds. Wrong: shows "It was Karachi" and waits for "Next" or Enter. "This is wrong" turns into "Reported, thanks" or "Couldn't send, try again".
- **Verdict:** passport opens flat, the large stamp slams down, then the share buttons and "Go again" appear.
- **Shared result** (`/pk/3`): that card, then the button "Would your country let you in?", which opens the landing page.
- The result of each question is announced to screen readers, and focus is always visible.

- [ ] **Step 1: Write the failing Playwright tests** on an iPhone-sized Chromium and a desktop one, with `/api/country` stubbed:

```ts
test("Pakistani visitor plays ten questions and sees a rank");  // answers read from pk.json; all right gives "True patriot"
test("running out of time marks the typed answer");              // fake clock, "Karachj"-style typo passes
test("skipping everything gives Traitor");
test("country list appears when lookup fails");
test("not-ready country offers the list");
test("bad result links show the landing page");                  // /pk/99 and /zz/3, no console errors
test("quiz controls fit in 375x400");
test("no visible box has square corners");                       // buttons, inputs, passport, pages
```

- [ ] **Step 2:** Run `npx playwright test`. Expected: FAIL.
- [ ] **Step 3:** Implement the screens and styles.
- [ ] **Step 4:** Run `npx playwright test && npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 5:** Take screenshots of all screens on both sizes and compare them with the mockup. Fix anything boxy, cramped or harsh.
- [ ] **Step 6:** Commit `feat: playable game`.

### Task 8: Sharing

**Files:** Create `src/app/share.ts`; Modify `src/app/screens/verdict.ts`; Test `tests/share.test.ts`, `tests/e2e/share.spec.ts`

**Interfaces — Produces:** `shareText(country: Country, score: number): string`; `xPostUrl(country: Country, score: number): string`; `tallCardBlob(country: Country, score: number): Promise<Blob>`; `canShareImage(file: File): boolean`

Text: `I got 3/10 on Pakistan. Official status: Tourist. Would your country let you in?` The link goes alongside as `<site>/pk/3`. X uses `https://x.com/intent/post` with `text` and `url`.

The tall card is drawn as soon as the verdict appears, with fonts embedded in the SVG, because phones only allow sharing straight from a tap. A touch device that can share files gets one "Share" button plus "Save image". Everything else gets "Post on X", "Save image", "Copy image" and "Copy link". Closing the share menu is not an error. If drawing fails, the link options still work.

- [ ] **Step 1: Write the failing tests:** exact text and X URL; phone shows Share; desktop shows the four buttons; cancelling the share menu shows no error; a failed card still leaves "Post on X" and "Copy link"; the saved image is a 1080x1920 PNG.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the full suite. Expected: PASS. Open the saved image and check the lettering is Fredoka.
- [ ] **Step 5:** Commit `feat: share results`.

### Task 9: Put it online

**Files:** Create `README.md` (run, test, deploy, read reports, change name and address)

- [ ] **Step 1:** Ask Hassan to run `! npx wrangler login`, and confirm they're happy for the test version to go on a public `workers.dev` address.
- [ ] **Step 2:** Create the D1 database, put its id in `wrangler.jsonc`, and apply `worker/schema.sql` remotely.
- [ ] **Step 3:** Build with `VITE_SITE_URL` set to the `workers.dev` address and run `npx wrangler deploy`.
- [ ] **Step 4:** Check the live site: `/api/country` returns a country; `/pk/3` answers 200 without a redirect and has the right tags; its image loads; one test report is stored, then deleted.
- [ ] **Step 5:** Hassan plays it on a real phone and pastes a result link into an X draft to see the preview. Note whether 15 seconds feels right.
- [ ] **Step 6:** Commit `docs: running and deploying`.
