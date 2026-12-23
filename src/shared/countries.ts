import type { Country } from "./types.ts";

export const COUNTRIES: Country[] = [
  { code: "ar", name: "Argentina", tint: "#cfe6fa", accent: "#a87100", ink: "#1f4468", ready: false },
  { code: "pk", name: "Pakistan", tint: "#bfe8d2", accent: "#1d7a4c", ink: "#17543a", ready: true },
  { code: "tr", name: "Türkiye", aliases: ["Turkey"], tint: "#ffd3d0", accent: "#c8323a", ink: "#6b1a20", ready: false },
];

export function findCountry(code: string): Country | undefined {
  const wanted = code.toLowerCase();
  return COUNTRIES.find((c) => c.code === wanted);
}
