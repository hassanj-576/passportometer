/** Used when the browser blocks localStorage. */
const memory = new Map<string, string>();

function read(key: string): string | null {
  try {
    return localStorage.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    memory.set(key, value);
  }
}

export function loadSeen(code: string): Set<string> {
  try {
    const list: unknown = JSON.parse(read(`seen:${code}`) ?? "[]");
    return new Set(Array.isArray(list) ? list.filter((id) => typeof id === "string") : []);
  } catch {
    return new Set();
  }
}

export function addSeen(code: string, id: string): void {
  write(`seen:${code}`, JSON.stringify([...loadSeen(code).add(id)]));
}

export const loadCountry = (): string | null => read("country");
export const saveCountry = (code: string): void => write("country", code);
