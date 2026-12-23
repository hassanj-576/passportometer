import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import { cardSvg, homeCardSvg } from "../src/shared/card.ts";
import { COUNTRIES, nameInSentence } from "../src/shared/countries.ts";
import { RANKS } from "../src/shared/ranks.ts";
import { SITE } from "../src/shared/site.ts";
import type { Country } from "../src/shared/types.ts";

// Added when building, so playing locally and running the tests are not counted.
const STATISTICS = `<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "9674da16007244dc9f20cee4e3269352"}'></script>`;

function withPreview(index: string, title: string, image: string, page: string): string {
  const text = title.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  const tags = [
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${page}" />`,
    `<meta property="og:title" content="${text}" />`,
    `<meta property="og:description" content="${SITE.tagline}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${text}" />`,
    `<meta name="twitter:image" content="${image}" />`,
  ];
  return index
    .replace("</head>", () => `${tags.join("\n    ")}\n  </head>`)
    .replace("</body>", () => `  ${STATISTICS}\n  </body>`);
}

export function resultHtml(index: string, country: Country, score: number, siteUrl: string): string {
  const title = `${score}/10 on ${nameInSentence(country)}: ${RANKS[score]!.rank}`;
  return withPreview(index, title, `${siteUrl}/cards/${country.code}-${score}.png`, `${siteUrl}/${country.code}/${score}`);
}

export function homeHtml(index: string, siteUrl: string): string {
  return withPreview(index, SITE.name, `${siteUrl}/cards/home.png`, siteUrl);
}

function png(svg: string): Buffer {
  const fontFiles = ["Medium", "SemiBold"].map((w) => `src/assets/fonts/Fredoka-${w}.ttf`);
  return new Resvg(svg, { font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "Fredoka" } }).render().asPng();
}

function build(): void {
  const siteLabel = new URL(SITE.url).host;
  const index = readFileSync("dist/index.html", "utf8");
  mkdirSync("dist/cards", { recursive: true });
  let count = 0;
  for (const country of COUNTRIES.filter((c) => c.ready)) {
    const flagSvg = readFileSync(`node_modules/flag-icons/flags/1x1/${country.code}.svg`, "utf8");
    mkdirSync(`dist/${country.code}`, { recursive: true });
    for (let score = 0; score <= 10; score++) {
      writeFileSync(`dist/cards/${country.code}-${score}.png`, png(cardSvg({ country, score, shape: "wide", flagSvg, siteLabel })));
      writeFileSync(`dist/${country.code}/${score}.html`, resultHtml(index, country, score, SITE.url));
      count++;
    }
  }
  writeFileSync("dist/cards/home.png", png(homeCardSvg(COUNTRIES, siteLabel)));
  writeFileSync("dist/index.html", homeHtml(index, SITE.url));
  console.log(`${count} result pages and cards for ${SITE.url}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) build();
