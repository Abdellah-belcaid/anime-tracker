import type { AiringSlot, Anime, AnimeDetail, PageInfo } from "../types/anime";

// ── GraphQL documents ────────────────────────────────────────────────

const CARD = `
fragment card on Media {
  id idMal
  title { romaji english native }
  coverImage { extraLarge large color }
  bannerImage
  format episodes duration status season seasonYear
  averageScore popularity favourites
  genres
  description(asHtml: false)
  isAdult
  siteUrl
  nextAiringEpisode { episode airingAt }
  startDate { year }
  studios(isMain: true) { nodes { name } }
}`;

export const HOME_QUERY = `
query ($season: MediaSeason, $year: Int) {
  season: Page(perPage: 18) { media(type: ANIME, isAdult: false, season: $season, seasonYear: $year, sort: POPULARITY_DESC) { ...card } }
  trending: Page(perPage: 10) { media(type: ANIME, isAdult: false, status: RELEASING, sort: TRENDING_DESC) { ...card } }
  upcoming: Page(perPage: 12) { media(type: ANIME, isAdult: false, status: NOT_YET_RELEASED, sort: POPULARITY_DESC) { ...card } }
  classics: Page(perPage: 12) { media(type: ANIME, isAdult: false, sort: SCORE_DESC, popularity_greater: 150000) { ...card } }
}
${CARD}`;

export const SEARCH_QUERY = `
query ($page: Int, $search: String, $format: [MediaFormat], $status: MediaStatus, $genre: String, $sort: [MediaSort], $season: MediaSeason, $year: Int) {
  Page(page: $page, perPage: 24) {
    pageInfo { total currentPage lastPage hasNextPage }
    media(type: ANIME, isAdult: false, search: $search, format_in: $format, status: $status, genre: $genre, sort: $sort, season: $season, seasonYear: $year) { ...card }
  }
}
${CARD}`;

export const GENRES_QUERY = `query { GenreCollection }`;

export const RANDOM_QUERY = `
query ($page: Int) { Page(page: $page, perPage: 1) { media(type: ANIME, isAdult: false, sort: POPULARITY_DESC) { id } } }`;

export const SCHEDULE_QUERY = `
query ($start: Int, $end: Int) {
  p1: Page(page: 1, perPage: 50) { pageInfo { hasNextPage } airingSchedules(airingAt_greater: $start, airingAt_lesser: $end, sort: TIME) { id airingAt episode media { ...card } } }
  p2: Page(page: 2, perPage: 50) { airingSchedules(airingAt_greater: $start, airingAt_lesser: $end, sort: TIME) { id airingAt episode media { ...card } } }
}
${CARD}`;

export const DETAIL_QUERY = `
query ($id: Int) {
  Media(id: $id, type: ANIME) {
    ...card
    source
    startDate { year month day }
    endDate { year month day }
    trailer { id site }
    externalLinks { site url type }
    tags { name rank isMediaSpoiler }
    rankings { rank type allTime }
    characters(sort: [ROLE, RELEVANCE, ID], perPage: 12) {
      edges { role node { id name { full } image { large } } voiceActors(language: JAPANESE) { name { full } } }
    }
    recommendations(sort: RATING_DESC, perPage: 16) {
      nodes { rating mediaRecommendation { ...card } }
    }
    relations { edges { relationType node { id type format title { romaji english } } } }
  }
}
${CARD}`;

/** Fresh airing info for the shows on the shelf (new-episode badges and alerts). */
export const AIRING_QUERY = `
query ($ids: [Int]) {
  Page(perPage: 50) { media(id_in: $ids, type: ANIME) { id episodes status nextAiringEpisode { episode airingAt } } }
}`;

/** Look up AniList entries by MyAnimeList ids (MAL list import). */
export const BY_MAL_QUERY = `
query ($ids: [Int]) { Page(perPage: 50) { media(idMal_in: $ids, type: ANIME) { ...card } } }
${CARD}`;

/** A public AniList user's anime list (AniList import). */
export const USER_LIST_QUERY = `
query ($name: String) {
  MediaListCollection(userName: $name, type: ANIME) {
    lists { entries { status progress score(format: POINT_10) media { ...card } } }
  }
}
${CARD}`;

/** Recommendations for the user's favourite shows ("For you"). */
export const FOR_YOU_QUERY = `
query ($ids: [Int]) {
  Page(perPage: 6) {
    media(id_in: $ids, type: ANIME) {
      id
      recommendations(sort: RATING_DESC, perPage: 10) { nodes { rating mediaRecommendation { ...card } } }
    }
  }
}
${CARD}`;

/** Lightweight media shape plus relations, used to walk a franchise graph. */
export const FRANCHISE_QUERY = `
query ($ids: [Int]) {
  Page(perPage: 50) {
    media(id_in: $ids, type: ANIME) {
      id isAdult format episodes duration status popularity averageScore seasonYear season genres
      title { romaji english native }
      startDate { year month day }
      coverImage { large color }
      bannerImage
      relations { edges { relationType node { id type isAdult } } }
    }
  }
}`;

