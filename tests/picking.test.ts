import { expect, test } from "vitest";
import { pickGame } from "../src/shared/picking.ts";
import { makeQuestions, seededRandom } from "./fixtures.ts";

const pool = makeQuestions(60);
const LEVELS = ["easy", "easy", "easy", "medium", "medium", "medium", "medium", "hard", "hard", "hard"];

test("every game has the right mix", () => {
  for (let seed = 0; seed < 200; seed++) {
    const game = pickGame(pool, new Set(), seededRandom(seed));
    expect(game.map((q) => q.difficulty)).toEqual(LEVELS);
    expect(new Set(game.map((q) => q.id)).size).toBe(10);
    expect(game.filter((q) => q.subject === "history")).toHaveLength(2);
    for (const s of ["food", "sport", "culture", "places", "people", "everyday"])
      expect(game.filter((q) => q.subject === s).length).toBeLessThanOrEqual(3);
  }
});
test("games differ", () => {
  const ids = (seed: number) => pickGame(pool, new Set(), seededRandom(seed)).map((q) => q.id).join();
  expect(ids(1)).not.toBe(ids(2));
});
test("unseen questions come first", () => {
  for (let seed = 0; seed < 50; seed++) {
    const left = pickGame(pool, new Set(), seededRandom(seed)).map((q) => q.id);
    const seen = new Set(pool.map((q) => q.id).filter((id) => !left.includes(id)));
    expect(pickGame(pool, seen, seededRandom(seed + 99)).map((q) => q.id).sort()).toEqual([...left].sort());
  }
});
test("a full game is still possible once everything is seen", () => {
  const game = pickGame(pool, new Set(pool.map((q) => q.id)), seededRandom(3));
  expect(game.map((q) => q.difficulty)).toEqual(LEVELS);
  expect(game.filter((q) => q.subject === "history")).toHaveLength(2);
});
