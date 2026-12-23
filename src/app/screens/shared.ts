import { SITE } from "../../shared/site.ts";
import type { Country } from "../../shared/types.ts";
import { credit, h } from "../dom.ts";
import { passport } from "./verdict.ts";

/** What a friend sees when they open someone's result link. */
export function showShared(root: HTMLElement, { country, score }: { country: Country; score: number }): () => void {
  root.replaceChildren(
    h("div", { class: "screen verdict" },
      passport(country, score),
      h("div", { class: "after" }, h("a", { class: "main", href: "/" }, SITE.tagline), credit()),
    ),
  );
  return () => root.replaceChildren();
}
