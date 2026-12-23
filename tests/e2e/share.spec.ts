import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { play, visit } from "./helpers.ts";

test.describe.configure({ timeout: 30_000 });

/** Replaces the phone's share menu. "cancel" acts like closing it. */
async function fakeShareMenu(page: Page, mode: "accept" | "cancel" | "none") {
  await page.addInitScript((m) => {
    const w = window as unknown as { shared: unknown[] };
    w.shared = [];
    const has = m !== "none";
    Object.defineProperty(navigator, "canShare", { configurable: true, value: has ? () => true : undefined });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: has
        ? async (d: ShareData) => {
            w.shared.push({ text: d.text, files: d.files?.map((f) => [f.name, f.type]) });
            if (m === "cancel") throw new DOMException("closed", "AbortError");
          }
        : undefined,
    });
  }, mode);
}

test("a phone shares the image through its own menu", async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await fakeShareMenu(page, "accept");
  await visit(page, "pk");
  await play(page, () => null);
  await page.getByRole("button", { name: "Share", exact: true }).click();
  expect(await page.evaluate(() => (window as unknown as { shared: unknown[] }).shared)).toEqual([
    { text: expect.stringMatching(/^I got 0\/10 on Pakistan\. Official status: Traitor\..*\/pk\/0$/), files: [["pakistan-0-out-of-10.png", "image/png"]] },
  ]);
  await expect(page.getByRole("button", { name: "Save image" })).toBeVisible();
  const post = page.getByRole("link", { name: "Post on X" });
  await expect(post).toHaveAttribute("href", /^https:\/\/x\.com\/intent\/post\?.*%2Fpk%2F0$/);
  const [shareBox, postBox] = [await page.getByRole("button", { name: "Share", exact: true }).boundingBox(), await post.boundingBox()];
  expect(postBox!.y).toBeGreaterThan(shareBox!.y);
});

test("closing the share menu is not an error", async ({ page, isMobile }) => {
  test.skip(!isMobile);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await fakeShareMenu(page, "cancel");
  await visit(page, "pk");
  await play(page, () => null);
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await expect(page.getByRole("button", { name: "Share", exact: true })).toBeEnabled();
  expect(errors).toEqual([]);
});

test("without a share menu there are four choices, and the saved image is a tall card", async ({ page }) => {
  await fakeShareMenu(page, "none");
  await visit(page, "pk");
  await play(page, () => null);
  await expect(page.getByRole("link", { name: "Post on X" })).toHaveAttribute("href", /^https:\/\/x\.com\/intent\/post\?/);
  await expect(page.getByRole("button", { name: "Copy image" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy link" })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save image" }).click();
  const file = readFileSync(await (await download).path());
  expect(file.subarray(1, 4).toString()).toBe("PNG");
  expect([file.readUInt32BE(16), file.readUInt32BE(20)]).toEqual([1080, 1920]);
});

test("links still work when the image can't be drawn", async ({ page }) => {
  await fakeShareMenu(page, "none");
  await page.route("**/flags/pk.svg", (r) => r.abort());
  await visit(page, "pk");
  await play(page, () => null);
  await expect(page.getByRole("button", { name: "Save image" })).toBeHidden();
  await expect(page.getByRole("link", { name: "Post on X" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy link" })).toBeVisible();
});

test("links appear when the image never finishes loading", async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await fakeShareMenu(page, "accept");
  await visit(page, "pk");
  // Only the card's own request hangs, not the flag shown on the page.
  await page.route("**/flags/pk.svg", (r) => (r.request().resourceType() === "fetch" ? undefined : r.continue()));
  await play(page, () => null);
  await expect(page.getByRole("link", { name: "Post on X" })).toBeVisible({ timeout: 8000 });
});

test("a game counts its start, its finish and the tap on Post on X", async ({ page }) => {
  await page.addInitScript(() => {
    const counted: unknown[] = ((window as unknown as { counted: unknown[] }).counted = []);
    navigator.sendBeacon = (url, body) => counted.push([url, JSON.parse(String(body))]) > 0;
  });
  await visit(page, "pk");
  await play(page, () => null);
  const post = page.getByRole("link", { name: "Post on X" });
  await post.evaluate((a) => a.addEventListener("click", (e) => e.preventDefault()));
  await post.click();
  expect(await page.evaluate(() => (window as unknown as { counted: unknown[] }).counted)).toEqual([
    ["/api/count", { event: "start", country: "pk" }],
    ["/api/count", { event: "finish", country: "pk", score: 0 }],
    ["/api/count", { event: "x", country: "pk", score: 0 }],
  ]);
});
