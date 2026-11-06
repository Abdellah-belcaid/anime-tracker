const KEY = "kiroku:recent";
const MAX = 8;

/** Recent searches (per device), newest first. */
export function recentSearches(): string[] {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]).slice(0, MAX);
  } catch {
    return [];
  }
}

export function rememberSearch(q: string) {
  const term = q.trim();
  if (term.length < 2) return;
  try {
    const next = [term, ...recentSearches().filter((x) => x.toLowerCase() !== term.toLowerCase())].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable */
  }
}

export function clearSearches() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** Opens the command palette / mobile search from anywhere. */
export const openSearch = () => window.dispatchEvent(new CustomEvent("kiroku:search"));
