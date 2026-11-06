import {
  db,
  type Activity,
  type ActivityKind,
  type Collection,
  type Franchise,
  type LibraryEntry,
  type Meta,
  type Stamp,
  type Tier,
  type Watch,
} from "./db";
import { STATUS_META, STATUSES, type WatchStatus } from "../lib/status";
import type { Anime } from "../types/anime";
import type { Dismissed } from "../lib/taste";

const now = () => Date.now();

async function log(e: Pick<LibraryEntry, "id" | "title" | "image">, kind: ActivityKind, detail: string) {
  // Coalesce rapid progress updates for the same title into one entry.
  if (kind === "progress") {
    const last = await db.activity.orderBy("at").last();
    if (last && last.animeId === e.id && last.kind === "progress" && now() - last.at < 10 * 60_000) {
      await db.activity.update(last.id!, { detail, at: now() });
      return;
    }
  }
  await db.activity.add({ animeId: e.id, title: e.title, image: e.image, kind, detail, at: now() });
}

export function entryFromAnime(a: Anime, status: WatchStatus): LibraryEntry {
  const t = now();
  const done = status === "completed";
  return {
    id: a.id,
    title: a.title,
    title_english: a.title_english ?? null,
    title_japanese: a.title_japanese ?? null,
    image: a.image,
    type: a.type ?? null,
    episodes: a.episodes ?? null,
    durationMin: a.duration,
    genres: a.genres ?? [],
    year: a.year,
    avgScore: a.score ?? null,
    status,
    progress: done && a.episodes ? a.episodes : 0,
    score: null,
    notes: "",
    favorite: false,
    addedAt: t,
    updatedAt: t,
    startedAt: status === "watching" || done ? t : null,
    completedAt: done ? t : null,
    nextAiring: a.nextAiring,
    airingStatus: a.status,
    season: a.season,
    tier: null,
    // Only the detail page knows an anime's theme tags.
    ...("tags" in a && Array.isArray(a.tags) ? { tags: a.tags as string[] } : {}),
  };
}

export async function addToLibrary(a: Anime, status: WatchStatus = "planned") {
  const existing = await db.library.get(a.id);
  if (existing) return setStatus(a.id, status);
  const e = entryFromAnime(a, status);
  await db.library.put(e);
  await log(e, "added", STATUS_META[status].label);
}

/** Refresh cached metadata (episodes may become known later for airing shows). */
export async function refreshMeta(a: Anime) {
  const e = await db.library.get(a.id);
  if (!e) return;
  const fresh = entryFromAnime(a, e.status);
  const patch: Partial<LibraryEntry> = {};
  if (fresh.episodes !== e.episodes) patch.episodes = fresh.episodes;
  if (fresh.durationMin !== e.durationMin) patch.durationMin = fresh.durationMin;
  if (fresh.avgScore !== e.avgScore) patch.avgScore = fresh.avgScore;
  if (fresh.image && fresh.image !== e.image) patch.image = fresh.image;
  if (fresh.airingStatus !== e.airingStatus) patch.airingStatus = fresh.airingStatus;
  if (fresh.nextAiring?.episode !== e.nextAiring?.episode) patch.nextAiring = fresh.nextAiring;
  if (fresh.season !== e.season) patch.season = fresh.season;
  if (fresh.tags && fresh.tags.join() !== (e.tags ?? []).join()) patch.tags = fresh.tags;
  if (fresh.genres.length && fresh.genres.join() !== e.genres.join()) patch.genres = fresh.genres;
  if (Object.keys(patch).length) await db.library.update(a.id, patch);
}

export async function setStatus(id: number, status: WatchStatus) {
  const e = await db.library.get(id);
  if (!e || e.status === status) return;
  const t = now();
  const patch: Partial<LibraryEntry> = { status, updatedAt: t };
  if (status === "completed") {
    if (e.episodes) patch.progress = e.episodes;
    patch.completedAt = t;
    if (!e.startedAt) patch.startedAt = t;
  }
  if (status === "watching" && !e.startedAt) patch.startedAt = t;
  await db.library.update(id, patch);
  await log(e, "status", STATUS_META[status].label);
}

