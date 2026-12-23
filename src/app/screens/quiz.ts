import type { Country, Question } from "../../shared/types.ts";
import { reportQuestion } from "../api.ts";
import { QUESTION_MS, startCountdown } from "../countdown.ts";
import { flag, h, reducedMotion, turnPage } from "../dom.ts";
import { createGame } from "../game.ts";
import { addSeen } from "../storage.ts";

interface QuizProps {
  country: Country;
  questions: Question[];
  onDone(score: number): void;
}

/** After each change, taps are ignored this long, so a double tap can't hide the answer or skip a question. */
const GUARD_MS = 600;
const RIGHT_PAUSE_MS = 1500;
const WRONG_PAUSE_MS = 5000;
const HURRY_MS = 7000;
const RING = 2 * Math.PI * 42;

/** Green, through yellow and orange, to red. Reaches amber when the hurry starts. */
function clockColour(left: number): string {
  const hue = left > HURRY_MS ? 45 + ((left - HURRY_MS) / (QUESTION_MS - HURRY_MS)) * 107 : 4 + (left / HURRY_MS) * 41;
  return `hsl(${Math.round(hue)} 88% 45%)`;
}

export function showQuiz(root: HTMLElement, { country, questions, onDone }: QuizProps): () => void {
  const game = createGame(questions);
  let clock: { stop(): void } | null = null;
  let timers: number[] = [];
  let markedAt = 0;
  let typed = "";
  let lastBeat = 0;

  const count = h("span", { class: "count" });
  const text = h("h1", {});
  const seconds = h("span", {});
  const spot = h("div", { class: "spot", role: "timer", "aria-label": "Time left" });
  spot.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42"/><circle class="left" cx="50" cy="50" r="42" stroke-dasharray="${RING}"/></svg>`;
  spot.append(seconds);
  const ring = spot.querySelector<SVGCircleElement>(".left")!;
  // One box for the whole game, so a phone keyboard never closes.
  const box = h("input", {
    type: "text", "aria-label": "Your answer", placeholder: "Type your answer", autocomplete: "off", autocorrect: "off",
    autocapitalize: "off", spellcheck: "false", enterkeyhint: "go", maxlength: "60",
    // Lock the text after marking, but let Enter through: it presses "Next".
    onbeforeinput: (e) => game.phase !== "asking" && (e as InputEvent).inputType !== "insertLineBreak" && e.preventDefault(),
  });
  const status = h("p", { role: "status" });
  const report = h("button", { class: "quiet report", type: "button", onclick: sendReport });
  const dots = h("div", { class: "dots", "aria-hidden": "true" }, ...questions.map(() => h("i", {})));
  const skip = h("button", { class: "quiet", type: "button", onclick: () => mark("") }, "Skip");
  const go = h("button", { class: "main", type: "submit" });
  const page = h("div", { class: "page" }, h("div", { class: "ask" }, text, spot), box, h("div", { class: "feedback" }, status, report), dots);
  const form = h("form", { class: "screen quiz", onsubmit: submit },
    h("header", {}, h("span", {}, flag(country.code), country.name), count),
    h("div", { class: "book" }, page),
    h("div", { class: "actions" }, skip, go),
  );
  // Tapping a button must not take focus from the box, or the keyboard closes.
  form.addEventListener("pointerdown", (e) => (e.target as Element).closest("button") && e.preventDefault());

  root.replaceChildren(form);
  ask(0);
  box.focus();
  return () => {
    clock?.stop();
    timers.forEach(clearTimeout);
  };

  function later(run: () => void, ms: number) {
    timers.push(window.setTimeout(run, ms));
  }

  function ask(wait: number) {
    timers.forEach(clearTimeout);
    timers = [];
    count.textContent = `${game.index + 1} of 10`;
    text.textContent = game.current.text;
    box.value = "";
    status.textContent = "";
    report.hidden = true;
    // Skip appears where "Next" just was, so a double tap must not hit it.
    skip.hidden = false;
    skip.disabled = true;
    later(() => (skip.disabled = false), GUARD_MS);
    go.textContent = "Stamp it";
    go.classList.remove("filling");
    lastBeat = 0;
    spot.className = "spot";
    page.classList.remove("right", "wrong");
    showDots();
    addSeen(country.code, game.current.id);
    tick(QUESTION_MS);
    later(() => {
      clock = startCountdown({ ms: QUESTION_MS, onTick: tick, onExpire: () => mark(box.value) });
    }, wait);
  }

  function showDots() {
    [...dots.children].forEach((dot, i) => {
      const result = game.results[i];
      dot.className = result === true ? "yes" : result === false ? "no" : i === game.index ? "now" : "";
    });
  }

  function tick(left: number) {
    ring.style.strokeDashoffset = String(RING * (1 - left / QUESTION_MS));
    const second = Math.ceil(left / 1000);
    seconds.textContent = String(second);
    for (const el of [spot, page]) el.style.setProperty("--clock", clockColour(left));
    const hurry = left < HURRY_MS;
    spot.classList.toggle("hurry", hurry);
    if (hurry && second !== lastBeat) beat(second);
    lastBeat = second;
  }

  /** One jolt per second in the last stretch, stronger as time runs out. */
  function beat(second: number) {
    if (reducedMotion() || second === 0) return;
    const force = 8 - second;
    const tilt = 1.5 * force;
    seconds.animate([{ transform: `scale(${1.25 + force * 0.09})` }, { transform: "scale(1)" }], { duration: 420, easing: "ease-out" });
    spot.animate(
      [0, tilt, -tilt, tilt / 2, 0].map((deg, i) => ({ transform: `rotate(${deg}deg) scale(${i === 1 ? 1 + force * 0.025 : 1})` })),
      { duration: 380, easing: "ease-out" },
    );
    page.animate(
      [{ boxShadow: `0 0 0 ${2 + force}px color-mix(in srgb, ${clockColour(second * 1000)} 55%, transparent)` }, { boxShadow: `0 0 0 ${10 + force * 2}px transparent` }],
      { duration: 700, easing: "ease-out" },
    );
  }

  function submit(e: Event) {
    e.preventDefault();
    if (game.phase === "asking") {
      if (box.value.trim()) mark(box.value);
    } else if (Date.now() - markedAt >= GUARD_MS) next();
  }

  function mark(answer: string) {
    const right = game.answer(answer);
    if (right === null) return;
    clock?.stop();
    timers.forEach(clearTimeout);
    markedAt = Date.now();
    showDots();
    typed = answer;
    seconds.textContent = right ? "✓" : "✕";
    spot.className = `spot stamped ${right ? "yes" : "no"}`;
    page.classList.add(right ? "right" : "wrong");
    status.textContent = right ? "Correct" : `It was ${game.current.answer}`;
    report.textContent = "This is wrong";
    report.disabled = false;
    report.hidden = false;
    skip.hidden = true;
    go.textContent = "Next";
    if (!right) go.classList.add("filling");
    later(next, right ? RIGHT_PAUSE_MS : WRONG_PAUSE_MS);
  }

  function next() {
    if (game.phase !== "feedback") return;
    const wait = turnPage(page);
    const last = game.index === questions.length - 1;
    game.next();
    if (last) {
      box.blur();
      onDone(game.score);
    } else ask(wait);
  }

  async function sendReport() {
    const id = game.current.id;
    report.disabled = true;
    const stored = await reportQuestion(id, typed);
    if (game.current.id !== id) return;
    report.textContent = stored ? "Reported, thanks" : "Couldn't send, try again";
    report.disabled = stored;
  }
}
