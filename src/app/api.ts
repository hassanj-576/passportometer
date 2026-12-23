/** The visitor's country code, or null if it can't be found within 2 seconds. */
export async function detectCountry(): Promise<string | null> {
  const lookup = async (): Promise<string | null> => {
    try {
      const response = await fetch("/api/country");
      if (!response.ok) return null;
      const { code } = (await response.json()) as { code?: unknown };
      return typeof code === "string" ? code : null;
    } catch {
      return null;
    }
  };
  const giveUp = new Promise<null>((resolve) => setTimeout(() => resolve(null), 2000));
  return Promise.race([lookup(), giveUp]);
}

/** Sends a "This is wrong" report. False means it wasn't stored. */
export async function reportQuestion(questionId: string, typed: string): Promise<boolean> {
  try {
    const body = JSON.stringify({ questionId, typed: typed.slice(0, 100) });
    return (await fetch("/api/report", { method: "POST", body })).ok;
  } catch {
    return false;
  }
}

/** Adds one to an anonymous daily total. "x" is a tap on Post on X, "share" is any other way of sharing. */
export function count(event: "start" | "finish" | "x" | "share", country: string, score?: number): void {
  try {
    navigator.sendBeacon("/api/count", JSON.stringify({ event, country, score }));
  } catch {
    // Counting must never get in the way of the game.
  }
}
