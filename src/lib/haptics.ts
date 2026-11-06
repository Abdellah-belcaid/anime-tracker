import { prefersReducedMotion } from "./motion";

/**
 * A tiny vibration for tactile feedback on phones (Android WebView supports navigator.vibrate;
 * desktop browsers ignore it). No plugin needed.
 */
export function tap(ms = 8) {
  try {
    if (!prefersReducedMotion() && "vibrate" in navigator) navigator.vibrate(ms);
  } catch {
    /* not allowed (e.g. before user interaction) */
  }
}
