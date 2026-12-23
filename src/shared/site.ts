/** The only place the site's name, tagline and address are set. */
const fromBuild = import.meta.env?.VITE_SITE_URL as string | undefined;
const fromNode = typeof process === "undefined" ? undefined : process.env.VITE_SITE_URL;

export const SITE = {
  name: "Passportometer",
  tagline: "Are you passport worthy?",
  url: (fromBuild ?? fromNode ?? "http://localhost:5173").replace(/\/$/, ""),
};
