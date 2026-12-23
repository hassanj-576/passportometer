import { copyFileSync, mkdirSync } from "node:fs";
import { COUNTRIES } from "../src/shared/countries.ts";

mkdirSync("public/flags", { recursive: true });
for (const { code } of COUNTRIES) copyFileSync(`node_modules/flag-icons/flags/1x1/${code}.svg`, `public/flags/${code}.svg`);
