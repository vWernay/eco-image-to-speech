import { flushSync } from "react-dom"

/**
 * Aplica uma mudança de estado do React dentro de uma view transition,
 * para o navegador animar elementos nomeados (o composer) entre os layouts.
 * Sem suporte ou com movimento reduzido, só aplica a mudança.
 */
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
