import { expect, test } from "vitest";
import { COUNTRIES, findCountry } from "../src/shared/countries.ts";
import { JOKES, jokeFor } from "../src/shared/jokes.ts";
import { RANKS } from "../src/shared/ranks.ts";

test.each(COUNTRIES.filter((c) => c.ready))("$name has its own joke for every score", ({ code }) => {
  const jokes = JOKES[code]!;
  expect(new Set(jokes).size).toBe(11);
  for (const joke of jokes) {
    expect(joke).toMatch(/^Holder\b.*\.$/);
    // Longer jokes run off the wide card, and the font draws "fi" and "fl" badly on it.
    expect(joke.length, joke).toBeLessThanOrEqual(58);
    expect(joke).not.toMatch(/f[il]/);
  }
});
test("the joke matches the country and score", () => expect(jokeFor(findCountry("pk")!, 10)).toBe(JOKES.pk![10]));
test("a country without its own jokes uses the shared ones", () =>
  expect(jokeFor({ ...findCountry("pk")!, code: "zz" }, 4)).toBe(RANKS[4]!.joke));
