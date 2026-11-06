import { STAMP_INK, type StampDef } from "../lib/stamps";

/** A goshuin seal impression. Locked seals show as a faint dashed outline. */
export function Seal({
  stamp,
  earned,
  size = 96,
  animate = false,
}: {
  stamp: StampDef;
  earned: boolean;
  size?: number;
  animate?: boolean;
}) {
  if (!earned) {
    return (
      <span
        aria-hidden
        className="grid place-items-center rounded-full border-2 border-dashed border-line font-serif text-mute/40"
        style={{ width: size, height: size, fontSize: size * 0.36 }}
      >
        ？
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={`relative grid place-items-center rounded-full border-[3px] font-serif font-bold ${STAMP_INK[stamp.color]}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.46,
        rotate: `${((stamp.id.length * 37) % 16) - 8}deg`,
        animation: animate ? "stamp 0.7s cubic-bezier(0.22,0.61,0.36,1) both" : undefined,
        boxShadow: "inset 0 0 0 4px var(--color-kinu), inset 0 0 0 5.5px currentColor",
        // Uneven ink, like a real rubber stamp.
        maskImage: "radial-gradient(circle at 30% 25%, black 55%, rgb(0 0 0 / 0.82) 100%)",
      }}
    >
      {stamp.kanji}
    </span>
  );
}
