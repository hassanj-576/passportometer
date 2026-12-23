export const QUESTION_MS = 15_000;

/** Counts down from a fixed end time, so a locked phone or hidden tab can't stretch it. */
export function startCountdown(o: { ms: number; onTick(left: number): void; onExpire(): void }): { stop(): void } {
  const end = Date.now() + o.ms;
  let running = true;

  const stop = () => {
    running = false;
    clearInterval(timer);
    document.removeEventListener("visibilitychange", check);
  };
  const check = () => {
    if (!running) return;
    const left = Math.max(0, end - Date.now());
    o.onTick(left);
    if (left === 0) {
      stop();
      o.onExpire();
    }
  };

  const timer = setInterval(check, 100);
  document.addEventListener("visibilitychange", check);
  check();
  return { stop };
}
