import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { isCorrect } from "../src/shared/marking.ts";
import type { Question } from "../src/shared/types.ts";

const questions = JSON.parse(readFileSync("public/questions/pk.json", "utf8")) as Question[];
const by = (answer: string) => questions.find((q) => q.answer === answer)!;

test.each([
  ["Allama Iqbal", ["Allama Muhammad Iqbal", "Sir Muhammad Iqbal", "Dr Iqbal", "iqbal"]],
  ["1947", ["14 August 1947", "August 1947", "14th August 1947"]],
  ["Jinnah", ["Muhammad Jinnah", "Ali Jinnah", "Mr. Jinnah"]],
  ["Edhi", ["Abdul Sattar", "Abdul Edhi", "Edhi sahab", "Abdul Sattar Edhi"]],
  ["Shalwar kameez", ["Kameez shalwar", "shalwar kamiz"]],
  ["Abdus Salam", ["Dr Salam", "Professor Abdus Salam", "Abdul Salam", "Salaam"]],
  ["Benazir Bhutto", ["Benazeer", "Benazir"]],
  ["Rahmat Ali", ["Ch Rehmat Ali", "Chaudhry Rehmat Ali"]],
  ["Sharmeen Obaid", ["Chinoy", "Sharmeen Chinoy"]],
  ["Rupee", ["Rs", "Rupay", "Rupaya"]],
  ["Ahmed Chagla", ["A. G. Chagla"]],
  ["Trucks", ["Truck art", "truck", "lorries"]],
  ["Multan", ["Multan", "Multn"]],
  ["Imran Khan", ["Imran", "Imran Kahn"]],
])("%s accepts natural answers", (answer, typed) => {
  for (const t of typed) expect(isCorrect(by(answer), t), t).toBe(true);
});

test.each([
  ["Abdus Salam", ["Abdul Kalam", "Kalam", "APJ Abdul Kalam"]],
  ["Multan", ["Sultan"]],
  ["Imran Khan", ["Irfan Khan", "Irfan", "Younis Khan"]],
])("%s refuses other people and places", (answer, typed) => {
  for (const t of typed) expect(isCorrect(by(answer), t), t).toBe(false);
});
