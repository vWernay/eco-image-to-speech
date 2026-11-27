import { env } from "../config/env"
import { postJson, RequestError } from "../lib/http"

/** Idioma de destino fixo: a voz do serviço Python é um preset em português. */
export const TARGET_LANGUAGE = { code: "por_Latn", label: "português" } as const

const TRANSLATE_TIMEOUT_MS = 60_000

export function parseTranslation(data: unknown): string {
  if (Array.isArray(data)) {
    const first: unknown = data[0]
    if (
      typeof first === "object" &&
      first !== null &&
      "translation_text" in first &&
      typeof first.translation_text === "string" &&
      first.translation_text.trim() !== ""
    ) {
      return first.translation_text.trim()
    }
  }
  throw new RequestError(
    "invalid-response",
    "A tradução voltou num formato inesperado.",
  )
}

export async function translateText(
  text: string,
  { signal }: { signal?: AbortSignal } = {},
): Promise<string> {
  const data = await postJson(
    `${env.translateBaseUrl}/api/translate`,
    { text, targetLanguage: TARGET_LANGUAGE.code },
    { signal, timeoutMs: TRANSLATE_TIMEOUT_MS },
  )
  return parseTranslation(data)
}
