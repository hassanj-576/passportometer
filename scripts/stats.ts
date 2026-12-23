/** Prints the anonymous totals: npm run stats */
import { execFileSync } from "node:child_process";
import { findCountry } from "../src/shared/countries.ts";

const where = process.argv.includes("--local") ? "--local" : "--remote";
const sum = (event: string, value = "total") => `SUM(CASE WHEN event = '${event}' THEN ${value} ELSE 0 END)`;
const columns = `${sum("visit")} AS visits, ${sum("start")} AS started, ${sum("finish")} AS finished, ${sum("finish", "total * score")} AS points, ${sum("x")} AS x, ${sum("share")} AS shared`;

interface Row { name: string; visits: number; started: number; finished: number; points: number; x: number; shared: number }
function totals(group: "country" | "day", order: string): Row[] {
  const sql = `SELECT ${group} AS name, ${columns} FROM counts GROUP BY ${group} ORDER BY ${order}`;
  const out = execFileSync("npx", ["wrangler", "d1", "execute", "passportometer", where, "--json", "--command", sql], { encoding: "utf8" });
  return JSON.parse(out)[0].results;
}
const show = (rows: Row[], label: string, name = (r: Row) => r.name) =>
  console.table(rows.map((r) => ({
    [label]: name(r), Visits: r.visits, Started: r.started, Finished: r.finished,
    "Average score": r.finished ? (r.points / r.finished).toFixed(1) : "", "Post on X": r.x, "Other shares": r.shared,
  })));

const names = new Intl.DisplayNames(["en"], { type: "region", fallback: "code" });
const nameOf = (r: Row) => (r.name === "xx" ? "Unknown" : names.of(r.name.toUpperCase())!);
const countries = totals("country", "started DESC, visits DESC");
const inGame = (r: Row) => findCountry(r.name)?.ready;
console.log("\nCountries in the game");
show(countries.filter(inGame), "Country", nameOf);
console.log("\nVisitors from countries not in the game yet");
console.table(countries.filter((r) => !inGame(r)).sort((a, b) => b.visits - a.visits).slice(0, 25).map((r) => ({ Country: nameOf(r), Visits: r.visits })));
console.log("\nLast 14 days");
show(totals("day", "day DESC LIMIT 14"), "Day");