/** Popular, well-rated anime matching a set of genres / tags (taste-based discovery). */
export const DISCOVER_QUERY = `
query ($genres: [String], $tags: [String], $exclude: [Int], $page: Int) {
  Page(page: $page, perPage: 30) {
    media(type: ANIME, isAdult: false, genre_in: $genres, tag_in: $tags, id_not_in: $exclude,
          averageScore_greater: 68, popularity_greater: 8000, sort: [SCORE_DESC, POPULARITY_DESC]) { ...card }
  }
}
${CARD}`;

/** "Tonight" fallback: well-rated anime of a format and mood (genres), skipping what you already have. */
export const TONIGHT_QUERY = `
query ($genres: [String], $formats: [MediaFormat], $exclude: [Int]) {
  Page(perPage: 20) {
    media(type: ANIME, isAdult: false, genre_in: $genres, format_in: $formats, id_not_in: $exclude,
          status: FINISHED, averageScore_greater: 72, popularity_greater: 15000, sort: [SCORE_DESC]) { ...card }
  }
}
${CARD}`;

// ── Raw shapes ───────────────────────────────────────────────────────

interface RawDate {
  year: number | null;
  month?: number | null;
  day?: number | null;
}

export interface RawMedia {
  id: number;
  idMal: number | null;
  title: { romaji: string; english: string | null; native: string | null };
  coverImage: { extraLarge: string | null; large: string | null; color: string | null };
  bannerImage: string | null;
  format: string | null;
  episodes: number | null;
  duration: number | null;
  status: string | null;
  season: string | null;
  seasonYear: number | null;
  averageScore: number | null;
  popularity: number | null;
  favourites: number | null;
  genres: string[];
  description: string | null;
  isAdult: boolean;
  siteUrl: string;
  nextAiringEpisode: { episode: number; airingAt: number } | null;
  startDate: RawDate;
  studios: { nodes: { name: string }[] };
}

interface RawDetail extends RawMedia {
  source: string | null;
  endDate: RawDate;
  trailer: { id: string; site: string } | null;
  externalLinks: { site: string; url: string; type: string }[];
  tags: { name: string; rank: number; isMediaSpoiler: boolean }[];
  rankings: { rank: number; type: string; allTime: boolean }[];
  characters: {
    edges: {
      role: string;
      node: { id: number; name: { full: string }; image: { large: string } };
      voiceActors: { name: { full: string } }[];
    }[];
  };
  recommendations: {
    nodes: { rating: number; mediaRecommendation: RawMedia | null }[];
  };
  relations: {
    edges: {
      relationType: string;
      node: { id: number; type: string; format: string | null; title: { romaji: string; english: string | null } };
    }[];
  };
}

export interface MediaPage {
  media: RawMedia[];
  pageInfo?: PageInfo;
}
export interface HomeData {
  season: MediaPage;
  trending: MediaPage;
  upcoming: MediaPage;
  classics: MediaPage;
}
export interface SearchData {
  Page: MediaPage;
}
export interface DetailData {
  Media: RawDetail;
}
export interface GenresData {
  GenreCollection: string[];
}
export interface RandomData {
  Page: { media: { id: number }[] };
}
interface RawSlot {
  id: number;
  airingAt: number;
  episode: number;
  media: RawMedia;
}
export interface ScheduleData {
  p1: { pageInfo: { hasNextPage: boolean }; airingSchedules: RawSlot[] };
  p2: { airingSchedules: RawSlot[] };
}

export interface FranchiseNode {
  id: number;
  isAdult: boolean;
  format: string | null;
  episodes: number | null;
  duration: number | null;
  status: string | null;
  popularity: number | null;
  averageScore: number | null;
  seasonYear: number | null;
  season: string | null;
  genres: string[];
  title: { romaji: string; english: string | null; native: string | null };
  startDate: RawDate;
  coverImage: { large: string | null; color: string | null };
  bannerImage: string | null;
  relations: { edges: { relationType: string; node: { id: number; type: string; isAdult: boolean } }[] };
}
export interface FranchiseData {
  Page: { media: FranchiseNode[] };
}

export interface AiringData {
  Page: {
    media: {
      id: number;
      episodes: number | null;
      status: string | null;
      nextAiringEpisode: { episode: number; airingAt: number } | null;
    }[];
  };
}
export interface ByMalData {
  Page: { media: RawMedia[] };
}
export interface UserListData {
  MediaListCollection: {
    lists: { entries: { status: string; progress: number; score: number; media: RawMedia }[] }[];
  } | null;
}
export interface ForYouData {
  Page: {
    media: { id: number; recommendations: { nodes: { rating: number; mediaRecommendation: RawMedia | null }[] } }[];
  };
}

// ── Adapters ─────────────────────────────────────────────────────────

