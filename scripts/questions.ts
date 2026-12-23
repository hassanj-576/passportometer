/**
 * Turns drafts into checked question files.
 *   tsx scripts/questions.ts check pk   shows what each source page says
 *   tsx scripts/questions.ts build pk   adds the backed-up questions to public/questions/pk.json
 *
 * Draft line: text|answer|accept;accept|reject;reject|subject level|Wikipedia page|evidence
 * Evidence is a pattern the page must contain ("~" means "or"). Lines starting with # are left out.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { normalise } from "../src/shared/marking.ts";
import type { Difficulty, Question, Subject } from "../src/shared/types.ts";

const SUBJECTS: Record<string, Subject> = { hi: "history", fo: "food", sp: "sport", cu: "culture", pl: "places", pe: "people", ev: "everyday" };
const LEVELS: Record<string, Difficulty> = { e: "easy", m: "medium", h: "hard" };
const SHARED = ".cache/wiki.json";
/** Each country saves its own pages, so several can be checked side by side. */
const cacheFile = (code: string) => `.cache/wiki-${code}.json`;

interface Draft { text: string; answer: string; accept: string[]; reject: string[]; subject: Subject; difficulty: Difficulty; page: string; evidence: RegExp }
type Pages = Record<string, { title: string; text: string }>;

function readDrafts(code: string): Draft[] {
  const list = (s = "") => s.split(";").map((x) => x.trim()).filter(Boolean);
  return readFileSync(`data/drafts/${code}.txt`, "utf8").split("\n").filter((l) => l.trim() && !l.startsWith("#")).map((line) => {
    const [text, answer, accept, reject, kind, page, ...rest] = line.split("|").map((p) => p.trim());
    const [subject, level] = (kind ?? "").split(" ");
    if (!text || !answer || !page || !SUBJECTS[subject!] || !LEVELS[level!]) throw new Error(`Bad line: ${line}`);
    return { text, answer, accept: list(accept), reject: list(reject), subject: SUBJECTS[subject!]!, difficulty: LEVELS[level!]!, page, evidence: new RegExp((rest.join("|") || answer).replace(/~/g, "|"), "i") };
  });
}

/** Wikitext to readable text. Infobox values are kept, because they often hold the fact. */
function clean(wikitext: string): string {
  return wikitext
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<ref[^>]*\/>/g, "")
    .replace(/<ref[\s\S]*?<\/ref>/g, "")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\{\{(?:convert|cvt)\|([^|}]*)\|([^|}]*)[^}]*\}\}/gi, "$1 $2")
    .replace(/'{2,}/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ");
}

async function loadPages(code: string, titles: string[]): Promise<Pages> {
  const read = (file: string): Pages => (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {});
  const own = read(cacheFile(code));
  const cache: Pages = { ...read(SHARED), ...own };
  const missing = [...new Set(titles)].filter((t) => !cache[t]);
  for (let i = 0; i < missing.length; i += 25) {
    const batch = missing.slice(i, i + 25);
    let more: Record<string, string> = {};
    do {
      const query = new URLSearchParams({ action: "query", prop: "revisions", rvprop: "content", rvslots: "main", redirects: "1", format: "json", formatversion: "2", maxlag: "5", titles: batch.join("|"), ...more });
      const response = await fetch(`https://en.wikipedia.org/w/api.php?${query}`, { headers: { "user-agent": "quiz-fact-check/1.0" } });
      if (response.status === 429 || response.status >= 500) {
        await new Promise((r) => setTimeout(r, 1000 * Math.min(60, Number(response.headers.get("retry-after")) || 10)));
        continue;
      }
      const data = (await response.json()) as any;
      if (data.error) { await new Promise((r) => setTimeout(r, 5000)); continue; }
      const alias = new Map<string, string>([...(data.query.normalized ?? []), ...(data.query.redirects ?? [])].map((r: any) => [r.from, r.to]));
      for (const asked of batch) {
        let title = asked;
        for (let hop = 0; hop < 3 && alias.has(title); hop++) title = alias.get(title)!;
        const content = data.query.pages.find((p: any) => p.title === title)?.revisions?.[0]?.slots?.main?.content;
        if (content) cache[asked] = own[asked] = { title, text: clean(content) };
      }
      more = data.continue ?? {};
      await new Promise((r) => setTimeout(r, 1500));
    } while (Object.keys(more).length || batch.some((t) => !cache[t] && !more.done && Object.keys(more).length));
  }
  if (!missing.length) return cache;
  mkdirSync(".cache", { recursive: true });
  writeFileSync(cacheFile(code), JSON.stringify(own));
  return cache;
}

/** The sentence that best backs up the answer. "strong" means it names the answer too. */
function findEvidence(d: Draft, text: string): { sentence: string; strong: boolean } | null {
  const answers = [d.answer, ...d.accept].map(normalise).filter((a) => a.length > 1);
  const hits = text.split(/(?<=[.!?])\s+|\n/).filter((s) => d.evidence.test(s));
  const strong = hits.find((s) => answers.some((a) => normalise(s).includes(a)));
  const sentence = strong ?? hits[0];
  if (!sentence) return null;
  const at = Math.max(0, sentence.search(d.evidence) - 110);
  return { sentence: sentence.slice(at, at + 230).trim(), strong: !!strong };
}

const [, , command, code] = process.argv;
if (!code || !["check", "build"].includes(command ?? "")) throw new Error("Use: check <code> or build <code>");
const drafts = readDrafts(code);
const pages = await loadPages(code, drafts.map((d) => d.page));

if (command === "check") {
  for (const [i, d] of drafts.entries()) {
    const page = pages[d.page];
    const found = page && findEvidence(d, page.text);
    const mark = !page ? "NO PAGE" : !found ? "NOTHING" : found.strong ? "ok" : "weak";
    console.log(`${i + 1} ${mark} | ${d.text} => ${d.answer}${found ? `\n     ${found.sentence}` : ` [${d.page}]`}`);
  }
} else {
  const file = `public/questions/${code}.json`;
  const questions: Question[] = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
  const known = new Set(questions.map((q) => normalise(q.text)));
  let number = Math.max(0, ...questions.map((q) => Number(q.id.slice(3))));
  let left = 0;
  for (const d of drafts) {
    if (known.has(normalise(d.text))) continue;
    const page = pages[d.page];
    if (!page || !findEvidence(d, page.text)) { left++; console.log(`left out: ${d.text}`); continue; }
    questions.push({
      id: `${code}-${String(++number).padStart(3, "0")}`, text: d.text, answer: d.answer, accept: d.accept, reject: d.reject,
      subject: d.subject, difficulty: d.difficulty, source: `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, "_"))}`, checked: true,
    });
  }
  writeFileSync(file, `${JSON.stringify(questions, null, 2)}\n`);
  console.log(`${code}: ${questions.length} questions, ${left} left out`);
}
