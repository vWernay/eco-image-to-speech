export type RequestErrorKind =
  | "network"
  | "timeout"
  | "http"
  | "invalid-response"

export class RequestError extends Error {
  readonly kind: RequestErrorKind
  readonly status?: number

  constructor(kind: RequestErrorKind, message: string, status?: number) {
    super(message)
    this.name = "RequestError"
    this.kind = kind
    this.status = status
  }
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError"
}

export function abortError(): DOMException {
  return new DOMException("A operação foi interrompida.", "AbortError")
}

interface RequestOptions {
  signal?: AbortSignal
  timeoutMs: number
}

/**
 * `fetch` com timeout, cancelamento e erros que dizem o que aconteceu.
 * O cancelamento feito por quem chamou sempre propaga como `AbortError`.
 */
export async function requestJson(
  url: string,
  init: RequestInit,
  { signal, timeoutMs }: RequestOptions,
): Promise<unknown> {
  const timeout = AbortSignal.timeout(timeoutMs)
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout

  let response: Response
  try {
    response = await fetch(url, { ...init, signal: combined })
  } catch {
    if (signal?.aborted) throw abortError()
    if (timeout.aborted) {
      throw new RequestError(
        "timeout",
        "O serviço demorou demais para responder.",
      )
    }
    throw new RequestError("network", "Não foi possível conectar ao serviço.")
  }

  if (!response.ok) {
    throw new RequestError(
      "http",
      `O serviço respondeu com erro ${response.status}.`,
      response.status,
    )
  }

  try {
    return await response.json()
  } catch {
    if (signal?.aborted) throw abortError()
    throw new RequestError(
      "invalid-response",
      "O serviço devolveu uma resposta ilegível.",
    )
  }
}

export function postJson(url: string, body: unknown, options: RequestOptions) {
  return requestJson(
    url,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    options,
  )
}
