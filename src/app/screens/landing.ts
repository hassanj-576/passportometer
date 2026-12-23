import { COUNTRIES } from "../../shared/countries.ts";
import { normalise } from "../../shared/marking.ts";
import type { Country } from "../../shared/types.ts";
import { flag, h } from "../dom.ts";

interface LandingProps {
  /** The visitor's country, or null if it isn't known. */
  country: Country | null;
  onPick(country: Country): void;
  onStart(country: Country): void;
}

export function showLanding(root: HTMLElement, { country, onPick, onStart }: LandingProps): () => void {
  if (country?.ready) showCover(country);
  else showList(country ? `The officer for ${country.name} isn't on duty yet. Pick another passport.` : "Pick your passport");
  return () => root.replaceChildren();

  function showCover(c: Country) {
    root.replaceChildren(
      h("div", { class: "screen landing" },
        h("h1", {}, "Would your country let you in?"),
        h("div", { class: "cover" }, h("span", { class: "emblem" }, flag(c.code)), h("strong", {}, c.name), h("span", {}, "Passport")),
        h("p", {}, "10 questions, 15 seconds each. Spelling can be a bit off."),
        h("button", { class: "main", type: "button", onclick: () => onStart(c) }, "Start"),
        h("button", { class: "quiet", type: "button", onclick: () => showList("Pick your passport", true) }, "Not your country?"),
      ),
    );
  }

  function showList(title: string, focus = false) {
    const list = h("ul", {});
    const search = h("input", { type: "search", placeholder: "Search countries", "aria-label": "Search countries", oninput: fill });
    function fill() {
      const wanted = normalise(search.value);
      const found = COUNTRIES.filter((c) => normalise(c.name).includes(wanted));
      list.replaceChildren(
        ...found.map((c) =>
          h("li", {},
            h("button", { type: "button", disabled: !c.ready, onclick: () => onPick(c) }, flag(c.code), h("span", {}, c.name), !c.ready && h("small", {}, "Soon")),
          ),
        ),
      );
      if (found.length === 0) list.append(h("p", {}, "No country by that name. Check the spelling?"));
    }
    fill();
    root.replaceChildren(h("div", { class: "screen picker" }, h("h1", {}, title), search, list));
    if (focus) search.focus();
  }
}
