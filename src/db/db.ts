import Dexie, { type EntityTable } from "dexie";
import type { WatchStatus } from "../lib/status";

/** One anime saved in the user's library. Stored in IndexedDB. */
export interface LibraryEntry {
  id: number;
  title: string;
  title_english: string | null;
  title_japanese: string | null;
  image: string;
  type: string | null;
  episodes: number | null;
  durationMin: number | null;
  genres: string[];
  year: number | null;
  avgScore: number | null;

  status: WatchStatus;
  progress: number;
  score: number | null;
  notes: string;
  favorite: boolean;

  addedAt: number;
  updatedAt: number;
  startedAt: number | null;
  completedAt: number | null;

  /** Cached from AniList so "new episode" badges and alerts work offline. Refreshed by airing.ts. */
  nextAiring?: { episode: number; airingAt: number } | null;
  /** AniList status, e.g. "Airing", "Finished". */
  airingStatus?: string | null;
  season?: string | null;
  /** Placement on the tier list page. */
  tier?: Tier | null;
  /** Theme tags (from the detail page), used by the taste profile. */
  tags?: string[];
}

export const TIERS = ["S", "A", "B", "C", "D"] as const;
export type Tier = (typeof TIERS)[number];

/** One episode the user marked as watched. Written by setProgress, used by the heatmap, streaks and year review. */
export interface Watch {
  id?: number;
  animeId: number;
  episode: number;
  at: number;
  note?: string;
}

/** A goshuin seal (achievement) the user has earned. `id` matches a definition in lib/stamps.ts. */
export interface Stamp {
  id: string;
  at: number;
}

/** How a franchise entry relates to the franchise, decided by lib/franchise.ts (or the user). */
export type FranchiseKind = "main" | "movie" | "extra" | "spinoff" | "recap";

/** Snapshot of one anime inside a franchise, so franchise views work without network. */
export interface FranchiseMember {
  id: number;
  title: string;
  title_english: string | null;
  title_japanese?: string | null;
  genres?: string[];
  season?: string | null;
  format: string | null;
  /** Human label, e.g. "TV", "Movie". */
  type: string | null;
  episodes: number | null;
  duration: number | null;
  status: string | null;
  /** yyyymmdd for sorting (0 when unknown). */
  start: number;
  year: number | null;
  image: string;
  color: string | null;
  score: number | null;
  kind: FranchiseKind;
  /** AniList relation that linked it in ("SEQUEL", "SIDE_STORY"…), or "ROOT" / "MANUAL". */
  relation: string;
  manual?: boolean;
}

/**
 * A group of related anime (seasons, movies, OVAs, spin-offs) built from AniList relations.
 * `id` is the root anime (usually the first TV season). User edits live in customName / added / excluded
 * and survive rebuilds.
 */
export interface Franchise {
  id: number;
  name: string;
  customName?: string | null;
  banner: string | null;
  image: string;
  color: string | null;
  members: FranchiseMember[];
  /** Ids the user removed from this franchise. */
  excluded: number[];
  /** Effective members (members minus excluded) — multi-entry index for "which franchise is X in?". */
  memberIds: number[];
  /** Every id ever discovered, including excluded ones (so a detached show isn't rebuilt into it). */
  allIds: number[];
  builtAt: number;
}

/** A user-made list, e.g. "Comfort shows". */
export interface Collection {
  id?: number;
  name: string;
  kanji: string;
  animeIds: number[];
  createdAt: number;
  updatedAt: number;
}

/** Small key/value store for counters and flags that should travel with backups. */
export interface Meta {
  key: string;
  value: number | string | boolean;
}

export type ActivityKind = "added" | "status" | "progress" | "score" | "favorite" | "removed";

export interface Activity {
  id?: number;
  animeId: number;
  title: string;
  image: string;
  kind: ActivityKind;
  detail: string;
  at: number;
}

class KirokuDB extends Dexie {
  library!: EntityTable<LibraryEntry, "id">;
  activity!: EntityTable<Activity, "id">;
  watches!: EntityTable<Watch, "id">;
  stamps!: EntityTable<Stamp, "id">;
  meta!: EntityTable<Meta, "key">;
  franchises!: EntityTable<Franchise, "id">;
  collections!: EntityTable<Collection, "id">;

  constructor() {
    super("kiroku-library");
    this.version(1).stores({
      library: "id, status, updatedAt, addedAt, title",
      activity: "++id, at, animeId",
    });
    // v2: episode log, achievements and a key/value store. Existing data is kept as is.
    this.version(2).stores({
      watches: "++id, at, animeId, [animeId+episode]",
      stamps: "id, at",
      meta: "key",
    });
    // v3: franchise groups and custom collections. Purely additive.
    this.version(3).stores({
      franchises: "id, *memberIds, *allIds, builtAt",
      collections: "++id, name, updatedAt",
    });
  }
}

export const db = new KirokuDB();
