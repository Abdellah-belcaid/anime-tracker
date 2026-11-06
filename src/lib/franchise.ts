import { gql } from "../api/anilist";
import { FORMATS, FRANCHISE_QUERY, STATUS, type FranchiseData, type FranchiseNode } from "../api/queries";
import { db, type Franchise, type FranchiseKind, type FranchiseMember, type LibraryEntry } from "../db/db";
import type { Anime } from "../types/anime";

/**
 * 系譜 Franchise grouping.
 *
 * AniList links every anime to its relatives (SEQUEL, PREQUEL, SIDE_STORY, SPIN_OFF…). We walk that graph from
 * any entry, pick a stable root (the first TV season of the main story), classify every member, and store the
 * result in the `franchises` table. User edits (rename, detach, manual add) are kept across rebuilds.
 */

/** Relations we walk through: they stay inside the same story universe. */
const TRAVERSE = new Set([
  "SEQUEL",
  "PREQUEL",
  "PARENT",
  "SIDE_STORY",
  "ALTERNATIVE",
  "SUMMARY",
  "COMPILATION",
  "CONTAINS",
]);
/** Included as members but not expanded further (expanding spin-offs explodes franchises like Gundam). */
const LEAF = new Set(["SPIN_OFF", "OTHER"]);
/** The main timeline. */
const CHAIN = new Set(["SEQUEL", "PREQUEL", "PARENT"]);
const SERIES_FORMATS = new Set(["TV", "TV_SHORT", "ONA"]);

const MAX_MEMBERS = 80;
const MAX_DEPTH = 8;
/** Rebuild franchises older than this (new seasons get announced). */
export const FRANCHISE_TTL_MS = 7 * 86_400_000;

type Edge = { rel: string; to: number };

async function fetchNodes(ids: number[]): Promise<FranchiseNode[]> {
  const out: FranchiseNode[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const data = await gql<FranchiseData>(FRANCHISE_QUERY, { ids: ids.slice(i, i + 50) });
    out.push(...data.Page.media.filter((m) => !m.isAdult));
  }
  return out;
}

const startKey = (d: FranchiseNode["startDate"]) =>
  d.year ? d.year * 10000 + (d.month ?? 12) * 100 + (d.day ?? 28) : 0;

/** Walk the relation graph outward from `startId`. */
async function crawl(startId: number) {
  const nodes = new Map<number, FranchiseNode>();
  const edges = new Map<number, Edge[]>();
  const leaves = new Set<number>();
  let frontier = [startId];

  for (let depth = 0; frontier.length && depth < MAX_DEPTH && nodes.size < MAX_MEMBERS; depth++) {
    const batch = frontier.filter((id) => !nodes.has(id)).slice(0, MAX_MEMBERS - nodes.size);
    const next = new Set<number>();
    for (const m of await fetchNodes(batch)) {
      nodes.set(m.id, m);
      leaves.delete(m.id);
      const list: Edge[] = [];
      for (const e of m.relations.edges) {
        if (e.node.type !== "ANIME" || e.node.isAdult) continue;
        if (!TRAVERSE.has(e.relationType) && !LEAF.has(e.relationType)) continue; // CHARACTER, ADAPTATION…
        list.push({ rel: e.relationType, to: e.node.id });
        if (nodes.has(e.node.id)) continue;
        if (TRAVERSE.has(e.relationType)) next.add(e.node.id);
        else leaves.add(e.node.id);
      }
      edges.set(m.id, list);
    }
    frontier = [...next];
  }

  // Spin-offs and loose relations: fetch their summaries, but don't follow their own links.
  const pending = [...leaves].filter((id) => !nodes.has(id)).slice(0, Math.max(0, MAX_MEMBERS - nodes.size));
  for (const m of await fetchNodes(pending)) {
    nodes.set(m.id, m);
    edges.set(m.id, []);
  }
  return { nodes, edges };
}

/** Root = first TV season of the timeline that contains the franchise's most popular series. */
function pickRoot(nodes: Map<number, FranchiseNode>, edges: Map<number, Edge[]>): number {
  const all = [...nodes.values()];
  const series = all.filter((n) => n.format && SERIES_FORMATS.has(n.format));
  const pool = series.length ? series : all;
  const star = pool.reduce((a, b) => ((b.popularity ?? 0) > (a.popularity ?? 0) ? b : a));

  const chain = new Set([star.id]);
  const queue = [star.id];
  while (queue.length) {
    const id = queue.shift()!;
    for (const e of edges.get(id) ?? []) {
      if (CHAIN.has(e.rel) && nodes.has(e.to) && !chain.has(e.to)) {
        chain.add(e.to);
        queue.push(e.to);
      }
    }
  }
  const candidates = [...chain].map((id) => nodes.get(id)!).filter((n) => n.format && SERIES_FORMATS.has(n.format));
  const sorted = (candidates.length ? candidates : [star]).sort(
    (a, b) => (startKey(a.startDate) || 99999999) - (startKey(b.startDate) || 99999999) || a.id - b.id,
  );
  return sorted[0].id;
}

