import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { COUNTRIES } from "../../src/shared/countries.ts";
import { JOKES } from "../../src/shared/jokes.ts";
import type { Question } from "../../src/shared/types.ts";
import { currentQuestion, play, visit } from "./helpers.ts";

test("a Pakistani visitor plays ten questions and sees a rank", async ({ page }) => {
  await visit(page, "pk");
  await play(page, (q) => q.answer);
  await expect(page.getByRole("img", { name: "True patriot, 10 out of 10" })).toBeVisible();
  await page.getByRole("button", { name: "Go again" }).click();
  await expect(page.getByText("1 of 10", { exact: true })).toBeVisible();
});

test("skipping everything gives Traitor", async ({ page }) => {
  await visit(page, "pk");
  await play(page, () => null);
  await expect(page.getByRole("img", { name: "Traitor, 0 out of 10" })).toBeVisible();
  await expect(page.getByRole("link", { name: "@hj576" })).toBeVisible();
});

test("running out of time marks what was typed", async ({ page }) => {
  await page.clock.install();
  await visit(page, "pk");
  await page.getByRole("button", { name: "Start" }).click();
  const first = await currentQuestion(page, 1);
  await page.getByRole("textbox").fill(first.answer);
  await page.clock.runFor(16_000);
  await expect(page.getByRole("status")).toHaveText("Correct");
  await page.clock.runFor(2_000);
  const second = await currentQuestion(page, 2);
  await page.clock.runFor(16_000);
  await expect(page.getByRole("status")).toHaveText(`It was ${second.answer}`);
  await page.clock.runFor(6_000);
  await expect(page.getByText("3 of 10", { exact: true })).toBeVisible();
});

test("a double Enter doesn't hide the right answer", async ({ page }) => {
  await visit(page, "pk");
  await page.getByRole("button", { name: "Start" }).click();
  const q = await currentQuestion(page, 1);
  await page.getByRole("textbox").fill("nonsense");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText(`It was ${q.answer}`);
  await expect(page.getByText("1 of 10", { exact: true })).toBeVisible();
});

test("the text box keeps focus from one question to the next", async ({ page }) => {
  await visit(page, "pk");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("textbox")).toBeFocused();
  await page.getByRole("button", { name: "Skip" }).click();
  await page.waitForTimeout(650);
  await page.getByRole("button", { name: "Next" }).click();
  await currentQuestion(page, 2);
  await expect(page.getByRole("textbox")).toBeFocused();
  await expect(page.getByRole("textbox")).toHaveValue("");
});

test("a wrong question can be reported", async ({ page }) => {
  let sent: unknown;
  await page.route("**/api/report", (r) => {
    sent = r.request().postDataJSON();
    return r.fulfill({ status: 204 });
  });
  await visit(page, "pk");
  await page.getByRole("button", { name: "Start" }).click();
  const q = await currentQuestion(page, 1);
  await page.getByRole("textbox").fill("nonsense");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "This is wrong" }).click();
  await expect(page.getByRole("button", { name: "Reported, thanks" })).toBeVisible();
  expect(sent).toEqual({ questionId: q.id, typed: "nonsense" });
});

test("the country list appears when the lookup fails", async ({ page }) => {
  await visit(page, null);
  await page.getByRole("searchbox").fill("paki");
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await page.getByRole("button", { name: "Pakistan" }).click();
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
});

test("a country that isn't ready offers the list", async ({ page }) => {
  await visit(page, "lu");
  await expect(page.getByText("The Luxembourg officer isn't on duty yet. Pick another passport.")).toBeVisible();
  await expect(page.getByRole("searchbox")).toBeVisible();
});

test("questions that fail to load can be retried", async ({ page }) => {
  await page.route("**/questions/pk.json", (r) => r.abort());
  await visit(page, "pk");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByText("Couldn't load the questions.")).toBeVisible();
  await page.unroute("**/questions/pk.json");
  await page.getByRole("button", { name: "Try again" }).click();
  await page.getByRole("button", { name: "I'm ready" }).click();
  await expect(page.getByText("1 of 10", { exact: true })).toBeVisible();
});

