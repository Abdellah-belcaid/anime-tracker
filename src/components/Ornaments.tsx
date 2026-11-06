/** Decorative pieces with a samurai / Edo feel. All are aria-hidden and purely visual. */

const BLADE = "M100 100 C 113 74 118 44 100 12 C 108 44 105 74 100 100 Z";

/** 家紋 kamon: an original family-crest style emblem of three curved blades around a tsuba. */
export function Kamon({ className = "", spin = true }: { className?: string; spin?: boolean }) {
  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden
      className={className}
      style={spin ? { animation: "turn 90s linear infinite" } : undefined}
    >
      <g fill="none" stroke="currentColor">
        <circle cx="100" cy="100" r="96" strokeWidth="2.5" />
        <circle cx="100" cy="100" r="86" strokeWidth="1" />
        <circle cx="100" cy="100" r="17" strokeWidth="2" />
      </g>
      {Array.from({ length: 12 }, (_, i) => (
        <circle
          key={i}
          cx="100"
          cy="9"
          r={i % 3 ? 1.6 : 3}
          fill="currentColor"
          transform={`rotate(${i * 30} 100 100)`}
        />
      ))}
      {[0, 120, 240].map((r) => (
        <path key={r} d={BLADE} fill="currentColor" transform={`rotate(${r} 100 100)`} />
      ))}
      <circle cx="100" cy="100" r="7" fill="currentColor" />
    </svg>
  );
}

/** 障子 Two paper screens that slide apart to reveal what's behind them. */
export function ShojiDoors({ delay = 350 }: { delay?: number }) {
  const timing = `1.3s cubic-bezier(0.76, 0, 0.24, 1) ${delay}ms both`;
  return (
    <div
      aria-hidden
      className="calm-hide pointer-events-none absolute inset-0 z-40 grid grid-cols-2 motion-reduce:hidden"
    >
      <div className="shoji rounded-l-sm border-r-[3px]" style={{ animation: `shoji-left ${timing}` }} />
      <div className="shoji rounded-r-sm border-l-[3px]" style={{ animation: `shoji-right ${timing}` }} />
    </div>
  );
}

/** 刀 A katana laid across the page as a section divider. The blade slides out as it scrolls into view. */
export function KatanaDivider({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`flex items-center ${className}`}>
      {/* 柄 handle with diamond 柄巻 wrap */}
      <span
        className="h-3.5 w-24 shrink-0 rounded-l-full bg-sumi sm:w-32"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, transparent 0 6px, var(--color-kinu) 6px 7.5px), repeating-linear-gradient(-45deg, transparent 0 6px, var(--color-kinu) 6px 7.5px)",
        }}
      />
      {/* 鍔 guard and 鎺 collar */}
      <span className="h-7 w-2.5 shrink-0 rounded-full bg-shu" />
      <span className="h-3 w-3 shrink-0 bg-kincha" />
      {/* 刃 blade */}
      <span className="reveal-line relative h-2 flex-1 overflow-hidden">
        <span
          className="absolute inset-0 bg-gradient-to-b from-mute/40 via-line to-sumi-2/50"
          style={{ clipPath: "polygon(0 0, 96% 0, 100% 100%, 0 100%)" }}
        />
        <span
          className="absolute inset-0"
          style={{
            background: "linear-gradient(90deg, transparent 44%, var(--color-snow) 50%, transparent 56%)",
            animation: "gleam 3.5s cubic-bezier(0.22, 0.61, 0.36, 1) 1s infinite",
          }}
        />
      </span>
    </div>
  );
}

const BUSHIDO = [
  ["義", "Rectitude"],
  ["勇", "Courage"],
  ["仁", "Compassion"],
  ["礼", "Respect"],
  ["誠", "Honesty"],
  ["名誉", "Honour"],
  ["忠義", "Loyalty"],
  ["克己", "Self-control"],
] as const;

/** 武士道 The bushidō virtues scrolling past like a banner. Pauses on hover. */
export function BushidoMarquee() {
  // Two copies back to back, so shifting by half loops seamlessly.
  const items = [0, 1].flatMap((copy) =>
    BUSHIDO.map(([jp, en]) => (
      <span key={`${copy}-${jp}`} className="flex shrink-0 items-baseline gap-3 px-8">
        <span className="font-serif text-2xl text-shu">{jp}</span>
        <span className="text-[0.68rem] tracking-[0.3em] text-mute uppercase">{en}</span>
        <span className="ml-8 h-1.5 w-1.5 rotate-45 bg-sumi/25" />
      </span>
    )),
  );
  return (
    <div
      aria-hidden
      className="group relative overflow-hidden border-y border-line bg-kinu/60 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)] py-4"
    >
      <div
        className="marquee-track flex w-max group-hover:[animation-play-state:paused]"
        style={{ animation: "marquee 48s linear infinite" }}
      >
        {items}
      </div>
    </div>
  );
}
