import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
} from "react"
import { isAbortError } from "../../lib/http"
import { synthesizeSpeech } from "../../services/speech"
import { translateText } from "../../services/translation"
import { captionImage } from "../captioner/captioner-client"
import type { CaptionSource } from "../captioner/protocol"
import { createRun, firstUnfinishedStage, runsReducer } from "./runs-reducer"
import { stageErrorMessage } from "./stage-copy"
import { type ImageInput, type Run, STAGES, type StageId } from "./types"

interface StageContext {
  input: ImageInput
  caption?: string
  translation?: string
}

function toCaptionSource(input: ImageInput): CaptionSource {
  return input.kind === "url"
    ? { kind: "url", url: input.url }
    : { kind: "file", file: input.file }
}

function performStage(
  stage: StageId,
  context: StageContext,
  signal: AbortSignal,
) {
  switch (stage) {
    case "caption":
      return captionImage(toCaptionSource(context.input), { signal })
    case "translate":
      if (!context.caption) throw new Error("Falta a legenda para traduzir.")
      return translateText(context.caption, { signal })
    case "speech":
      if (!context.translation) throw new Error("Falta a tradução para narrar.")
      return synthesizeSpeech(context.translation, { signal })
  }
}

interface ActiveRun {
  runId: string
  controller: AbortController
}

export function usePipeline({ onSettled }: { onSettled?: () => void } = {}) {
  const [runs, dispatch] = useReducer(runsReducer, [])
  const runsRef = useRef(runs)
  const active = useRef<ActiveRun | null>(null)
  const onSettledRef = useRef(onSettled)

  useLayoutEffect(() => {
    runsRef.current = runs
    onSettledRef.current = onSettled
  })

  const execute = useCallback(async (run: Run, from: StageId) => {
    const controller = new AbortController()
    active.current = { runId: run.id, controller }
    const context: StageContext = {
      input: run.input,
      caption: run.caption,
      translation: run.translation,
    }

    let stage = from
    try {
      for (stage of STAGES.slice(STAGES.indexOf(from))) {
        dispatch({
          type: "stage-started",
          runId: run.id,
          stage,
          at: Date.now(),
        })
        const value = await performStage(stage, context, controller.signal)
        // A etapa pode ter resolvido no mesmo instante em que a pessoa parou.
        if (controller.signal.aborted) return
        if (stage === "caption") context.caption = value
        if (stage === "translate") context.translation = value
        dispatch({
          type: "stage-succeeded",
          runId: run.id,
          stage,
          at: Date.now(),
          value,
        })
      }
    } catch (error) {
      // Parar já foi registrado por `stop`; não é uma falha.
      if (isAbortError(error)) return
      dispatch({
        type: "stage-failed",
        runId: run.id,
        stage,
        at: Date.now(),
        error: stageErrorMessage(stage, error),
      })
    } finally {
      if (active.current?.controller === controller) active.current = null
      onSettledRef.current?.()
    }
  }, [])

  const start = useCallback(
    (input: ImageInput) => {
      if (active.current) return
      const run = createRun(crypto.randomUUID(), input)
      dispatch({ type: "run-created", run })
      void execute(run, "caption")
    },
    [execute],
  )

  const stop = useCallback(() => {
    const current = active.current
    if (!current) return
    current.controller.abort()
    active.current = null
    dispatch({ type: "run-stopped", runId: current.runId, at: Date.now() })
  }, [])

  const resume = useCallback(
    (runId: string) => {
      if (active.current) return
      const run = runsRef.current.find((item) => item.id === runId)
      if (!run) return
      const from = firstUnfinishedStage(run)
      if (!from) return
      dispatch({ type: "run-resumed", runId, from })
      void execute(run, from)
    },
    [execute],
  )

  const clear = useCallback(() => {
    stop()
    revokePreviews(runsRef.current)
    dispatch({ type: "runs-cleared" })
  }, [stop])

  useEffect(
    () => () => {
      active.current?.controller.abort()
      revokePreviews(runsRef.current)
    },
    [],
  )

  const busy = runs.some((run) => run.status === "running")

  return { runs, busy, start, stop, resume, clear }
}

function revokePreviews(runs: Run[]) {
  const urls = new Set<string>()
  for (const { input } of runs) {
    if (input.kind === "file") urls.add(input.previewUrl)
  }
  for (const url of urls) URL.revokeObjectURL(url)
}
