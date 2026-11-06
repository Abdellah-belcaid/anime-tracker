import type { LibraryEntry } from "../db/db";
import type { Anime } from "../types/anime";

/**
 * 好み Taste profile: what you like, learned from your shelf.
 *
 * Every saved show votes for its genres (and theme tags, when known) with a weight based on what you did with it:
 * finishing and rating it high counts a lot, dropping it or saying "not interested" counts against. The profile
 * gets sharper the more you track, and it's recomputed on every change, with no training step.
 */
export interface Taste {
  genres: Map<string, number>;
  tags: Map<string, number>;
  /** How many shows informed the profile (0 = no signal yet). */
  samples: number;
}

export interface Dismissed {
  id: number;
  genres: string[];
}

const STATUS_WEIGHT: Record<LibraryEntry["status"], number> = {
  completed: 1,
  watching: 0.8,
  on_hold: 0.35,
  planned: 0.25,
  dropped: -0.7,
};

function entryWeight(e: LibraryEntry): number {
  let w = STATUS_WEIGHT[e.status];
  if (e.score != null) w += (e.score - 6) / 4; // 10 → +1, 6 → 0, 2 → −1
  if (e.favorite) w += 0.8;
  return w;
}

export function buildTaste(list: LibraryEntry[], dismissed: Dismissed[] = []): Taste {
  const genres = new Map<string, number>();
  const tags = new Map<string, number>();
  const add = (map: Map<string, number>, key: string, w: number) => map.set(key, (map.get(key) ?? 0) + w);

  for (const e of list) {
    const w = entryWeight(e);
    for (const g of e.genres) add(genres, g, w);
    for (const t of e.tags ?? []) add(tags, t, w * 0.7);
  }
  for (const d of dismissed) for (const g of d.genres) add(genres, g, -0.3);
  return { genres, tags, samples: list.length };
}

const top = (map: Map<string, number>, n: number) =>
  [...map.entries()]
    .filter(([, w]) => w > 0.5)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k]) => k);

export const topGenres = (t: Taste, n = 3) => top(t.genres, n);
export const topTags = (t: Taste, n = 3) => top(t.tags, n);

/** 0–1: how well an anime's genres fit your taste (0.5 = neutral / unknown). */
export function tasteMatch(a: Pick<Anime, "genres">, t: Taste): number {
  if (!t.samples || !a.genres.length) return 0.5;
  const max = Math.max(1, ...t.genres.values());
  const sum = a.genres.reduce((n, g) => n + (t.genres.get(g) ?? 0), 0);
  // Average per genre, squashed into 0–1 around the neutral 0.5.
  return Math.max(0, Math.min(1, 0.5 + sum / a.genres.length / max / 2));
}

/** The genres of `a` you like most, for "why this?" labels. */
export function matchingGenres(a: Pick<Anime, "genres">, t: Taste, n = 2): string[] {
  return a.genres
    .filter((g) => (t.genres.get(g) ?? 0) > 0.5)
    .sort((x, y) => (t.genres.get(y) ?? 0) - (t.genres.get(x) ?? 0))
    .slice(0, n);
}

/**
 * Final ranking score: taste fit, community quality, and (for AniList recommendations)
 * how strongly fans link it to something you liked.
 */
export function rankScore(a: Anime, t: Taste, boost = 0): number {
  const quality = a.score != null ? a.score / 10 : 0.6;
  return tasteMatch(a, t) * 0.55 + quality * 0.3 + Math.min(boost, 1) * 0.25;
}
