import { env } from "../config/env"
import { requestJson } from "../lib/http"

export type ServiceId = "translate" | "speech"

const HEALTH_URL: Record<ServiceId, string> = {
  translate: `${env.translateBaseUrl}/api/health`,
  speech: `${env.speechBaseUrl}/api/health`,
}

export async function isServiceOnline(
  service: ServiceId,
  signal?: AbortSignal,
): Promise<boolean> {
  try {
    const data = await requestJson(
      HEALTH_URL[service],
      { method: "GET" },
      { signal, timeoutMs: 4_000 },
    )
    return (
      typeof data === "object" &&
      data !== null &&
      "status" in data &&
      data.status === "ok"
    )
  } catch {
    return false
  }
}
