import { readFileSync } from "node:fs";
import { checkQuestions } from "../src/shared/checkQuestions.ts";
import { COUNTRIES } from "../src/shared/countries.ts";
import type { Question } from "../src/shared/types.ts";

const MINIMUM = 30;
let failed = false;
for (const { code } of COUNTRIES.filter((c) => c.ready)) {
  const questions = JSON.parse(readFileSync(`public/questions/${code}.json`, "utf8")) as Question[];
  const problems = checkQuestions(code, questions, MINIMUM);
  console.log(`${code}: ${questions.length} questions, ${problems.length} problems`);
  for (const p of problems) console.log(`  ${p}`);
  failed ||= problems.length > 0;
}
process.exit(failed ? 1 : 0);
