import { afterEach, expect, test, vi } from "vitest";
import { canShareImage, shareText, xPostUrl } from "../src/app/share.ts";
import { findCountry } from "../src/shared/countries.ts";
import { SITE } from "../src/shared/site.ts";

const pakistan = findCountry("pk")!;
afterEach(() => vi.unstubAllGlobals());

test("share text", () =>
  expect(shareText(pakistan, 3)).toBe("I got 3/10 on Pakistan. Official status: Tourist. Are you passport worthy?"));
test.each([["us", "the United States"], ["gb", "the United Kingdom"], ["ph", "the Philippines"], ["in", "India"]])("%s reads naturally in a sentence", (code, name) =>
  expect(shareText(findCountry(code)!, 3)).toContain(`on ${name}.`));
test("X link carries the text and the result address", () => {
  const url = new URL(xPostUrl(pakistan, 3));
  expect(url.origin + url.pathname).toBe("https://x.com/intent/post");
  expect(url.searchParams.get("text")).toBe(shareText(pakistan, 3));
  expect(url.searchParams.get("url")).toBe(`${SITE.url}/pk/3`);
});
test("the share menu is only for touch devices that accept images", () => {
  const file = new File(["x"], "a.png", { type: "image/png" });
  const device = (touch: boolean, accepts?: boolean) => {
    vi.stubGlobal("matchMedia", () => ({ matches: touch }));
    vi.stubGlobal("navigator", accepts === undefined ? {} : { canShare: () => accepts });
    return canShareImage(file);
  };
  expect(device(true, true)).toBe(true);
  expect(device(false, true)).toBe(false);
  expect(device(true, false)).toBe(false);
  expect(device(true)).toBe(false);
});
