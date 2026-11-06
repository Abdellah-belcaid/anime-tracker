import { currentSeason } from "./format";

/** Particle style drawn behind the home hero (see components/Particles.tsx). */
export type ParticleKind = "sakura" | "fireflies" | "momiji" | "snow";

export type PaletteId = "washi" | "sakura" | "matcha" | "aizome" | "kitsune" | "yuki";
/** "seasonal" follows the real season: spring sakura, summer matcha, autumn kitsune, winter yuki. */
export type PaletteChoice = PaletteId | "seasonal";

export interface PaletteMeta {
  id: PaletteId;
  name: string;
  jp: string;
  kanji: string;
  mood: string;
  /** null = follow the season. */
  particles: ParticleKind | null;
}

/** Colour values live in src/styles/palettes.css. */
export const PALETTES: PaletteMeta[] = [
  {
    id: "washi",
    name: "Washi",
    jp: "和紙",
    kanji: "紙",
    mood: "Paper, sumi ink and vermilion seals. The original.",
    particles: null,
  },
  {
    id: "sakura",
    name: "Sakura",
    jp: "桜",
    kanji: "桜",
    mood: "Blossom pink by day, a plum-dark night.",
    particles: "sakura",
  },
  {
    id: "matcha",
    name: "Matcha",
    jp: "抹茶",
    kanji: "茶",
    mood: "Tea green and bamboo, with fireflies.",
    particles: "fireflies",
  },
  {
    id: "aizome",
    name: "Aizome",
    jp: "藍染",
    kanji: "藍",
    mood: "Indigo dye; a gold moon over Tokyo at night.",
    particles: "fireflies",
  },
  {
    id: "kitsune",
    name: "Kitsunebi",
    jp: "狐火",
    kanji: "狐",
    mood: "Fox-fire amber and falling maple leaves.",
    particles: "momiji",
  },
  { id: "yuki", name: "Yuki", jp: "雪", kanji: "雪", mood: "Fresh snow and ice-blue shadows.", particles: "snow" },
];

const BY_SEASON: Record<string, PaletteId> = { spring: "sakura", summer: "matcha", fall: "kitsune", winter: "yuki" };
const SEASON_PARTICLES: Record<string, ParticleKind> = {
  spring: "sakura",
  summer: "fireflies",
  fall: "momiji",
  winter: "snow",
};

export const paletteMeta = (id: PaletteId) => PALETTES.find((p) => p.id === id)!;

export function resolvePalette(choice: PaletteChoice): PaletteId {
  return choice === "seasonal" ? BY_SEASON[currentSeason().key] : choice;
}

/** Particles for a palette: its own style, or the season's for Washi. */
export function particlesFor(id: PaletteId): ParticleKind {
  return paletteMeta(id).particles ?? SEASON_PARTICLES[currentSeason().key];
}
