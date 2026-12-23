import { expect, test } from "vitest";
import { checkQuestions } from "../src/shared/checkQuestions.ts";
import type { Question } from "../src/shared/types.ts";
import { makeQuestions } from "./fixtures.ts";

test("a good file has no problems", () => expect(checkQuestions("pk", makeQuestions(30), 30)).toEqual([]));

const broken: [string, Partial<Question>][] = [
  ["a foreign id", { id: "tr-005" }],
  ["a long question", { text: "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen" }],
  ["a long answer", { answer: "Sixteen letters!" }],
  ["an answer inside the question", { text: "Where is Lahore Fort?", answer: "Lahore" }],
  ["a question that points back to another one", { text: "Which spirit is in that cocktail?" }],
  ["a rejected right answer", { accept: ["Iran"], reject: ["iran"] }],
  ["an insecure source", { source: "http://example.org" }],
  ["an unchecked question", { checked: false }],
];
test.each(broken)("reports %s", (_name, change) => {
  const list = makeQuestions(30);
  list[4] = { ...list[4]!, ...change };
  const problems = checkQuestions("pk", list, 30);
  expect(problems).toHaveLength(1);
  expect(problems[0]).toContain(list[4].id);
});

test("reports a repeated id", () => {
  const list = makeQuestions(30);
  list[4] = { ...list[4]!, id: "pk-001" };
  expect(checkQuestions("pk", list, 30)).toEqual([expect.stringContaining("pk-001")]);
});
test("reports a repeated question", () => {
  const list = makeQuestions(30);
  list[4] = { ...list[4]!, text: list[0]!.text.toUpperCase() };
  expect(checkQuestions("pk", list, 30)).toEqual([expect.stringContaining("pk-005")]);
});
test("reports too few questions", () =>
  expect(checkQuestions("pk", makeQuestions(29), 30)).toEqual([expect.stringContaining("minimum")]));
test("reports too few hard questions", () => {
  const list = makeQuestions(30).map((q) => ({ ...q, difficulty: q.difficulty === "hard" ? ("easy" as const) : q.difficulty }));
  expect(checkQuestions("pk", list, 30)).toEqual([expect.stringContaining("hard")]);
});
test("reports too little history", () => {
  const list = makeQuestions(30).map((q) => ({ ...q, subject: q.subject === "history" ? ("food" as const) : q.subject }));
  expect(checkQuestions("pk", list, 30)).toEqual([expect.stringContaining("history")]);
});
