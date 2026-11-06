import { useCallback, type PointerEvent } from "react";
import { prefersReducedMotion } from "../lib/motion";

const MAX_DEG = 7;

/** Pointer handlers that tilt an element with the `.tilt` class towards the cursor (mouse only). */
export function useTilt() {
  const onPointerMove = useCallback((e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion() || document.documentElement.dataset.motion === "calm")
      return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--ry", `${(x * MAX_DEG * 2).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${(-y * MAX_DEG * 2).toFixed(2)}deg`);
  }, []);

  const onPointerLeave = useCallback((e: PointerEvent<HTMLElement>) => {
    e.currentTarget.style.removeProperty("--rx");
    e.currentTarget.style.removeProperty("--ry");
  }, []);

  return { onPointerMove, onPointerLeave };
}
