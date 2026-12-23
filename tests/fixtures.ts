import type { Difficulty, Question, Subject } from "../src/shared/types.ts";

const SUBJECTS: Subject[] = ["history", "food", "sport", "culture", "places", "people", "everyday"];
const LEVELS: Difficulty[] = ["easy", "medium", "hard"];
const letters = (n: number) => String.fromCharCode(97 + Math.floor(n / 26)) + String.fromCharCode(97 + (n % 26));

/** A valid question file with every subject at every difficulty. */
export function makeQuestions(count: number): Question[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `pk-${String(i + 1).padStart(3, "0")}`,
    text: `What is thing ${letters(i)}?`,
    answer: `Reply ${letters(i)}`,
    accept: [],
    reject: [],
    subject: SUBJECTS[i % SUBJECTS.length]!,
    difficulty: LEVELS[i % LEVELS.length]!,
    source: "https://example.org/page",
    checked: true,
  }));
}

export function seededRandom(seed: number): () => number {
  let s = seed + 1;
  return () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
}
