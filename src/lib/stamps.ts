import type { LibraryStats } from "./stats";

/**
 * 御朱印 Goshuin seals — achievements collected like temple stamps.
 * Each seal is earned once, the first time `earned(stats)` is true (see hooks/useStampWatcher.ts).
 * To add one: append here with a unique `id`; existing users earn it on their next visit.
 */
export interface StampDef {
  id: string;
  kanji: string;
  reading: string;
  title: string;
  hint: string;
  /** Ink colour token for the seal. */
  color: "shu" | "ai" | "matcha" | "kincha" | "sumi";
  earned: (s: LibraryStats) => boolean;
}

export const STAMPS: StampDef[] = [
  {
    id: "first-step",
    kanji: "初",
    reading: "hatsu",
    title: "First step",
    hint: "Add your first anime.",
    color: "shu",
    earned: (s) => s.total >= 1,
  },
  {
    id: "first-complete",
    kanji: "完",
    reading: "kan",
    title: "The end",
    hint: "Finish your first show.",
    color: "shu",
    earned: (s) => s.completed >= 1,
  },
  {
    id: "ten-complete",
    kanji: "十",
    reading: "jū",
    title: "Ten tales told",
    hint: "Finish 10 shows.",
    color: "ai",
    earned: (s) => s.completed >= 10,
  },
  {
    id: "fifty-complete",
    kanji: "達",
    reading: "tatsu",
    title: "Master of tales",
    hint: "Finish 50 shows.",
    color: "kincha",
    earned: (s) => s.completed >= 50,
  },
  {
    id: "hundred-ep",
    kanji: "百",
    reading: "hyaku",
    title: "Hundred episodes",
    hint: "Watch 100 episodes.",
    color: "ai",
    earned: (s) => s.episodes >= 100,
  },
  {
    id: "thousand-ep",
    kanji: "千",
    reading: "sen",
    title: "Thousand episodes",
    hint: "Watch 1,000 episodes.",
    color: "kincha",
    earned: (s) => s.episodes >= 1000,
  },
  {
    id: "day-of-anime",
    kanji: "日",
    reading: "nichi",
    title: "A full day",
    hint: "Spend 24 hours watching.",
    color: "matcha",
    earned: (s) => s.minutes >= 1440,
  },
  {
    id: "streak-7",
    kanji: "連",
    reading: "ren",
    title: "Seven-day path",
    hint: "Watch something 7 days in a row.",
    color: "shu",
    earned: (s) => s.streak.best >= 7,
  },
  {
    id: "streak-30",
    kanji: "道",
    reading: "michi",
    title: "The way",
    hint: "Keep a 30-day streak.",
    color: "kincha",
    earned: (s) => s.streak.best >= 30,
  },
  {
    id: "night-owl",
    kanji: "夜",
    reading: "yoru",
    title: "Night owl",
    hint: "Log an episode between midnight and 4am.",
    color: "ai",
    earned: (s) => s.nightWatches >= 1,
  },
  {
    id: "critic",
    kanji: "評",
    reading: "hyō",
    title: "Critic",
    hint: "Rate 25 shows.",
    color: "sumi",
    earned: (s) => s.rated >= 25,
  },
  {
    id: "masterpiece",
    kanji: "極",
    reading: "kiwami",
    title: "Masterpiece",
    hint: "Give something a perfect 10.",
    color: "kincha",
    earned: (s) => s.perfectScores >= 1,
  },
  {
    id: "devoted",
    kanji: "愛",
    reading: "ai",
    title: "Devoted",
    hint: "Mark 10 favourites.",
    color: "shu",
    earned: (s) => s.favourites >= 10,
  },
  {
    id: "writer",
    kanji: "筆",
    reading: "fude",
    title: "Brush in hand",
    hint: "Write notes on 5 shows.",
    color: "sumi",
    earned: (s) => s.withNotes >= 5,
  },
  {
    id: "explorer",
    kanji: "旅",
    reading: "tabi",
    title: "Wanderer",
    hint: "Collect 12 different genres.",
    color: "matcha",
    earned: (s) => s.genres >= 12,
  },
  {
    id: "seasonal",
    kanji: "季",
    reading: "ki",
    title: "In season",
    hint: "Watch 5 shows from the current season.",
    color: "matcha",
    earned: (s) => s.currentSeasonWatching >= 5,
  },
  {
    id: "classicist",
    kanji: "古",
    reading: "ko",
    title: "Old soul",
    hint: "Finish a show from before 2000.",
    color: "sumi",
    earned: (s) => s.oldestCompletedYear != null && s.oldestCompletedYear < 2000,
  },
  {
    id: "marathon",
    kanji: "長",
    reading: "chō",
    title: "Long road",
    hint: "Finish a show with 100+ episodes.",
    color: "ai",
    earned: (s) => s.longestCompleted >= 100,
  },
  {
    id: "fortune",
    kanji: "運",
    reading: "un",
    title: "Fortune seeker",
    hint: "Draw an omikuji.",
    color: "shu",
    earned: (s) => s.omikujiDraws >= 1,
  },
  {
    id: "judge",
    kanji: "裁",
    reading: "sai",
    title: "The judge",
    hint: "Place 10 shows on your tier list.",
    color: "sumi",
    earned: (s) => s.tiered >= 10,
  },
  {
    id: "migrant",
    kanji: "移",
    reading: "i",
    title: "New home",
    hint: "Import a list from MyAnimeList or AniList.",
    color: "matcha",
    earned: (s) => s.imported,
  },
];

export const STAMP_INK: Record<StampDef["color"], string> = {
  shu: "text-shu border-shu",
  ai: "text-ai border-ai",
  matcha: "text-matcha border-matcha",
  kincha: "text-kincha border-kincha",
  sumi: "text-sumi border-sumi",
};
