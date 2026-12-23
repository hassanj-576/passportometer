import { expect, test } from "vitest";
import { isCorrect, normalise } from "../src/shared/marking.ts";

const q = (answer: string, accept: string[] = [], reject: string[] = []) => ({ answer, accept, reject });

test.each([
  [q("Karachi"), "karachi"],
  [q("Karachi"), "Karachj"],
  [q("Karachi"), "Kraachi"],
  [q("Karachi"), " Karachi. "],
  [q("Atatürk"), "ataturk"],
  [q("Minar-e-Pakistan"), "minar e pakistan"],
  [q("Shah Jahan's tomb"), "Shah Jahan’s tomb"],
  [q("The Beatles"), "beatles"],
  [q("Beatles"), "the beatles"],
  [q("John F. Kennedy", ["JFK", "Kennedy"]), "J.F.K."],
  [q("Lahore", ["لاہور"]), "لاہور"],
  [q("1947"), "1947"],
])("accepts %o typed as %s", (question, typed) => expect(isCorrect(question, typed)).toBe(true));

test.each([
  [q("Iraq", [], ["Iran"]), "Iran"],
  [q("Iraq", [], ["Iran"]), "Irn"],
  [q("1947"), "1948"],
  [q("1947"), "19477"],
  [q("Oud"), "Out"],
  [q("Karachi"), "Karac"],
  [q("Karachi"), ""],
  [q("Karachi"), "..."],
])("refuses %o typed as %s", (question, typed) => expect(isCorrect(question, typed)).toBe(false));

test("special letters are simplified", () => expect(normalise("Straße Łódź Æsir")).toBe("strasselodzaesir"));