test("a shared result leads to the visitor's own game", async ({ page }) => {
  await visit(page, "pk", "/pk/3");
  await expect(page.getByRole("img", { name: "Tourist, 3 out of 10" })).toBeVisible();
  await page.getByRole("link", { name: "Are you passport worthy?" }).click();
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
});

for (const path of ["/pk/99", "/zz/3", "/lu/3", "/pk/3/extra"])
  test(`bad result link ${path} shows the landing page`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await visit(page, "pk", path);
    await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
    expect(errors).toEqual([]);
  });

test("quiz controls fit above a phone keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 400 });
  await visit(page, "pk");
  await page.getByRole("button", { name: "Start" }).click();
  await currentQuestion(page, 1);
  // The longest question we allow.
  await page.getByRole("heading").evaluate((h) => (h.textContent = "Which slow-cooked breakfast stew takes its name from the old Arabic word for the early morning?"));
  for (const part of [page.getByRole("heading"), page.getByRole("timer"), page.getByRole("textbox"), page.getByRole("button", { name: "Stamp it" })])
    await expect(part).toBeInViewport({ ratio: 1 });
});

test("no visible box has square corners", async ({ page }) => {
  const square = () =>
    page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("#app *")]
        .filter((e) => !(e instanceof SVGElement) && e.offsetWidth > 0)
        .filter((e) => {
          const s = getComputedStyle(e);
          const painted = s.backgroundColor !== "rgba(0, 0, 0, 0)" || (s.borderTopStyle !== "none" && parseFloat(s.borderTopWidth) > 0);
          return painted && parseFloat(s.borderTopLeftRadius) < 8;
        })
        .map((e) => e.outerHTML.slice(0, 80)),
    );
  await visit(page, "pk");
  await page.getByRole("button", { name: "Start" }).waitFor();
  expect(await square()).toEqual([]);
  await page.getByRole("button", { name: "Not your country?" }).click();
  expect(await square()).toEqual([]);
  await page.getByRole("button", { name: "Pakistan" }).click();
  await page.getByRole("button", { name: "Start" }).click();
  await currentQuestion(page, 1);
  expect(await square()).toEqual([]);
  await page.goto("/pk/3");
  await page.getByRole("img").first().waitFor();
  expect(await square()).toEqual([]);
});

test("Enter moves on after a wrong answer, and typing is locked until then", async ({ page }) => {
  await visit(page, "pk");
  await page.getByRole("button", { name: "Start" }).click();
  await currentQuestion(page, 1);
  await page.getByRole("textbox").fill("nonsense");
  await page.keyboard.press("Enter");
  await page.keyboard.type("more");
  await expect(page.getByRole("textbox")).toHaveValue("nonsense");
  await page.waitForTimeout(650);
  await page.keyboard.press("Enter");
  await expect(page.getByText("2 of 10", { exact: true })).toBeVisible();
});

test("the progress dot changes as soon as an answer is marked", async ({ page }) => {
  await visit(page, "pk");
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.locator(".dots i").first()).toHaveClass("no");
});

test("on a phone the quiz sits at the top, clear of the keyboard", async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await visit(page, "pk");
  await page.getByRole("button", { name: "Start" }).click();
  const button = await page.getByRole("button", { name: "Stamp it" }).boundingBox();
  expect(button!.y + button!.height).toBeLessThan(400);
});

