import { useSyncExternalStore } from "react"
import { abortError } from "../../lib/http"
import type { CaptionSource, WorkerResponse } from "./protocol"

export type ModelState =
  | { status: "idle" }
  | { status: "loading"; loaded: number; total: number }
  | { status: "ready" }

interface Pending {
  resolve: (text: string) => void
  reject: (error: Error) => void
}

let worker: Worker | null = null
let nextId = 1
const pending = new Map<number, Pending>()

let modelState: ModelState = { status: "idle" }
const listeners = new Set<() => void>()

function setModelState(next: ModelState) {
  modelState = next
  for (const listener of listeners) listener()
}

function handleMessage({ data }: MessageEvent<WorkerResponse>) {
  switch (data.type) {
    case "progress":
      if (modelState.status !== "ready") {
        setModelState({
          status: "loading",
          loaded: data.loaded,
          total: data.total,
        })
      }
      return
    case "ready":
      setModelState({ status: "ready" })
      return
    case "result":
      pending.get(data.id)?.resolve(data.text)
      pending.delete(data.id)
      return
    case "error":
      pending.get(data.id)?.reject(new Error(data.message))
      pending.delete(data.id)
      if (modelState.status === "loading") setModelState({ status: "idle" })
      return
  }
}

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL("./captioner.worker.ts", import.meta.url), {
      type: "module",
    })
    worker.addEventListener("message", handleMessage)
    worker.addEventListener("error", () => {
      // O worker morreu: falha tudo que estava esperando e recria na próxima chamada.
      for (const { reject } of pending.values()) {
        reject(new Error("O modelo de visão parou de responder."))
      }
      pending.clear()
      worker?.terminate()
      worker = null
      setModelState({ status: "idle" })
    })
  }
  return worker
}

/**
 * Gera a legenda em inglês, no navegador. Cancelar descarta o resultado,
 * mas não interrompe uma inferência que já começou dentro do worker.
 */
export function captionImage(
  source: CaptionSource,
  { signal }: { signal?: AbortSignal } = {},
): Promise<string> {
  if (signal?.aborted) return Promise.reject(abortError())

  const id = nextId++
  return new Promise<string>((resolve, reject) => {
    const onAbort = () => {
      pending.delete(id)
      reject(abortError())
    }
    signal?.addEventListener("abort", onAbort, { once: true })

    pending.set(id, {
      resolve: (text) => {
        signal?.removeEventListener("abort", onAbort)
        resolve(text)
      },
      reject: (error) => {
        signal?.removeEventListener("abort", onAbort)
        reject(error)
      },
    })

    if (modelState.status === "idle") {
      setModelState({ status: "loading", loaded: 0, total: 0 })
    }
    getWorker().postMessage({ type: "caption", id, source })
  })
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useModelState(): ModelState {
  return useSyncExternalStore(subscribe, () => modelState)
}
