import { expect, test } from "vitest";
import { createGame } from "../src/app/game.ts";
import { makeQuestions } from "./fixtures.ts";

const questions = makeQuestions(10);

test("submitting as time runs out marks once", () => {
  const game = createGame(questions);
  expect(game.answer(questions[0]!.answer)).toBe(true);
  expect(game.answer("")).toBeNull();
  expect(game.index).toBe(0);
  expect(game.results.filter((r) => r !== null)).toHaveLength(1);
});
test("ten answers finish the game", () => {
  const game = createGame(questions);
  for (const [i, q] of questions.entries()) {
    expect(game.current.id).toBe(q.id);
    game.answer(i % 2 ? "nonsense" : q.answer);
    expect(game.phase).toBe("feedback");
    game.next();
  }
  expect(game.phase).toBe("done");
  expect(game.score).toBe(5);
  expect(game.results).toHaveLength(10);
  game.next();
  expect(game.phase).toBe("done");
});
test("next does nothing while asking", () => {
  const game = createGame(questions);
  game.next();
  expect(game.index).toBe(0);
  expect(game.phase).toBe("asking");
});