test("animations never make the page wider than the screen", async ({ page }) => {
  await visit(page, "pk", "/pk/3");
  const widest = await page.evaluate(async () => {
    let most = 0;
    for (const end = performance.now() + 1500; performance.now() < end; ) {
      most = Math.max(most, innerWidth, document.documentElement.scrollWidth);
      await new Promise(requestAnimationFrame);
    }
    return most;
  });
  expect(widest).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test("a double tap on Next doesn't skip the following question", async ({ page }) => {
  await visit(page, "pk");
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  await page.waitForTimeout(650);
  const next = (await page.getByRole("button", { name: "Next" }).boundingBox())!;
  const spot = [next.x + 30, next.y + next.height / 2] as const;
  await page.mouse.click(...spot);
  await page.waitForTimeout(120);
  await page.mouse.click(...spot);
  await page.waitForTimeout(300);
  await expect(page.getByText("2 of 10", { exact: true })).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("");
});

test("a visitor from a country we don't have yet is told so", async ({ page }) => {
  await visit(page, "aq");
  await expect(page.getByText("The Antarctica officer isn't on duty yet. Pick another passport.")).toBeVisible();
  await page.getByRole("searchbox").fill("Narnia");
  await expect(page.getByText("Not open yet. Try another country.")).toBeVisible();
  await page.getByRole("searchbox").fill("america");
  await expect(page.getByRole("listitem")).toHaveText(/United States/);
  await page.getByRole("searchbox").fill("turkey");
  await expect(page.getByRole("listitem")).toHaveText(/Türkiye/);
});

test("slow questions show progress, then wait for a tap before the clock starts", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/questions/pk.json", async (r) => {
    await held;
    await r.continue();
  });
  await visit(page, "pk");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByText("Opening your passport…")).toBeVisible();
  release();
  await page.getByRole("button", { name: "I'm ready" }).click();
  await expect(page.getByRole("textbox")).toBeFocused();
});

test("a wrong answer is shown for 5 seconds, then the game moves on", async ({ page }) => {
  await page.clock.install();
  await visit(page, "pk");
  await page.getByRole("button", { name: "Start" }).click();
  const q = await currentQuestion(page, 1);
  await page.getByRole("textbox").fill("nonsense");
  await page.keyboard.press("Enter");
  await page.clock.runFor(4_500);
  await expect(page.getByRole("status")).toHaveText(`It was ${q.answer}`);
  await expect(page.getByText("1 of 10", { exact: true })).toBeVisible();
  await page.clock.runFor(600);
  await expect(page.getByText("2 of 10", { exact: true })).toBeVisible();
});

test("the timer changes shade as it drains and gets urgent below 7 seconds", async ({ page }) => {
  await page.clock.install();
  await visit(page, "pk");
  await page.getByRole("button", { name: "Start" }).click();
  await currentQuestion(page, 1);
  await page.clock.runFor(500);
  const timer = page.getByRole("timer");
  const shades = new Set<string>();
  for (let second = 0; second < 14; second++) {
    const left = Number(await timer.innerText());
    shades.add(await timer.evaluate((t) => t.style.getPropertyValue("--clock")));
    if (left > 7) await expect(timer).not.toHaveClass(/hurry/);
    if (left < 7) await expect(timer).toHaveClass(/hurry/);
    await page.clock.runFor(1000);
  }
  expect(shades.size).toBeGreaterThanOrEqual(12);
});

test("the landing page shows the game's name", async ({ page }) => {
  await visit(page, "pk");
  await expect(page.getByText("Passportometer", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Are you passport worthy?" })).toBeVisible();
  await expect(page).toHaveTitle("Passportometer");
});

for (const [name, path] of [["landing page", "/"], ["shared result", "/pk/3"]] as const)
  test(`the ${name} links to the maker`, async ({ page }) => {
    await visit(page, "pk", path);
    await expect(page.getByRole("link", { name: "@hj576" })).toHaveAttribute("href", "https://x.com/hj576");
    await expect(page.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("href", "https://www.linkedin.com/in/shjalil/");
  });

for (const { code, name } of COUNTRIES.filter((c) => c.ready && c.code !== "pk"))
  test(`${name} plays from start to stamp with its own questions`, async ({ page }) => {
    const own = JSON.parse(readFileSync(`public/questions/${code}.json`, "utf8")) as Question[];
    // The page's clock is moved on after each answer, so this test covers every country without the real pauses.
    await page.clock.install();
    await visit(page, code);
    await expect(page.getByText(name, { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Start" }).click();
    for (let n = 1; n <= 10; n++) {
      await page.getByText(`${n} of 10`, { exact: true }).waitFor();
      const text = await page.getByRole("heading").innerText();
      const question = own.find((q) => q.text === text)!;
      await page.getByRole("textbox").fill(question.answer);
      await page.getByRole("button", { name: "Stamp it" }).click();
      await expect(page.getByRole("status")).toHaveText("Correct");
      await page.clock.runFor(2_000);
    }
    await expect(page.getByRole("img", { name: "True patriot, 10 out of 10" })).toBeVisible();
    await expect(page.getByText(JOKES[code]![10]!)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
