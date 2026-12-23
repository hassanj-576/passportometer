import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import type { Question } from "../../src/shared/types.ts";

export const questions = JSON.parse(readFileSync("public/questions/pk.json", "utf8")) as Question[];

/** Opens the site as a visitor from the given country. null means detection fails. */
export async function visit(page: Page, code: string | null, path = "/") {
  await page.route("**/api/country", (r) => (code ? r.fulfill({ json: { code } }) : r.fulfill({ status: 429 })));
  await page.goto(path);
}
export async function currentQuestion(page: Page, number: number): Promise<Question> {
  await page.getByText(`${number} of 10`, { exact: true }).waitFor();
  const text = await page.getByRole("heading").innerText();
  return questions.find((q) => q.text === text)!;
}
/** Plays a whole game. The callback gives the answer to type, or null to skip. */
export async function play(page: Page, reply: (q: Question) => string | null) {
  await page.getByRole("button", { name: "Start" }).click();
  for (let n = 1; n <= 10; n++) {
    const answer = reply(await currentQuestion(page, n));
    if (answer === null) await page.getByRole("button", { name: "Skip" }).click();
    else {
      await page.getByRole("textbox").fill(answer);
      await page.getByRole("button", { name: "Stamp it" }).click();
    }
    await page.waitForTimeout(650);
    // A right answer moves on by itself, so on a busy machine "Next" may already be gone.
    const next = page.getByRole("button", { name: "Next" }).click({ timeout: 1500 });
    await (answer === null ? next : next.catch(() => {}));
  }
}
