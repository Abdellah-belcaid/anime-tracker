/** App-level anime shape (adapted from AniList's Media type). */
export interface Anime {
  id: number;
  idMal: number | null;
  title: string;
  title_english: string | null;
  title_japanese: string | null;
  image: string;
  imageMd: string;
  color: string | null;
  banner: string | null;
  type: string | null;
  episodes: number | null;
  /** minutes per episode */
  duration: number | null;
  status: string | null;
  airing: boolean;
  season: string | null;
  year: number | null;
  /** 0–10 */
  score: number | null;
  members: number | null;
  favourites: number | null;
  synopsis: string | null;
  genres: string[];
  studios: string[];
  nextAiring: { episode: number; airingAt: number } | null;
  url: string;
}

export interface AnimeDetail extends Anime {
  source: string | null;
  aired: string | null;
  rank: number | null;
  popularRank: number | null;
  tags: string[];
  trailer: { id: string; site: string } | null;
  streaming: { name: string; url: string }[];
  characters: { id: number; name: string; image: string; role: string; va: string | null }[];
  /** AniList community recommendations; `rating` = how many users agreed. */
  recommendations: (Anime & { rating: number })[];
  relations: { id: number; title: string; relation: string; format: string | null }[];
}

export interface PageInfo {
  total: number;
  currentPage: number;
  lastPage: number;
  hasNextPage: boolean;
}

export interface AiringSlot {
  id: number;
  airingAt: number;
  episode: number;
  anime: Anime;
}

/** Router state passed when opening a detail page, so the poster can show (and morph) before data loads. */
export interface DetailPreviewState {
  preview?: Pick<Anime, "id" | "image" | "color" | "title" | "title_english">;
}
