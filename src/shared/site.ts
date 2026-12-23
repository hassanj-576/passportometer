/** The only place the site's name, tagline and address are set. */
const fromBuild = import.meta.env?.VITE_SITE_URL as string | undefined;
const fromNode = typeof process === "undefined" ? undefined : process.env.VITE_SITE_URL;

export const SITE = {
  name: "Passportometer",
  tagline: "Are you passport worthy?",
  maker: { handle: "@hj576", x: "https://x.com/hj576", linkedin: "https://www.linkedin.com/in/shjalil/" },
  url: (fromBuild ?? fromNode ?? "http://localhost:5173").replace(/\/$/, ""),
};
