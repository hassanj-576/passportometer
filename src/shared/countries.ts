import type { Country } from "./types.ts";

export const COUNTRIES: Country[] = [
  { code: "ar", name: "Argentina", tint: "#cfe6fa", accent: "#a87100", ink: "#1f4468", ready: true },
  { code: "au", name: "Australia", aliases: ["Aussie", "Oz"], tint: "#e3e9a0", accent: "#6b7312", ink: "#3c410a", ready: true },
  { code: "bd", name: "Bangladesh", tint: "#c2ece6", accent: "#0e7a6e", ink: "#0d4a44", ready: true },
  { code: "be", name: "Belgium", tint: "#f3e6a2", accent: "#8a6100", ink: "#4a3a08", ready: false },
  { code: "br", name: "Brazil", aliases: ["Brasil"], tint: "#dff2a6", accent: "#1f7a3d", ink: "#1d4a1f", ready: true },
  { code: "ca", name: "Canada", tint: "#f8d0dc", accent: "#b3264f", ink: "#66132d", ready: true },
  { code: "co", name: "Colombia", tint: "#fdeaa0", accent: "#1f4fa3", ink: "#4a3608", ready: true },
  { code: "eg", name: "Egypt", aliases: ["Misr", "Masr"], tint: "#f1e2b8", accent: "#9a6a10", ink: "#553a06", ready: true },
  { code: "fr", name: "France", tint: "#c4d8f7", accent: "#1d4fa8", ink: "#14306b", ready: true },
  { code: "de", name: "Germany", aliases: ["Deutschland"], tint: "#f7e3b0", accent: "#b3261e", ink: "#3d3113", ready: true },
  { code: "gh", name: "Ghana", tint: "#fbe08a", accent: "#1f6b3a", ink: "#4a3a05", ready: true },
  { code: "gr", name: "Greece", aliases: ["Hellas"], tint: "#c9ecf7", accent: "#0f6aa8", ink: "#0e3f63", ready: true },
  { code: "in", name: "India", aliases: ["Bharat"], tint: "#ffe0bf", accent: "#b8570f", ink: "#6a3208", ready: true },
  { code: "id", name: "Indonesia", tint: "#f3d3c3", accent: "#b0452a", ink: "#5f2312", ready: true },
  { code: "ie", name: "Ireland", aliases: ["Éire", "Republic of Ireland"], tint: "#c5ecd0", accent: "#1a7a45", ink: "#0f4429", ready: true },
  { code: "it", name: "Italy", aliases: ["Italia"], tint: "#cdebc8", accent: "#1f7a3d", ink: "#1c4a22", ready: true },
  { code: "jp", name: "Japan", aliases: ["Nippon", "Nihon"], tint: "#ffdbe5", accent: "#c2304a", ink: "#5e1a2c", ready: true },
  { code: "ke", name: "Kenya", tint: "#e6d5c3", accent: "#8a5a2b", ink: "#4a2e12", ready: true },
  { code: "my", name: "Malaysia", tint: "#cdeef2", accent: "#1f5fa8", ink: "#123f5a", ready: true },
  { code: "mx", name: "Mexico", aliases: ["México"], tint: "#bfe6cf", accent: "#b5303f", ink: "#0f4a33", ready: true },
  { code: "ma", name: "Morocco", aliases: ["Maroc", "Maghrib"], tint: "#f9cbb8", accent: "#b03a2e", ink: "#5c1f16", ready: true },
  { code: "np", name: "Nepal", tint: "#d9d0f2", accent: "#a52a4a", ink: "#4a1a3a", ready: true },
  { code: "nl", name: "Netherlands", the: true, aliases: ["Holland", "Nederland"], tint: "#ffd2ad", accent: "#b5500f", ink: "#5c2a0a", ready: true },
  { code: "nz", name: "New Zealand", aliases: ["Aotearoa"], tint: "#dcdfe3", accent: "#333b44", ink: "#22282e", ready: true },
  { code: "ng", name: "Nigeria", aliases: ["Naija"], tint: "#d3efb5", accent: "#4c8020", ink: "#2b4a12", ready: true },
  { code: "pk", name: "Pakistan", tint: "#bfe8d2", accent: "#1d7a4c", ink: "#17543a", ready: true },
  { code: "ph", name: "Philippines", the: true, aliases: ["Pilipinas"], tint: "#ffeaa3", accent: "#9a7200", ink: "#5a4300", ready: true },
  { code: "pl", name: "Poland", aliases: ["Polska"], tint: "#fbd3d8", accent: "#c0223b", ink: "#5c1422", ready: true },
  { code: "pt", name: "Portugal", tint: "#f9d0c4", accent: "#1f7a3d", ink: "#5c1a1a", ready: true },
  { code: "sa", name: "Saudi Arabia", aliases: ["KSA"], tint: "#c9efc4", accent: "#1f7a3d", ink: "#14492a", ready: true },
  { code: "za", name: "South Africa", aliases: ["RSA", "Mzansi"], tint: "#f2cfee", accent: "#9a3d92", ink: "#571f52", ready: true },
  { code: "kr", name: "South Korea", aliases: ["Korea", "Republic of Korea", "Hanguk"], tint: "#cfe0ee", accent: "#2a5ca8", ink: "#1d3557", ready: true },
  { code: "es", name: "Spain", aliases: ["España"], tint: "#ffd9a8", accent: "#b8321f", ink: "#5a2a0c", ready: true },
  { code: "lk", name: "Sri Lanka", aliases: ["Ceylon"], tint: "#f0d9a8", accent: "#8f5a10", ink: "#4f3208", ready: true },
  { code: "se", name: "Sweden", aliases: ["Sverige"], tint: "#c3e3fb", accent: "#0b5fa5", ink: "#0d3c66", ready: true },
  { code: "th", name: "Thailand", tint: "#e2d0f5", accent: "#7a3fb0", ink: "#3d1f63", ready: true },
  { code: "tr", name: "Türkiye", aliases: ["Turkey"], tint: "#ffd3d0", accent: "#c8323a", ink: "#6b1a20", ready: true },
  { code: "ae", name: "United Arab Emirates", the: true, aliases: ["UAE", "Emirates", "Dubai", "Abu Dhabi"], tint: "#dcebe0", accent: "#b02a35", ink: "#234a35", ready: true },
  { code: "gb", name: "United Kingdom", the: true, aliases: ["UK", "Great Britain", "England", "Scotland", "Wales", "Northern Ireland"], tint: "#e4d6f7", accent: "#6b46a8", ink: "#3d2568", ready: true },
  { code: "us", name: "United States", the: true, aliases: ["USA", "America"], tint: "#d3dcfb", accent: "#3b55b5", ink: "#1f2f6b", ready: true },
  { code: "vn", name: "Vietnam", aliases: ["Viet Nam"], tint: "#f7d9a0", accent: "#b8322a", ink: "#5a2410", ready: true },
];

/** The name as used in the middle of a sentence. */
export function nameInSentence(country: Country): string {
  return country.the ? `the ${country.name}` : country.name;
}

export function findCountry(code: string): Country | undefined {
  const wanted = code.toLowerCase();
  return COUNTRIES.find((c) => c.code === wanted);
}