/** How strongly a relation ties an entry to the story (lower = stronger). */
const STRENGTH: Record<string, number> = {
  SEQUEL: 0,
  PREQUEL: 0,
  PARENT: 0,
  ALTERNATIVE: 1,
  SIDE_STORY: 2,
  SUMMARY: 3,
  COMPILATION: 3,
  CONTAINS: 4,
  SPIN_OFF: 5,
  OTHER: 6,
};

/**
 * Classify members relative to the main story. The main timeline is everything reachable from the root through
 * SEQUEL / PREQUEL / PARENT links only; every other entry keeps its strongest incoming link (so the result doesn't
 * depend on the order the graph was crawled).
 */
function classify(root: number, nodes: Map<number, FranchiseNode>, edges: Map<number, Edge[]>): FranchiseMember[] {
  const inChain = new Set([root]);
  const queue = [root];
  while (queue.length) {
    const id = queue.shift()!;
    for (const e of edges.get(id) ?? []) {
      if (CHAIN.has(e.rel) && nodes.has(e.to) && !inChain.has(e.to)) {
        inChain.add(e.to);
        queue.push(e.to);
      }
    }
  }

  // Movies that retell a main-story season (AniList: ALTERNATIVE of a chain entry) are recap films,
  // even when they're linked to each other as sequels (e.g. AoT "Crimson Bow" → "Wings of Freedom").
  const retellings = new Set<number>();
  for (const id of inChain) {
    for (const e of edges.get(id) ?? [])
      if (e.rel === "ALTERNATIVE" && nodes.get(e.to)?.format === "MOVIE") retellings.add(e.to);
  }

  const best = new Map<number, string>();
  for (const list of edges.values()) {
    for (const e of list) {
      const cur = best.get(e.to);
      if (!cur || (STRENGTH[e.rel] ?? 9) < (STRENGTH[cur] ?? 9)) best.set(e.to, e.rel);
    }
  }

  return [...nodes.values()].map((n) => {
    const rel = n.id === root ? "ROOT" : (best.get(n.id) ?? "OTHER");
    const kind = retellings.has(n.id) ? "recap" : kindOf(n.format, rel, inChain.has(n.id));
    return toMember(n, rel, kind);
  });
}

function kindOf(format: string | null, rel: string, chain: boolean): FranchiseKind {
  if (chain && format && SERIES_FORMATS.has(format)) return "main";
  if (rel === "SUMMARY" || rel === "COMPILATION") return "recap";
  if (rel === "SPIN_OFF" || rel === "OTHER") return "spinoff";
  if (format === "MOVIE") return "movie";
  if (format && SERIES_FORMATS.has(format))
    return chain || rel === "ROOT" || rel === "ALTERNATIVE" ? "main" : "spinoff";
  return "extra"; // OVA, SPECIAL, MUSIC
}

function toMember(n: FranchiseNode, relation: string, kind: FranchiseKind, manual = false): FranchiseMember {
  return {
    id: n.id,
    title: n.title.romaji,
    title_english: n.title.english,
    title_japanese: n.title.native,
    genres: n.genres ?? [],
    season: n.season ? n.season.toLowerCase() : null,
    format: n.format,
    type: n.format ? (FORMATS[n.format] ?? n.format) : null,
    episodes: n.episodes,
    duration: n.duration,
    status: n.status ? (STATUS[n.status] ?? n.status) : null,
    start: startKey(n.startDate),
    year: n.startDate.year ?? n.seasonYear,
    image: n.coverImage.large ?? "",
    color: n.coverImage.color,
    score: n.averageScore != null ? n.averageScore / 10 : null,
    kind,
    relation,
    ...(manual ? { manual } : {}),
  };
}

const mostPopular = (list: FranchiseNode[]) =>
  list.reduce<FranchiseNode | undefined>(
    (a, b) => (!a || (b.popularity ?? 0) > (a.popularity ?? 0) ? b : a),
    undefined,
  );

const effectiveIds = (members: FranchiseMember[], excluded: number[]) =>
  members.filter((m) => !excluded.includes(m.id)).map((m) => m.id);

