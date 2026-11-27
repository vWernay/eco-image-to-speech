/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Translation service root (Node). Empty = same origin, through the Vite proxy. */
  readonly VITE_TRANSLATE_BASE_URL?: string
  /** Speech service root (Python). Defaults to `/speech`, through the Vite proxy. */
  readonly VITE_SPEECH_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
