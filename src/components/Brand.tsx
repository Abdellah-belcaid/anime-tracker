/** 判子 hanko seal used as the logo. */
export function Hanko({ size = 30, char = "記" }: { size?: number; char?: string }) {
  return (
    <span
      className="relative inline-grid shrink-0 place-items-center rounded-[7px] bg-shu font-serif font-bold text-snow shadow-[inset_0_0_0_2px_rgb(247_244_238/0.35)]"
      style={{ width: size, height: size, fontSize: size * 0.56, lineHeight: 1 }}
    >
      {char}
    </span>
  );
}

/** 円相 ensō — the zen brush circle, used as a loader. */
export function Enso({
  size = 56,
  loop = true,
  className = "",
}: {
  size?: number;
  loop?: boolean;
  className?: string;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden>
      <path
        d="M 56 10 C 30 6, 8 26, 10 52 C 12 78, 36 94, 60 89 C 84 84, 94 60, 88 38 C 84 24, 72 14, 62 12"
        fill="none"
        stroke="currentColor"
        strokeWidth={7}
        strokeLinecap="round"
        strokeDasharray="260"
        strokeDashoffset="260"
        className={loop ? "animate-enso" : "animate-draw"}
        style={{ animationFillMode: "both" }}
      />
    </svg>
  );
}

export function Loader({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-sumi/80">
      <Enso />
      <span className="eyebrow">{label}</span>
    </div>
  );
}

/** A red seal that stamps down onto the page, e.g. when a show is completed. */
export function Stamp({ char = "完", label = "Completed" }: { char?: string; label?: string }) {
  return (
    <span
      role="status"
      aria-label={label}
      className="pointer-events-none grid h-28 w-28 animate-[stamp_0.7s_cubic-bezier(0.22,0.61,0.36,1)_both] place-items-center rounded-2xl border-[5px] border-shu font-serif text-6xl font-bold text-shu mix-blend-multiply dark:mix-blend-screen"
      style={{ boxShadow: "inset 0 0 0 3px color-mix(in srgb, var(--color-shu) 25%, transparent)" }}
    >
      {char}
    </span>
  );
}