/** Build (or rebuild) the franchise containing `animeId` and save it, merging with any stored record. */
export async function buildFranchise(animeId: number): Promise<Franchise> {
  const { nodes, edges } = await crawl(animeId);
  if (!nodes.size) throw new Error("Couldn't load this anime's relations.");
  const root = pickRoot(nodes, edges);
  const auto = classify(root, nodes, edges);
  const rootNode = nodes.get(root)!;
  const ids = auto.map((m) => m.id);

  return db.transaction("rw", db.franchises, async () => {
    // Any stored franchise sharing members is the same franchise: keep its id and the user's edits.
    const existing = await db.franchises.where("allIds").anyOf(ids).toArray();
    const keep = existing.find((f) => f.id === root) ?? existing[0];
    const excluded = [...new Set(existing.flatMap((f) => f.excluded))];
    const manual = existing.flatMap((f) => f.members.filter((m) => m.manual && !ids.includes(m.id)));
    const members = [...auto, ...manual];

    const franchise: Franchise = {
      id: keep?.id ?? root,
      name: rootNode.title.english || rootNode.title.romaji,
      customName: keep?.customName ?? null,
      banner:
        rootNode.bannerImage ?? mostPopular([...nodes.values()].filter((n) => n.bannerImage))?.bannerImage ?? null,
      image: rootNode.coverImage.large ?? "",
      color: rootNode.coverImage.color,
      members,
      excluded,
      memberIds: effectiveIds(members, excluded),
      allIds: members.map((m) => m.id),
      builtAt: Date.now(),
    };
    await db.franchises.bulkDelete(existing.filter((f) => f.id !== franchise.id).map((f) => f.id));
    await db.franchises.put(franchise);
    return franchise;
  });
}

/** Stored franchise for an anime (fresh or stale), without touching the network. */
export async function findFranchise(animeId: number): Promise<{ franchise: Franchise; detached: boolean } | null> {
  const f = await db.franchises.where("allIds").equals(animeId).first();
  return f ? { franchise: f, detached: f.excluded.includes(animeId) } : null;
}

/** Returns the stored franchise, building it if missing and refreshing it in the background when stale. */
export async function ensureFranchise(animeId: number) {
  const found = await findFranchise(animeId);
  if (!found) return { franchise: await buildFranchise(animeId), detached: false };
  if (Date.now() - found.franchise.builtAt > FRANCHISE_TTL_MS) void buildFranchise(animeId).catch(() => undefined);
  return found;
}

// ── User edits ──────────────────────────────────────────────────────

export async function renameFranchise(id: number, name: string) {
  await db.franchises.update(id, { customName: name.trim() || null });
}

export async function detachMember(id: number, animeId: number) {
  await db.transaction("rw", db.franchises, async () => {
    const f = await db.franchises.get(id);
    if (!f) return;
    const excluded = [...new Set([...f.excluded, animeId])];
    await db.franchises.update(id, { excluded, memberIds: effectiveIds(f.members, excluded) });
  });
}

export async function reattachMember(id: number, animeId: number) {
  await db.transaction("rw", db.franchises, async () => {
    const f = await db.franchises.get(id);
    if (!f) return;
    const excluded = f.excluded.filter((x) => x !== animeId);
    await db.franchises.update(id, { excluded, memberIds: effectiveIds(f.members, excluded) });
  });
}

/** Manually add any anime to a franchise (for links AniList doesn't have). */
export async function addMember(id: number, animeId: number) {
  const [node] = await fetchNodes([animeId]);
  if (!node) throw new Error("Couldn't find that anime.");
  await db.transaction("rw", db.franchises, async () => {
    const f = await db.franchises.get(id);
    if (!f) return;
    // Take it out of any other franchise first, so an anime belongs to one group.
    const others = await db.franchises.where("memberIds").equals(animeId).toArray();
    for (const o of others.filter((o) => o.id !== id)) {
      const excluded = [...new Set([...o.excluded, animeId])];
      await db.franchises.update(o.id, { excluded, memberIds: effectiveIds(o.members, excluded) });
    }
    const member = toMember(node, "MANUAL", kindOf(node.format, "MANUAL", true), true);
    const members = [...f.members.filter((m) => m.id !== animeId), member];
    const excluded = f.excluded.filter((x) => x !== animeId);
    await db.franchises.update(id, {
      members,
      excluded,
      memberIds: effectiveIds(members, excluded),
      allIds: [...new Set([...f.allIds, animeId])],
    });
  });
}