export const FORMATS: Record<string, string> = {
  TV: "TV",
  TV_SHORT: "TV Short",
  MOVIE: "Movie",
  SPECIAL: "Special",
  OVA: "OVA",
  ONA: "ONA",
  MUSIC: "Music",
};
export const STATUS: Record<string, string> = {
  FINISHED: "Finished",
  RELEASING: "Airing",
  NOT_YET_RELEASED: "Upcoming",
  CANCELLED: "Cancelled",
  HIATUS: "On hiatus",
};
/** Only https links from AniList are rendered, so a bad URL scheme can never run script. */
const isHttps = (url: string) => {
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
};

const pretty = (s: string | null) =>
  s
    ? s
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/^\w/, (c) => c.toUpperCase())
    : null;

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  "#039": "'",
  apos: "'",
  mdash: "—",
  ndash: "–",
  hellip: "…",
};

export function cleanText(html: string | null): string | null {
  if (!html) return null;
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&([#\w]+);/g, (m, e: string) => ENTITIES[e] ?? m)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function toAnime(m: RawMedia): Anime {
  return {
    id: m.id,
    idMal: m.idMal,
    title: m.title.romaji,
    title_english: m.title.english,
    title_japanese: m.title.native,
    image: m.coverImage.extraLarge || m.coverImage.large || "",
    imageMd: m.coverImage.large || m.coverImage.extraLarge || "",
    color: m.coverImage.color,
    banner: m.bannerImage,
    type: m.format ? (FORMATS[m.format] ?? m.format) : null,
    episodes: m.episodes,
    duration: m.duration,
    status: m.status ? (STATUS[m.status] ?? m.status) : null,
    airing: m.status === "RELEASING",
    season: m.season ? m.season.toLowerCase() : null,
    year: m.seasonYear ?? m.startDate?.year ?? null,
    score: m.averageScore != null ? m.averageScore / 10 : null,
    members: m.popularity,
    favourites: m.favourites,
    synopsis: cleanText(m.description),
    genres: m.genres ?? [],
    studios: m.studios?.nodes.map((s) => s.name) ?? [],
    nextAiring: m.nextAiringEpisode,
    url: m.siteUrl,
  };
}

export const toAnimeList = (list: RawMedia[] = []) => {
  const seen = new Set<number>();
  return list.filter((m) => !m.isAdult && !seen.has(m.id) && seen.add(m.id)).map(toAnime);
};

function fmtDate(d: RawDate | undefined): string | null {
  if (!d?.year) return null;
  return new Date(d.year, (d.month ?? 1) - 1, d.day ?? 1).toLocaleDateString(undefined, {
    year: "numeric",
    month: d.month ? "short" : undefined,
    day: d.day ? "numeric" : undefined,
  });
}

export function toDetail(m: RawDetail): AnimeDetail {
  const from = fmtDate(m.startDate);
  const to = m.status === "RELEASING" ? "now" : fmtDate(m.endDate);
  return {
    ...toAnime(m),
    source: pretty(m.source),
    aired: from ? (to && to !== from ? `${from} – ${to}` : from) : null,
    rank: m.rankings.find((r) => r.type === "RATED" && r.allTime)?.rank ?? null,
    popularRank: m.rankings.find((r) => r.type === "POPULAR" && r.allTime)?.rank ?? null,
    tags: m.tags
      .filter((t) => !t.isMediaSpoiler && t.rank >= 60)
      .slice(0, 8)
      .map((t) => t.name),
    trailer: m.trailer,
    streaming: m.externalLinks
      .filter((l) => l.type === "STREAMING" && isHttps(l.url))
      .map((l) => ({ name: l.site, url: l.url })),
    characters: m.characters.edges.map((e) => ({
      id: e.node.id,
      name: e.node.name.full,
      image: e.node.image.large,
      role: pretty(e.role) ?? "",
      va: e.voiceActors[0]?.name.full ?? null,
    })),
    recommendations: m.recommendations.nodes
      .filter(
        (n): n is { rating: number; mediaRecommendation: RawMedia } =>
          !!n.mediaRecommendation && !n.mediaRecommendation.isAdult,
      )
      .map((n) => ({ ...toAnime(n.mediaRecommendation), rating: n.rating })),
    relations: m.relations.edges
      .filter((e) => e.node.type === "ANIME")
      .map((e) => ({
        id: e.node.id,
        title: e.node.title.english || e.node.title.romaji,
        relation: pretty(e.relationType) ?? "",
        format: e.node.format ? (FORMATS[e.node.format] ?? e.node.format) : null,
      })),
  };
}

export function toSlots(d: ScheduleData): AiringSlot[] {
  const all = [...d.p1.airingSchedules, ...(d.p1.pageInfo.hasNextPage ? d.p2.airingSchedules : [])];
  const seen = new Set<number>();
  return all
    .filter((s) => s.media && !s.media.isAdult && !seen.has(s.id) && seen.add(s.id))
    .map((s) => ({ id: s.id, airingAt: s.airingAt, episode: s.episode, anime: toAnime(s.media) }));
}
