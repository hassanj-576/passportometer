import { isCorrect } from "../shared/marking.ts";
import type { Question } from "../shared/types.ts";

export interface Game {
  readonly index: number;
  readonly current: Question;
  readonly score: number;
  /** null means not answered yet. */
  readonly results: (boolean | null)[];
  readonly phase: "asking" | "feedback" | "done";
  /** Marks the current question. Returns null if it has already been marked. */
  answer(typed: string): boolean | null;
  next(): void;
}

export function createGame(questions: Question[]): Game {
  let index = 0;
  let phase: Game["phase"] = "asking";
  const results: (boolean | null)[] = questions.map(() => null);

  return {
    get index() {
      return index;
    },
    get current() {
      return questions[index]!;
    },
    get score() {
      return results.filter(Boolean).length;
    },
    get phase() {
      return phase;
    },
    results,
    answer(typed) {
      if (phase !== "asking") return null;
      phase = "feedback";
      return (results[index] = isCorrect(questions[index]!, typed));
    },
    next() {
      if (phase !== "feedback") return;
      if (index === questions.length - 1) {
        phase = "done";
      } else {
        index++;
        phase = "asking";
      }
    },
  };
}
