import { env } from "../config/env"
import { postJson, RequestError } from "../lib/http"

/** Bark runs on CPU: short sentences take from seconds to about a minute. */
const SPEECH_TIMEOUT_MS = 180_000

/** Only the relative path the service generates; rejects absolute URLs and `..`. */
const AUDIO_PATH = /^api\/audio\/[\w-]+\.wav$/

export function parseSpeech(
  data: unknown,
  baseUrl = env.speechBaseUrl,
): string {
  if (
    typeof data === "object" &&
    data !== null &&
    "audio_path" in data &&
    typeof data.audio_path === "string" &&
    AUDIO_PATH.test(data.audio_path)
  ) {
    return `${baseUrl}/${data.audio_path}`
  }
  throw new RequestError(
    "invalid-response",
    "O serviço de voz voltou num formato inesperado.",
  )
}

export async function synthesizeSpeech(
  text: string,
  { signal }: { signal?: AbortSignal } = {},
): Promise<string> {
  const data = await postJson(
    `${env.speechBaseUrl}/api/text-to-audio`,
    { text },
    { signal, timeoutMs: SPEECH_TIMEOUT_MS },
  )
  return parseSpeech(data)
}
