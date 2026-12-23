import { readFileSync } from "node:fs";

/** Runs before every deploy. Cards and shared links are useless if they point at localhost. */
const url = process.env.VITE_SITE_URL ?? "";
if (!url.startsWith("https://")) {
  console.error("Set VITE_SITE_URL to the real address first, for example:\n  VITE_SITE_URL=https://your-address npm run deploy");
  process.exit(1);
}
if (readFileSync("wrangler.jsonc", "utf8").includes("00000000-0000-0000-0000-000000000000")) {
  console.error("Put the real database id in wrangler.jsonc first. See the README.");
  process.exit(1);
}
