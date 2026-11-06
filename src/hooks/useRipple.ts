import { useEffect } from "react";
import { prefersReducedMotion } from "../lib/motion";

/**
 * 波紋 One global listener that drops an ink ripple where you press any `.btn` or `[data-ripple]` element.
 * The element must be position: relative + overflow: hidden (`.btn` already is).
 */
export function useRipple() {
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (prefersReducedMotion()) return;
      const target = (e.target as HTMLElement).closest<HTMLElement>(".btn, [data-ripple]");
      if (!target || (target as HTMLButtonElement).disabled) return;
      const r = target.getBoundingClientRect();
      const size = Math.hypot(r.width, r.height) * 2;
      const dot = document.createElement("span");
      dot.className = "ripple";
      dot.style.width = dot.style.height = `${size}px`;
      dot.style.left = `${e.clientX - r.left - size / 2}px`;
      dot.style.top = `${e.clientY - r.top - size / 2}px`;
      target.appendChild(dot);
      dot.addEventListener("animationend", () => dot.remove(), { once: true });
    };
    document.addEventListener("pointerdown", onDown, { passive: true });
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);
}
