import { useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { prefersReducedMotion } from "../lib/motion";

/**
 * A blade of light that sweeps across the screen whenever the page changes.
 * It follows the slanted edge of the iai view-transition wipe (index.css), so the new page
 * looks like it is cut open. Its own view-transition-name keeps it above the page snapshots.
 */
export default function KatanaSlash() {
  const { pathname } = useLocation();
  const previous = useRef(pathname);
  const [cut, setCut] = useState<{ id: number; angle: number } | null>(null);

  // Layout effect so the blade exists before the view transition captures the new page.
  useLayoutEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    if (prefersReducedMotion() || document.documentElement.dataset.motion === "calm") return;
    // Match the wipe's slant: its edge moves 25% of the width over the full height.
    setCut((c) => ({ id: (c?.id ?? 0) + 1, angle: Math.atan2(0.25 * window.innerWidth, window.innerHeight) }));
    // Only page changes cut, not filter/query changes on the same page.
  }, [pathname]);

  if (!cut) return null;

  return (
    <div
      key={cut.id}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
      style={{ viewTransitionName: "katana" }}
    >
      <span
        onAnimationEnd={() => setCut(null)}
        className="absolute -top-1/4 left-0 h-[150%] w-[3px] rounded-full"
        style={{
          ["--angle" as string]: `${cut.angle}rad`,
          animation: "katana-sweep 0.6s cubic-bezier(0.65, 0, 0.35, 1) both",
          background:
            "linear-gradient(to bottom, transparent, var(--color-shu) 25%, var(--color-snow) 50%, var(--color-shu) 75%, transparent)",
          boxShadow: "0 0 18px 2px color-mix(in srgb, var(--color-shu) 60%, transparent)",
        }}
      />
    </div>
  );
}
