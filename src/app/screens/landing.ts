import { COUNTRIES } from "../../shared/countries.ts";
import { normalise } from "../../shared/marking.ts";
import { SITE } from "../../shared/site.ts";
import type { Country } from "../../shared/types.ts";
import { credit, flag, h } from "../dom.ts";

interface LandingProps {
  /** The visitor's country, or null if it isn't known. */
  country: Country | null;
  /** Name of the visitor's country when it isn't in the game yet. */
  missing: string | null;
  onPick(country: Country): void;
  onStart(country: Country): void;
}

export function showLanding(root: HTMLElement, { country, missing, onPick, onStart }: LandingProps): () => void {
  const absent = country?.name ?? missing;
  if (country?.ready) showCover(country);
  else showList(absent ? `The ${absent} officer isn't on duty yet. Pick another passport.` : "Pick your passport");
  return () => root.replaceChildren();

  function showCover(c: Country) {
    root.replaceChildren(
      h("div", { class: "screen landing" },
        h("p", { class: "brand" }, SITE.name),
        h("h1", {}, SITE.tagline),
        h("div", { class: "cover" }, h("span", { class: "emblem" }, flag(c.code)), h("strong", {}, c.name), h("span", {}, "Passport")),
        h("p", {}, "10 questions, 15 seconds each. Spelling can be a bit off."),
        h("button", { class: "main", type: "button", onclick: () => onStart(c) }, "Start"),
        h("button", { class: "quiet", type: "button", onclick: () => showList("Pick your passport", true) }, "Not your country?"),
        credit(),
      ),
    );
  }

  function showList(title: string, focus = false) {
    const list = h("ul", {});
    const search = h("input", { type: "search", placeholder: "Search countries", "aria-label": "Search countries", oninput: fill });
    function fill() {
      const wanted = normalise(search.value);
      const found = COUNTRIES.filter((c) => [c.name, ...(c.aliases ?? [])].some((n) => normalise(n).includes(wanted)));
      list.replaceChildren(
        ...found.map((c) =>
          h("li", {},
            h("button", { type: "button", disabled: !c.ready, onclick: () => onPick(c) }, flag(c.code), h("span", {}, c.name), !c.ready && h("small", {}, "Soon")),
          ),
        ),
      );
      if (found.length === 0) list.append(h("p", {}, `Not open yet. Ready so far: ${COUNTRIES.filter((c) => c.ready).map((c) => c.name).join(", ")}.`));
    }
    fill();
    root.replaceChildren(h("div", { class: "screen picker" }, h("h1", {}, title), search, list));
    if (focus) search.focus();
  }
}
