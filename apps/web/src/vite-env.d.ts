/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Raiz do serviço de tradução (Node). Vazio = mesmo origin, via proxy do Vite. */
  readonly VITE_TRANSLATE_BASE_URL?: string
  /** Raiz do serviço de voz (Python). Padrão: `/speech`, via proxy do Vite. */
  readonly VITE_SPEECH_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
