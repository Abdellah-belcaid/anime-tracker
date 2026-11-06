import type { Anime } from "../types/anime";

export function displayTitle(a: Pick<Anime, "title" | "title_english">): string {
  return a.title_english || a.title;
}

export const compact = (n: number | null | undefined) =>
  n == null ? "—" : new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);

export const number = (n: number | null | undefined) => (n == null ? "—" : new Intl.NumberFormat("en").format(n));

const SEASONS = [
  { key: "winter", api: "WINTER", label: "Winter", jp: "冬" },
  { key: "spring", api: "SPRING", label: "Spring", jp: "春" },
  { key: "summer", api: "SUMMER", label: "Summer", jp: "夏" },
  { key: "fall", api: "FALL", label: "Autumn", jp: "秋" },
] as const;

export function currentSeason(date = new Date()) {
  const s = SEASONS[Math.floor(date.getMonth() / 3)];
  return { ...s, year: date.getFullYear() };
}

export function seasonLabel(season: string | null, year: number | null): string | null {
  if (!season && !year) return null;
  const s = SEASONS.find((x) => x.key === season);
  return [s?.label, year].filter(Boolean).join(" ");
}

export function timeAgo(ts: number): string {
  const diff = (Date.now() - ts) / 1000;
  if (diff < 60) return "just now";
  const units: [number, string][] = [
    [60, "minute"],
    [3600, "hour"],
    [86400, "day"],
    [604800, "week"],
    [2629800, "month"],
    [31557600, "year"],
  ];
  let unit = units[0];
  for (const u of units) if (diff >= u[0]) unit = u;
  const v = Math.floor(diff / unit[0]);
  return `${v} ${unit[1]}${v > 1 ? "s" : ""} ago`;
}

/** Seconds until a unix timestamp → "2d 4h", "35m" */
export function countdown(unix: number): string {
  let s = Math.max(0, unix - Date.now() / 1000);
  const d = Math.floor(s / 86400);
  s -= d * 86400;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s - h * 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export const clock = (unix: number) =>
  new Date(unix * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

export function metaLine(a: Pick<Anime, "type" | "episodes" | "year">): string {
  return [a.type, a.episodes ? `${a.episodes} ep` : null, a.year].filter(Boolean).join(" · ");
}

const KANJI_DIGITS = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

/** 1–99 as kanji numerals: 7 → 七, 10 → 十, 23 → 二十三. */
export function kanjiNumber(n: number): string {
  if (n < 1 || n > 99) return String(n);
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return (tens > 1 ? KANJI_DIGITS[tens] : "") + (tens ? "十" : "") + KANJI_DIGITS[ones];
}
