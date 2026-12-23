import { stampSvg } from "../../shared/card.ts";
import { jokeFor } from "../../shared/jokes.ts";
import { RANKS } from "../../shared/ranks.ts";
import type { Country } from "../../shared/types.ts";
import { credit, flag, h } from "../dom.ts";
import { showShare } from "../share.ts";

/** The open passport with its big stamp. */
export function passport(country: Country, score: number): HTMLElement {
  const { rank } = RANKS[score]!;
  const stamp = h("div", { class: "stamp", role: "img", "aria-label": `${rank}, ${score} out of 10` });
  stamp.innerHTML = stampSvg(score, 'aria-hidden="true"');
  return h("div", { class: "passport" },
    h("div", { class: "holder" }, flag(country.code), h("h1", { tabindex: "-1" }, country.name), h("p", {}, jokeFor(country, score))),
    stamp,
  );
}

interface VerdictProps {
  country: Country;
  score: number;
  onAgain(): void;
}

export function showVerdict(root: HTMLElement, { country, score, onAgain }: VerdictProps): () => void {
  const share = h("div", { class: "share" });
  root.replaceChildren(
    h("div", { class: "screen verdict" },
      passport(country, score),
      h("div", { class: "after" }, share, h("button", { class: "quiet", type: "button", onclick: onAgain }, "Go again"), credit()),
    ),
  );
  void showShare(share, country, score);
  root.querySelector("h1")!.focus();
  return () => root.replaceChildren();
}
