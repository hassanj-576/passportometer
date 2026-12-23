import type { Question } from "./types.ts";

const LETTERS: Record<string, string> = { ß: "ss", ø: "o", ł: "l", æ: "ae", œ: "oe", đ: "d", ı: "i" };

/** Reduces an answer to bare letters and digits, so spelling style doesn't matter. */
export function normalise(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u064b-\u065f]/g, "")
    .replace(/[ßøłæœđı]/g, (c) => LETTERS[c] ?? c)
    .trim()
    .replace(/^the\s+/, "")
    .replace(/[^\p{L}\p{M}\p{N}]/gu, "");
}

/** Edit distance where swapping two neighbouring letters costs 1. */
function distance(a: string, b: string): number {
  const rows: number[][] = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const swap = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      row[j] = Math.min(
        rows[i - 1]![j]! + 1,
        row[j - 1]! + 1,
        rows[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
        swap ? rows[i - 2]![j - 2]! + 1 : Infinity,
      );
    }
    rows.push(row);
  }
  return rows[a.length]![b.length]!;
}

function allowance(candidate: string): number {
  if (/\p{N}/u.test(candidate) || candidate.length <= 3) return 0;
  return candidate.length <= 7 ? 1 : 2;
}

const TITLE = /^\s*(dr|sir|mr|mrs|ms|prof|professor)\b\.?\s+/i;

/** Marks an answer. A title in front of a name ("Dr Salam") is ignored. */
export function isCorrect(q: Pick<Question, "answer" | "accept" | "reject">, typed: string): boolean {
  return matches(q, typed) || (TITLE.test(typed) && matches(q, typed.replace(TITLE, "")));
}

function matches(q: Pick<Question, "answer" | "accept" | "reject">, typed: string): boolean {
  const given = normalise(typed);
  if (!given) return false;
  const right = [q.answer, ...q.accept].map(normalise);
  if (right.includes(given)) return true;
  const wrong = q.reject.map(normalise);
  if (wrong.includes(given) || /\p{N}/u.test(given)) return false;

  const best = Math.min(
    ...right.map((r) => {
      const d = distance(given, r);
      return d <= allowance(r) ? d : Infinity;
    }),
  );
  return best < Infinity && wrong.every((w) => distance(given, w) > best);
}