/** Move progress by `delta` episodes. Runs in a transaction so rapid clicks never get lost. */
export function stepProgress(id: number, delta: number) {
  return db.transaction("rw", db.library, db.activity, db.watches, async () => {
    const e = await db.library.get(id);
    return e ? setProgress(id, e.progress + delta) : undefined;
  });
}

export async function setProgress(id: number, value: number) {
  const e = await db.library.get(id);
  if (!e) return;
  const max = e.episodes ?? Infinity;
  const progress = Math.max(0, Math.min(max, Math.round(value)));
  if (progress === e.progress) return;
  const t = now();
  const patch: Partial<LibraryEntry> = { progress, updatedAt: t };
  if (progress > 0 && e.status === "planned") {
    patch.status = "watching";
    patch.startedAt = e.startedAt ?? t;
  }
  if (e.episodes && progress === e.episodes && e.status !== "completed") {
    patch.status = "completed";
    patch.completedAt = t;
  }
  await db.library.update(id, patch);
  await logWatches(id, e.progress, progress, t);
  await log(e, "progress", `Episode ${progress}${e.episodes ? ` of ${e.episodes}` : ""}`);
  if (patch.status && patch.status !== e.status) await log(e, "status", STATUS_META[patch.status].label);
  return patch.status;
}

/** Largest jump still treated as "just watched". Bigger jumps (catching up, imports) aren't logged per episode. */
const MAX_LOGGED_STEP = 5;

/** Keep the per-episode log in sync with progress: add rows going up, drop rows going down. */
async function logWatches(animeId: number, from: number, to: number, at: number) {
  if (to < from) {
    await db.watches
      .where("animeId")
      .equals(animeId)
      .and((w) => w.episode > to)
      .delete();
    return;
  }
  if (to - from > MAX_LOGGED_STEP) return;
  const rows: Watch[] = [];
  for (let ep = from + 1; ep <= to; ep++) rows.push({ animeId, episode: ep, at });
  await db.watches.bulkAdd(rows);
}

export async function setEpisodeNote(animeId: number, episode: number, note: string) {
  const row = await db.watches.where("[animeId+episode]").equals([animeId, episode]).first();
  if (row) await db.watches.update(row.id!, { note });
  else await db.watches.add({ animeId, episode, at: Date.now(), note });
}

export async function setTier(id: number, tier: Tier | null) {
  await db.library.update(id, { tier });
}

// ── Meta counters (omikuji draws, flags) ─────────────────────────────

export async function getMeta<T extends Meta["value"]>(key: string, fallback: T): Promise<T> {
  return ((await db.meta.get(key))?.value as T | undefined) ?? fallback;
}

export async function setMeta(key: string, value: Meta["value"]) {
  await db.meta.put({ key, value });
}

export async function bumpMeta(key: string, by = 1) {
  await db.transaction("rw", db.meta, async () => setMeta(key, (await getMeta(key, 0)) + by));
}

// ── Collections (user-made lists) ────────────────────────────────────

export async function createCollection(name: string, kanji = "集"): Promise<number> {
  const t = now();
  return db.collections.add({ name: name.trim(), kanji, animeIds: [], createdAt: t, updatedAt: t }) as Promise<number>;
}

export async function updateCollection(id: number, patch: Partial<Pick<Collection, "name" | "kanji">>) {
  await db.collections.update(id, { ...patch, updatedAt: now() });
}

export async function deleteCollection(id: number) {
  const c = await db.collections.get(id);
  await db.collections.delete(id);
  return c;
}

export async function restoreCollection(c: Collection) {
  await db.collections.put(c);
}

/** Adds or removes an anime from a collection. Adding a show that isn't on the shelf plans it first. */
export async function toggleInCollection(id: number, anime: Anime) {
  await db.transaction("rw", db.collections, db.library, db.activity, async () => {
    const c = await db.collections.get(id);
    if (!c) return;
    const has = c.animeIds.includes(anime.id);
    if (!has && !(await db.library.get(anime.id))) await addToLibrary(anime, "planned");
    await db.collections.update(id, {
      animeIds: has ? c.animeIds.filter((x) => x !== anime.id) : [...c.animeIds, anime.id],
      updatedAt: now(),
    });
  });
}

