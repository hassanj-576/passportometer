export type Difficulty = "easy" | "medium" | "hard";

/** "culture" covers music and film. */
export type Subject = "history" | "food" | "sport" | "culture" | "places" | "people" | "everyday";

export interface Question {
  /** Country code and number, such as "pk-001". */
  id: string;
  text: string;
  answer: string;
  /** Other answers that count as right. */
  accept: string[];
  /** Look-alikes that must never pass as a typo. */
  reject: string[];
  subject: Subject;
  difficulty: Difficulty;
  /** Page that states the answer. */
  source: string;
  checked: boolean;
}

export interface Country {
  /** Lowercase ISO code. */
  code: string;
  name: string;
  /** True when sentences need "the", as in "the Philippines". */
  the?: boolean;
  /** Other names people search for. */
  aliases?: string[];
  tint: string;
  accent: string;
  ink: string;
  /** False until the country has enough checked questions. */
  ready: boolean;
}