// ── Reading a franchise ─────────────────────────────────────────────

export const franchiseName = (f: Pick<Franchise, "name" | "customName">) => f.customName || f.name;

export const KIND_META: Record<FranchiseKind, { label: string; jp: string; order: number }> = {
  main: { label: "Main story", jp: "本編", order: 0 },
  movie: { label: "Movies", jp: "劇場版", order: 1 },
  extra: { label: "OVAs and specials", jp: "特別編", order: 2 },
  spinoff: { label: "Spin-offs", jp: "外伝", order: 3 },
  recap: { label: "Recaps (optional)", jp: "総集編", order: 4 },
};

/** Members in release order (the default watch order), without detached ones. */
export function watchOrder(f: Franchise): FranchiseMember[] {
  return f.members
    .filter((m) => !f.excluded.includes(m.id))
    .sort((a, b) => (a.start || 99999999) - (b.start || 99999999) || a.id - b.id);
}

/** Story entries counted for progress: the main series and the movies. */
export const isCore = (m: FranchiseMember) => m.kind === "main" || m.kind === "movie";

export interface FranchiseProgress {
  core: number;
  coreDone: number;
  episodes: number;
  episodesWatched: number;
  /** 0–1 over core episodes (movies count as one). */
  ratio: number;
  /** The entry to continue or start next, if any. */
  next: { member: FranchiseMember; entry?: LibraryEntry; label: string } | null;
  complete: boolean;
  tracked: number;
}

export function franchiseProgress(f: Franchise, library: Map<number, LibraryEntry>): FranchiseProgress {
  const order = watchOrder(f);
  const core = order.filter(isCore);
  let episodes = 0;
  let watched = 0;
  let coreDone = 0;
  for (const m of core) {
    const e = library.get(m.id);
    const total = m.format === "MOVIE" ? 1 : (m.episodes ?? e?.episodes ?? 0);
    episodes += total;
    if (e?.status === "completed") {
      coreDone++;
      watched += total;
    } else if (e && m.format !== "MOVIE") watched += total ? Math.min(total, e.progress) : e.progress;
  }

  // Where to pick up: an entry in progress first, otherwise the first unwatched one after the last finished.
  const started = core.find((m) => {
    const s = library.get(m.id)?.status;
    return s === "watching" || s === "on_hold";
  });
  const lastDone = core.reduce((i, m, idx) => (library.get(m.id)?.status === "completed" ? idx : i), -1);
  // Prefer the next series of the main story; side-story movies come after it.
  const after = core.slice(lastDone + 1).filter((m) => library.get(m.id)?.status !== "dropped");
  const upcoming = after.find((m) => m.kind === "main") ?? after[0];
  let next: FranchiseProgress["next"] = null;
  if (started) {
    const e = library.get(started.id)!;
    next = { member: started, entry: e, label: `Continue · ep ${e.progress}/${e.episodes ?? "?"}` };
  } else if (upcoming) {
    next = {
      member: upcoming,
      entry: library.get(upcoming.id),
      label:
        upcoming.status === "Upcoming" ? `Coming ${upcoming.year ?? "soon"}` : lastDone >= 0 ? "Up next" : "Start here",
    };
  }

  return {
    core: core.length,
    coreDone,
    episodes,
    episodesWatched: watched,
    ratio: episodes ? Math.min(1, watched / episodes) : 0,
    next,
    complete: core.length > 0 && coreDone === core.length,
    tracked: order.filter((m) => library.has(m.id)).length,
  };
}

/** Shape a member like an AniList `Anime`, so it works with QuickAdd / addToLibrary. */
export function memberToAnime(m: FranchiseMember): Anime {
  return {
    id: m.id,
    idMal: null,
    title: m.title,
    title_english: m.title_english,
    title_japanese: m.title_japanese ?? null,
    image: m.image,
    imageMd: m.image,
    color: m.color,
    banner: null,
    type: m.type,
    episodes: m.episodes,
    duration: m.duration,
    status: m.status,
    airing: m.status === "Airing",
    season: m.season ?? null,
    year: m.year,
    score: m.score,
    members: null,
    favourites: null,
    synopsis: null,
    genres: m.genres ?? [],
    studios: [],
    nextAiring: null,
    url: `https://anilist.co/anime/${m.id}`,
  };
}

/** Member title, falling back to the romaji title when two members share an English one. */
export function memberTitle(m: FranchiseMember, all: FranchiseMember[]): string {
  const en = m.title_english;
  if (!en) return m.title;
  return all.some((o) => o.id !== m.id && o.title_english === en) ? m.title : en;
}
