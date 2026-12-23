import type { Country } from "./types.ts";

export const COUNTRIES: Country[] = [
  { code: "ar", name: "Argentina", tint: "#cfe6fa", accent: "#a87100", ink: "#1f4468", ready: false },
  { code: "in", name: "India", aliases: ["Bharat"], tint: "#ffe0bf", accent: "#b8570f", ink: "#6a3208", ready: true },
  { code: "ng", name: "Nigeria", aliases: ["Naija"], tint: "#d3efb5", accent: "#4c8020", ink: "#2b4a12", ready: true },
  { code: "pk", name: "Pakistan", tint: "#bfe8d2", accent: "#1d7a4c", ink: "#17543a", ready: true },
  { code: "ph", name: "Philippines", the: true, aliases: ["Pilipinas"], tint: "#ffeaa3", accent: "#9a7200", ink: "#5a4300", ready: true },
  { code: "tr", name: "Türkiye", aliases: ["Turkey"], tint: "#ffd3d0", accent: "#c8323a", ink: "#6b1a20", ready: false },
  { code: "gb", name: "United Kingdom", the: true, aliases: ["UK", "Great Britain", "England", "Scotland", "Wales", "Northern Ireland"], tint: "#e4d6f7", accent: "#6b46a8", ink: "#3d2568", ready: true },
  { code: "us", name: "United States", the: true, aliases: ["USA", "America"], tint: "#d3dcfb", accent: "#3b55b5", ink: "#1f2f6b", ready: true },
];

/** The name as used in the middle of a sentence. */
export function nameInSentence(country: Country): string {
  return country.the ? `the ${country.name}` : country.name;
}

export function findCountry(code: string): Country | undefined {
  const wanted = code.toLowerCase();
  return COUNTRIES.find((c) => c.code === wanted);
}
