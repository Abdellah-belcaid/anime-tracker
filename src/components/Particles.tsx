import { useMemo, type CSSProperties, type ReactNode } from "react";
import { usePrefs } from "../context/prefs";
import { particlesFor, type ParticleKind } from "../lib/palettes";

type Kind = ParticleKind;

const SHAPES: Record<Exclude<Kind, "fireflies">, (color: string) => ReactNode> = {
  sakura: (c) => <path d="M10 19C4 14 3 8 7 2.5l3 2.8 3-2.8c4 5.5 3 11.5-3 16.5z" fill={c} />,
  momiji: (c) => <path d="M10 1l2 5 5-2-2 5 4 2-5 1 1 5-5-3-5 3 1-5-5-1 4-2-2-5 5 2zM9.4 13h1.2v6H9.4z" fill={c} />,
  snow: (c) => <circle cx="10" cy="10" r="5" fill={c} />,
};

/** Colours come from the active palette (--color-sakura is each theme's particle colour). */
const COLORS: Record<Kind, string[]> = {
  sakura: ["var(--color-sakura)", "color-mix(in srgb, var(--color-sakura) 75%, var(--color-shu))"],
  momiji: ["var(--color-shu)", "var(--color-kincha)", "color-mix(in srgb, var(--color-shu) 60%, var(--color-kincha))"],
  snow: [
    "color-mix(in srgb, var(--color-sakura) 80%, transparent)",
    "color-mix(in srgb, var(--color-mute) 45%, transparent)",
  ],
  fireflies: ["var(--color-sakura)", "var(--palette-glow, var(--color-kincha))"],
};

/** 季 Seasonal particles behind the home hero. Off via Display settings or reduced motion. */
export default function Particles({ kind: forced }: { kind?: Kind }) {
  const { petals: on, activePalette } = usePrefs();
  // Each theme brings its own particles (Washi follows the season).
  const kind = forced ?? particlesFor(activePalette);
  const count = kind === "fireflies" ? 18 : 14;

  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: `${(i / count) * 100 + Math.random() * 6}%`,
        top: `${10 + Math.random() * 80}%`,
        size: kind === "snow" ? 5 + Math.random() * 7 : 12 + Math.random() * 10,
        duration: (kind === "snow" ? 14 : 11) + Math.random() * 10,
        delay: -Math.random() * 20,
        sway: 3 + Math.random() * 3,
        dx: `${(kind === "snow" ? -40 : 40) + Math.random() * 160}px`,
        spin: kind === "snow" ? "0deg" : `${360 + Math.random() * 540}deg`,
        opacity: 0.45 + Math.random() * 0.4,
        color: COLORS[kind][i % COLORS[kind].length],
      })),
    [kind, count],
  );

  if (!on) return null;

  return (
    <div aria-hidden className="calm-hide pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
      {items.map((p, i) =>
        kind === "fireflies" ? (
          <span
            key={i}
            className="absolute rounded-full"
            style={
              {
                left: p.left,
                top: p.top,
                width: 5,
                height: 5,
                background: p.color,
                boxShadow: `0 0 12px 4px color-mix(in srgb, ${p.color} 55%, transparent)`,
                animation: `firefly ${p.duration}s ease-in-out ${p.delay}s infinite alternate, blink ${p.sway}s ease-in-out ${p.delay}s infinite`,
                "--fx": p.dx,
              } as CSSProperties
            }
          />
        ) : (
          <span
            key={i}
            className="absolute -top-6"
            style={{ left: p.left, animation: `sway ${p.sway}s ease-in-out ${p.delay}s infinite` }}
          >
            <svg
              width={p.size}
              height={p.size}
              viewBox="0 0 20 20"
              className="block"
              style={
                {
                  animation: `petal ${p.duration}s linear ${p.delay}s infinite`,
                  "--dx": p.dx,
                  "--spin": p.spin,
                  "--o": p.opacity,
                } as CSSProperties
              }
            >
              {SHAPES[kind](p.color)}
            </svg>
          </span>
        ),
      )}
    </div>
  );
}
