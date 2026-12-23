import { expect, test } from "vitest";
import { COUNTRIES, findCountry } from "../src/shared/countries.ts";
import { RANKS } from "../src/shared/ranks.ts";

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

test("there is a rank for every score", () => {
  expect(RANKS).toHaveLength(11);
  expect(RANKS[0]?.rank).toBe("Traitor");
  expect(RANKS[10]?.rank).toBe("True patriot");
});
test("lookup ignores case", () => expect(findCountry("PK")?.name).toBe("Pakistan"));
test("unknown country", () => expect(findCountry("zz")).toBeUndefined());
test.each(COUNTRIES)("$name text is readable on its tint", (c) =>
  expect(contrast(c.ink, c.tint)).toBeGreaterThanOrEqual(4.5));
test.each(COUNTRIES)("$name cover lettering is readable", (c) =>
  expect(contrast(c.accent, "#ffffff")).toBeGreaterThanOrEqual(3));
