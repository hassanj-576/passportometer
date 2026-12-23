import { isCorrect, normalise } from "./marking.ts";
import type { Question } from "./types.ts";

/** Returns a list of problems. An empty list means the file is good. */
export function checkQuestions(code: string, questions: Question[], minimum: number): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  const texts = new Set<string>();
  const idShape = new RegExp(`^${code}-\\d{3}$`);

  for (const q of questions) {
    const report = (what: string) => problems.push(`${q.id}: ${what}`);
    const text = normalise(q.text);
    const answer = normalise(q.answer);
    if (!idShape.test(q.id)) report("id has the wrong shape");
    if (ids.has(q.id)) report("id is used twice");
    if (texts.has(text)) report("question is asked twice");
    if (q.text.trim().split(/\s+/).length > 15) report("question is longer than 15 words");
    if (q.answer.length > 15) report("answer is longer than 15 characters");
    if (answer.length >= 4 && text.includes(answer)) report("question gives away the answer");
    // Questions come up in any order, so "that cocktail" would point at nothing.
    if (/\b(?:is|was|in|on|of|by|with|created|founded|tells) (?:that|those)\b/i.test(q.text)) report("question points back to another one");
    const right = [q.answer, ...q.accept].map(normalise);
    if (q.reject.some((r) => right.includes(normalise(r)))) report("a right answer is also rejected");
    if (!isCorrect(q, q.answer)) report("its own answer is not accepted");
    if (!q.source.startsWith("https://")) report("source is not an https page");
    if (!q.checked) report("not checked against its source");
    ids.add(q.id);
    texts.add(text);
  }

  if (questions.length < minimum) problems.push(`${questions.length} questions, minimum is ${minimum}`);
  const needed = { easy: 3, medium: 4, hard: 3 } as const;
  for (const [level, count] of Object.entries(needed))
    if (questions.filter((q) => q.difficulty === level).length < count) problems.push(`fewer than ${count} ${level} questions`);
  if (questions.filter((q) => q.subject === "history").length < 2) problems.push("fewer than 2 history questions");
  return problems;
}
