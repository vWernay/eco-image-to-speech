import { flushSync } from "react-dom"

/** Applies a React update inside a view transition; plain update without support or with reduced motion. */
export function withViewTransition(update: () => void) {
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches
  if (typeof document.startViewTransition !== "function" || reduceMotion) {
    update()
    return
  }
  document.startViewTransition(() => flushSync(update))
}
