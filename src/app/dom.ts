import { SITE } from "../shared/site.ts";

type Child = Node | string | null | false;

/** Makes an element. Keys starting with "on" are event listeners; the rest are attributes. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, string | boolean | ((e: Event) => void)> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (typeof value === "function") el.addEventListener(key.slice(2), value);
    else if (value === true) el.setAttribute(key, "");
    else if (value !== false) el.setAttribute(key, value);
  }
  el.append(...children.filter((c): c is Node | string => c !== null && c !== false));
  return el;
}

export const flag = (code: string) => h("img", { class: "flag", src: `/flags/${code}.svg`, alt: "" });

export function credit(): HTMLElement {
  const link = (href: string, label: string) => h("a", { href, target: "_blank", rel: "noopener" }, label);
  return h("p", { class: "credit" }, "Made by ", link(SITE.maker.x, SITE.maker.handle), " · ", link(SITE.maker.linkedin, "LinkedIn"));
}

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Turns a copy of the page away, showing what's underneath. Returns how long it takes. */
export function turnPage(page: HTMLElement): number {
  if (reducedMotion()) return 0;
  const copy = page.cloneNode(true) as HTMLElement;
  copy.classList.add("turning");
  copy.setAttribute("aria-hidden", "true");
  copy.inert = true;
  page.parentElement!.append(copy);
  copy.addEventListener("animationend", (e) => e.target === copy && copy.remove());
  return TURN_MS;
}
export const TURN_MS = 450;