// ── "Not interested" (feeds the taste profile) ───────────────────────

const DISMISSED_KEY = "dismissed";

export async function getDismissed(): Promise<Dismissed[]> {
  try {
    return JSON.parse(await getMeta(DISMISSED_KEY, "[]")) as Dismissed[];
  } catch {
    return [];
  }
}

export async function dismissRecommendation(a: Pick<Anime, "id" | "genres">) {
  await db.transaction("rw", db.meta, async () => {
    const list = (await getDismissed()).filter((d) => d.id !== a.id);
    // Keep the most recent 300 so the profile follows your current taste.
    await setMeta(DISMISSED_KEY, JSON.stringify([...list, { id: a.id, genres: a.genres }].slice(-300)));
  });
}

export async function undismissRecommendation(id: number) {
  await db.transaction("rw", db.meta, async () => {
    await setMeta(DISMISSED_KEY, JSON.stringify((await getDismissed()).filter((d) => d.id !== id)));
  });
}

/** Adds entries that aren't in the library yet (used by imports). Returns how many were added. */
export async function addEntries(entries: LibraryEntry[]): Promise<number> {
  return db.transaction("rw", db.library, db.activity, async () => {
    const existing = new Set(await db.library.toCollection().primaryKeys());
    const fresh = entries.filter((e) => !existing.has(e.id));
    await db.library.bulkAdd(fresh);
    if (fresh.length) {
      await db.activity.add({
        animeId: fresh[0].id,
        title: fresh.length === 1 ? fresh[0].title : `${fresh.length} titles`,
        image: fresh[0].image,
        kind: "added",
        detail: "Imported",
        at: now(),
      });
    }
    return fresh.length;
  });
}

export async function setScore(id: number, score: number | null) {
  const e = await db.library.get(id);
  if (!e) return;
  await db.library.update(id, { score, updatedAt: now() });
  await log(e, "score", score ? `Rated ${score}/10` : "Removed rating");
}

export async function setNotes(id: number, notes: string) {
  await db.library.update(id, { notes, updatedAt: now() });
}

export async function toggleFavorite(id: number) {
  const e = await db.library.get(id);
  if (!e) return;
  await db.library.update(id, { favorite: !e.favorite, updatedAt: now() });
  if (!e.favorite) await log(e, "favorite", "Added to favourites");
  return !e.favorite;
}

export async function removeFromLibrary(id: number) {
  const e = await db.library.get(id);
  if (!e) return;
  await db.library.delete(id);
  await log(e, "removed", "Removed from library");
  return e;
}

export async function restoreEntry(e: LibraryEntry) {
  await db.library.put(e);
}

// ── Backup ────────────────────────────────────────────────────────────

interface Backup {
  app: "kiroku";
  /** 1 = library + activity; 2 adds watches, stamps and meta; 3 adds franchises and collections. */
  version: 1 | 2 | 3;
  exportedAt: string;
  library: LibraryEntry[];
  activity: Activity[];
  watches?: Watch[];
  stamps?: Stamp[];
  meta?: Meta[];
  franchises?: Franchise[];
  collections?: Collection[];
}

const ALL_TABLES = [db.library, db.activity, db.watches, db.stamps, db.meta, db.franchises, db.collections];

export async function exportBackup(): Promise<string> {
  const backup: Backup = {
    app: "kiroku",
    version: 3,
    exportedAt: new Date().toISOString(),
    library: await db.library.toArray(),
    activity: await db.activity.toArray(),
    watches: await db.watches.toArray(),
    stamps: await db.stamps.toArray(),
    meta: await db.meta.toArray(),
    franchises: await db.franchises.toArray(),
    collections: await db.collections.toArray(),
  };
  return JSON.stringify(backup, null, 2);
}

