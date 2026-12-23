import type { Difficulty, Question } from "./types.ts";

const LEVELS: Difficulty[] = ["easy", "easy", "easy", "medium", "medium", "medium", "medium", "hard", "hard", "hard"];
const HISTORY = 2;

/** Picks 10 questions, easy to hard. Unseen matters most, then the subject mix, then chance. */
export function pickGame(pool: Question[], seen: ReadonlySet<string>, random: () => number = Math.random): Question[] {
  const picked: Question[] = [];
  const slots = shuffle(LEVELS, random);

  const cost = (q: Question): number => {
    const sameSubject = picked.filter((p) => p.subject === q.subject).length;
    const subject = q.subject === "history" ? (sameSubject < HISTORY ? -1 : 100) : sameSubject;
    return (seen.has(q.id) ? 1000 : 0) + subject;
  };

  for (const level of slots) {
    const options = shuffle(pool.filter((q) => q.difficulty === level && !picked.includes(q)), random);
    if (options.length === 0) throw new Error(`Not enough ${level} questions`);
    picked.push(options.reduce((best, q) => (cost(q) < cost(best) ? q : best)));
  }
  return picked.sort((a, b) => LEVELS.indexOf(a.difficulty) - LEVELS.indexOf(b.difficulty));
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}
