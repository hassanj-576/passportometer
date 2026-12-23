import mediumFont from "../assets/fonts/Fredoka-Medium.ttf?url";
import semiBoldFont from "../assets/fonts/Fredoka-SemiBold.ttf?url";
import { cardSvg } from "../shared/card.ts";
import { nameInSentence } from "../shared/countries.ts";
import { RANKS } from "../shared/ranks.ts";
import { SITE } from "../shared/site.ts";
import type { Country } from "../shared/types.ts";
import { count } from "./api.ts";
import { h } from "./dom.ts";

const resultUrl = (country: Country, score: number) => `${SITE.url}/${country.code}/${score}`;

export function shareText(country: Country, score: number): string {
  return `I got ${score}/10 on ${nameInSentence(country)}. Official status: ${RANKS[score]!.rank}. ${SITE.tagline}`;
}

export function xPostUrl(country: Country, score: number): string {
  return `https://x.com/intent/post?${new URLSearchParams({ text: shareText(country, score), url: resultUrl(country, score) })}`;
}

export function canShareImage(file: File): boolean {
  return matchMedia("(pointer: coarse)").matches && !!navigator.canShare?.({ files: [file] });
}

async function load(url: string): Promise<Response> {
  const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response;
}

function dataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Draws the 1080x1920 story card as a PNG. */
export async function tallCardBlob(country: Country, score: number): Promise<Blob> {
  const font = async (url: string, weight: number) =>
    `@font-face{font-family:Fredoka;font-weight:${weight};src:url(${await dataUrl(await (await load(url)).blob())})}`;
  const [flagSvg, ...fonts] = await Promise.all([
    load(`/flags/${country.code}.svg`).then((r) => r.text()),
    font(mediumFont, 500),
    font(semiBoldFont, 600),
  ]);
  const svg = cardSvg({ country, score, shape: "tall", flagSvg, siteLabel: new URL(SITE.url).host, fontCss: fonts.join("") });
  const image = new Image();
  image.src = await dataUrl(new Blob([svg], { type: "image/svg+xml" }));
  await image.decode();
  const canvas = h("canvas", { width: "1080", height: "1920" });
  const context = canvas.getContext("2d")!;
  // Safari can miss the embedded font on the first draw, so draw, wait, and draw again.
  context.drawImage(image, 0, 0);
  await new Promise((resolve) => setTimeout(resolve, 150));
  context.drawImage(image, 0, 0);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("No image"))), "image/png"));
}

/** Fills the share area. The image is drawn up front, because phones only allow sharing straight from a tap. */
export async function showShare(area: HTMLElement, country: Country, score: number): Promise<void> {
  const name = `${country.name.toLowerCase().replace(/[^\p{L}]+/gu, "-")}-${score}-out-of-10.png`;
  const shared = () => count("share", country.code, score);
  const post = h("a", { class: "main", onclick: () => count("x", country.code, score), href: xPostUrl(country, score), target: "_blank", rel: "noopener" }, "Post on X");
  const copyLink = action("Copy link", async () => {
    await navigator.clipboard.writeText(resultUrl(country, score));
    shared();
    return "Link copied";
  });

  const usesMenu = canShareImage(new File([""], name, { type: "image/png" }));
  const waiting = h("button", { class: "main", type: "button", disabled: true }, "Getting your card ready…");
  // Next to the phone's own Share button, posting on X comes second.
  post.classList.toggle("second", usesMenu);
  if (usesMenu) area.replaceChildren(waiting, post);
  else area.replaceChildren(post, h("div", { class: "row" }, copyLink));

  let file: File;
  try {
    file = new File([await tallCardBlob(country, score)], name, { type: "image/png" });
  } catch {
    post.classList.remove("second");
    area.replaceChildren(post, h("div", { class: "row" }, copyLink));
    return;
  }

  const save = action("Save image", async () => {
    const url = URL.createObjectURL(file);
    h("a", { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    shared();
    return "Image saved";
  });
  if (usesMenu) {
    const text = `${shareText(country, score)} ${resultUrl(country, score)}`;
    // Closing the menu rejects with an AbortError, which is fine to ignore.
    const share = h("button", { class: "main", type: "button", onclick: () => void navigator.share({ files: [file], text }).then(shared).catch(() => {}) }, "Share");
    area.replaceChildren(share, post, h("div", { class: "row" }, save));
  } else {
    const copyImage = action("Copy image", async () => {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": file })]);
      shared();
      return "Image copied";
    });
    area.replaceChildren(post, h("div", { class: "row" }, save, copyImage, copyLink));
  }
}

/** A button that briefly shows how it went. */
function action(label: string, run: () => Promise<string>): HTMLButtonElement {
  const button = h("button", {
    class: "quiet",
    type: "button",
    onclick: async () => {
      button.textContent = await run().catch(() => "That didn't work");
      setTimeout(() => (button.textContent = label), 2000);
    },
  }, label);
  return button;
}
