import { jokeFor } from "./jokes.ts";
import { RANKS } from "./ranks.ts";
import { SITE } from "./site.ts";
import type { Country } from "./types.ts";

export interface CardOptions {
  country: Country;
  score: number;
  shape: "wide" | "tall";
  /** A square flag as a complete <svg> element. */
  flagSvg: string;
  siteLabel: string;
  /** @font-face rules, needed when the browser draws the card. */
  fontCss?: string;
}

export function verdictFor(score: number): { top: string; bottom: string; colour: string } {
  if (score <= 4) return { top: "Entry not advised", bottom: "Try again soon", colour: "#d9483f" };
  if (score <= 7) return { top: "Entry considered", bottom: "Wait over there", colour: "#b46a00" };
  return { top: "Welcome home", bottom: "No further questions", colour: "#1b8053" };
}

const escape = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function wrap(text: string, width: number): string[] {
  const lines = [""];
  for (const word of text.split(" ")) {
    const line = lines.at(-1)!;
    if (line && line.length + 1 + word.length > width) lines.push(word);
    else lines[lines.length - 1] = line ? `${line} ${word}` : word;
  }
  return lines;
}

/** Largest font size, up to max, at which the text fits the width. */
const fit = (text: string, width: number, max: number) => Math.min(max, Math.floor(width / (text.length * 0.56)));

function lines(text: string[], x: number, y: number, size: number, gap: number, attrs = ""): string {
  return text.map((t, i) => `<text x="${x}" y="${y + i * gap}" font-size="${size}" ${attrs}>${escape(t)}</text>`).join("");
}

/** The round stamp, drawn in a 400x400 box. Also used on the verdict screen. */
export function stampSvg(score: number, attrs = ""): string {
  const { rank } = RANKS[score]!;
  const { top, bottom, colour } = verdictFor(score);
  const rankLines = rank.length > 9 ? rank.split(" ") : [rank];
  const longest = rankLines.reduce((a, b) => (a.length > b.length ? a : b));
  const size = fit(longest, 224, 62);
  const first = rankLines.length === 2 ? 176 : 200;
  const scoreY = first + (rankLines.length - 1) * size + 62;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" ${attrs}>
<path id="stamp-top" d="M44 200a156 156 0 0 1 312 0" fill="none"/><path id="stamp-bottom" d="M29 200a171 171 0 0 0 342 0" fill="none"/>
<g fill="none" stroke="${colour}"><circle cx="200" cy="200" r="192" stroke-width="13"/><circle cx="200" cy="200" r="138" stroke-width="5"/></g>
<g fill="${colour}" font-family="Fredoka" font-weight="600" text-anchor="middle">
<text font-size="33"><textPath href="#stamp-top" startOffset="50%">${top}</textPath></text>
<text font-size="33"><textPath href="#stamp-bottom" startOffset="50%">${bottom}</textPath></text>
${lines(rankLines, 200, first, size, size)}<text x="200" y="${scoreY}" font-size="54">${score}/10</text></g></svg>`;
}

function placeFlag(flagSvg: string, cx: number, cy: number, r: number): string {
  const flag = flagSvg.replace(/<svg\b/, `<svg x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}"`);
  return `<clipPath id="flag-round"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><g clip-path="url(#flag-round)">${flag}</g><circle cx="${cx}" cy="${cy}" r="${r + 4}" fill="none" stroke="#0000001f" stroke-width="8"/>`;
}

const placeStamp = (score: number, cx: number, cy: number, size: number) =>
  `<g transform="rotate(-9 ${cx} ${cy})">${stampSvg(score, `x="${cx - size / 2}" y="${cy - size / 2}" width="${size}" height="${size}"`)}</g>`;

export function cardSvg({ country, score, shape, flagSvg, siteLabel, fontCss = "" }: CardOptions): string {
  const joke = jokeFor(country, score);
  const footer = `${SITE.tagline} ${siteLabel}`;
  const [w, h] = shape === "wide" ? [1200, 630] : [1080, 1920];
  const body =
    shape === "wide"
      ? `<defs><linearGradient id="fold"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#000" stop-opacity=".09"/><stop offset=".55" stop-color="#000" stop-opacity="0"/></linearGradient></defs>
<g transform="rotate(-2 600 286)"><rect x="70" y="50" width="1060" height="470" rx="56" fill="#fff"/><rect x="70" y="50" width="1060" height="470" rx="56" fill="url(#fold)"/>
${placeFlag(flagSvg, 180, 156, 62)}
<text x="114" y="306" font-size="${fit(country.name, 440, 72)}" font-weight="600">${escape(country.name)}</text>
${lines(wrap(joke, 23), 114, 366, 37, 45, 'font-weight="500"')}
${placeStamp(score, 866, 285, 416)}</g>
<text x="600" y="588" font-size="${fit(footer, 1100, 35)}" font-weight="600" text-anchor="middle">${escape(footer)}</text>`
      : `<defs><linearGradient id="fold" x2="0" y2="1"><stop offset=".42" stop-color="#000" stop-opacity="0"/><stop offset=".46" stop-color="#000" stop-opacity=".09"/><stop offset=".5" stop-color="#000" stop-opacity="0"/></linearGradient></defs>
<g transform="rotate(-2 540 870)"><rect x="90" y="270" width="900" height="1200" rx="90" fill="#fff"/><rect x="90" y="270" width="900" height="1200" rx="90" fill="url(#fold)"/>
<g text-anchor="middle">${placeFlag(flagSvg, 540, 420, 92)}
<text x="540" y="622" font-size="${fit(country.name, 780, 104)}" font-weight="600">${escape(country.name)}</text>
${lines(wrap(joke, 30), 540, 698, 48, 58, 'font-weight="500"')}</g>
${placeStamp(score, 540, 1138, 570)}</g>
<g text-anchor="middle" font-weight="600"><text x="540" y="1570" font-size="56">${SITE.tagline}</text><text x="540" y="1645" font-size="${fit(siteLabel, 900, 50)}">${escape(siteLabel)}</text></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${fontCss && `<style>${fontCss}</style>`}<rect width="${w}" height="${h}" fill="${country.tint}"/><g fill="${country.ink}" font-family="Fredoka">${body}</g></svg>`;
}

/** Preview image for the site itself: a row of closed passports. */
export function homeCardSvg(countries: Country[], siteLabel: string): string {
  const covers = countries.slice(0, 3).map((c, i) => {
    const x = 690 + i * 85;
    return `<g transform="rotate(${-14 + i * 14} ${x + 120} 520)"><rect x="${x}" y="150" width="240" height="330" rx="38" fill="${c.accent}"/><circle cx="${x + 120}" cy="290" r="56" fill="none" stroke="${c.tint}" stroke-width="10"/><rect x="${x + 65}" y="395" width="110" height="16" rx="8" fill="${c.tint}"/></g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#dfe6fb"/>${covers.join("")}<g fill="#2d3354" font-family="Fredoka" font-weight="600">${lines(["Are you", "passport", "worthy?"], 80, 210, 98, 108)}<text x="80" y="540" font-size="38" font-weight="500">${escape(`10 questions. ${siteLabel}`)}</text></g></svg>`;
}