/** What's inside a backup file, shown before restoring it. Throws if it isn't a Kiroku backup. */
export interface BackupSummary {
  exportedAt: string | null;
  version: number;
  shows: number;
  episodes: number;
  seals: number;
  franchises: number;
  collections: number;
  /** Shows in the file that aren't on this device yet. */
  newShows: number;
}

export async function inspectBackup(json: string): Promise<BackupSummary> {
  let parsed: Partial<Backup>;
  try {
    parsed = JSON.parse(json) as Partial<Backup>;
  } catch {
    throw new Error("That file isn't valid JSON.");
  }
  if (parsed.app !== "kiroku" || !Array.isArray(parsed.library)) throw new Error("That file isn't a Kiroku backup.");
  const have = new Set(await db.library.toCollection().primaryKeys());
  return {
    exportedAt: parsed.exportedAt ?? null,
    version: parsed.version ?? 1,
    shows: parsed.library.length,
    episodes: parsed.watches?.length ?? 0,
    seals: parsed.stamps?.length ?? 0,
    franchises: parsed.franchises?.length ?? 0,
    collections: parsed.collections?.length ?? 0,
    newShows: parsed.library.filter((e) => !have.has(e.id)).length,
  };
}

/** Remember when the last backup was saved (drives the reminder). Stored outside `meta` so a restore can't rewind it. */
export function markBackedUp() {
  try {
    localStorage.setItem(LAST_BACKUP_KEY, String(Date.now()));
  } catch {
    /* storage unavailable */
  }
}

export function lastBackupAt(): number | null {
  try {
    return Number(localStorage.getItem(LAST_BACKUP_KEY)) || null;
  } catch {
    return null;
  }
}

const LAST_BACKUP_KEY = "kiroku:lastBackupAt";

/** Days without a backup before the app starts nudging. */
export const BACKUP_REMINDER_DAYS = 14;

export const backupFileName = () => `kiroku-backup-${new Date().toISOString().slice(0, 10)}.json`;

export async function importBackup(json: string): Promise<number> {
  const parsed = JSON.parse(json) as Partial<Backup>;
  if (parsed.app !== "kiroku" || !Array.isArray(parsed.library)) {
    throw new Error("That file isn't a Kiroku backup.");
  }
  const valid = parsed.library.filter(
    (e) => typeof e?.id === "number" && typeof e.title === "string" && STATUSES.includes(e.status),
  );
  await db.transaction("rw", ALL_TABLES, async () => {
    await db.library.bulkPut(valid);
    if (Array.isArray(parsed.activity)) {
      await db.activity.bulkAdd(parsed.activity.map((a) => ({ ...a, id: undefined })));
    }
    if (Array.isArray(parsed.watches)) {
      // Replace the episode log of imported titles so re-importing doesn't double it.
      const ids = new Set(valid.map((e) => e.id));
      await db.watches
        .where("animeId")
        .anyOf([...ids])
        .delete();
      await db.watches.bulkAdd(parsed.watches.filter((w) => ids.has(w.animeId)).map((w) => ({ ...w, id: undefined })));
    }
    if (Array.isArray(parsed.stamps)) await db.stamps.bulkPut(parsed.stamps);
    if (Array.isArray(parsed.meta)) await db.meta.bulkPut(parsed.meta);
    // Franchises carry your renames / detached entries; same id = same franchise.
    if (Array.isArray(parsed.franchises)) await db.franchises.bulkPut(parsed.franchises);
    if (Array.isArray(parsed.collections)) {
      // Merge by name so importing twice doesn't duplicate lists.
      for (const c of parsed.collections) {
        const same = await db.collections.where("name").equals(c.name).first();
        if (same) await db.collections.update(same.id!, { animeIds: [...new Set([...same.animeIds, ...c.animeIds])] });
        else await db.collections.add({ ...c, id: undefined });
      }
    }
  });
  return valid.length;
}

export async function clearAll() {
  await db.transaction("rw", ALL_TABLES, async () => {
    await Promise.all(ALL_TABLES.map((t) => t.clear()));
  });
}
