import { expect, test } from "vitest";
import { homeHtml, resultHtml } from "../scripts/build-results.ts";
import { cardSvg } from "../src/shared/card.ts";
import { findCountry } from "../src/shared/countries.ts";
import { jokeFor } from "../src/shared/jokes.ts";

const pakistan = findCountry("pk")!;
const flagSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path d="M0 0h512v512H0z"/></svg>';
const card = (o: Partial<Parameters<typeof cardSvg>[0]> = {}) =>
  cardSvg({ country: pakistan, score: 3, shape: "wide", flagSvg, siteLabel: "example.org", ...o });
/** All text in the drawing, with line breaks turned into spaces. */
const words = (svg: string) => [...svg.matchAll(/>([^<>]+)</g)].map((m) => m[1]!.trim()).filter(Boolean).join(" ");

test.each(["wide", "tall"] as const)("%s card shows country, rank, score, joke and address", (shape) => {
  const text = words(card({ shape }));
  for (const part of ["Pakistan", "Tourist", "3/10", jokeFor(findCountry("pk")!, 3), "example.org", "Entry not advised"]) expect(text).toContain(part);
});
test("sizes are 1200x630 and 1080x1920", () => {
  expect(card()).toMatch(/^<svg[^>]*width="1200" height="630"/);
  expect(card({ shape: "tall" })).toMatch(/^<svg[^>]*width="1080" height="1920"/);
});
test("the stamp message follows the score", () => {
  expect(words(card({ score: 4 }))).toContain("Entry not advised");
  expect(words(card({ score: 5 }))).toContain("Entry considered");
  expect(words(card({ score: 7 }))).toContain("Entry considered");
  expect(words(card({ score: 8 }))).toContain("Welcome home");
});
test("names with & are escaped", () => {
  const svg = card({ country: { ...pakistan, name: "Trinidad & Tobago" } });
  expect(svg).toContain("&amp;");
  expect(svg).not.toMatch(/&(?!amp;|lt;|gt;|quot;|#)/);
});

const index = "<!doctype html><html><head><title>Passportometer</title></head><body></body></html>";
test("result page has an absolute image address and the large card type", () => {
  const html = resultHtml(index, pakistan, 3, "https://example.org");
  expect(html).toContain('<meta property="og:image" content="https://example.org/cards/pk-3.png"');
  expect(html).toContain('<meta name="twitter:card" content="summary_large_image"');
  expect(html).toContain('<meta property="og:title" content="3/10 on Pakistan: Tourist"');
  expect(html.match(/og:image"/g)).toHaveLength(1);
});
test("the home page has its own preview", () =>
  expect(homeHtml(index, "https://example.org")).toContain('content="https://example.org/cards/home.png"'));
test("a long site address still fits the wide card", () => {
  const svg = card({ siteLabel: "passportometer.some-longer-name.workers.dev" });
  const [, size, text] = /font-size="(\d+)"[^>]*>(Are you passport[^<]*)</.exec(svg)!;
  expect(Number(size) * text!.length * 0.56).toBeLessThanOrEqual(1100);
});

test("every published page carries the visitor statistics once", () => {
  const index = "<html><head></head><body></body></html>";
  for (const html of [homeHtml(index, "https://x.dev"), resultHtml(index, findCountry("pk")!, 3, "https://x.dev")]) {
    expect(html.split("static.cloudflareinsights.com/beacon.min.js")).toHaveLength(2);
    expect(html).toContain(`data-cf-beacon='{"token": "9674da16007244dc9f20cee4e3269352"}'`);
  }
});
