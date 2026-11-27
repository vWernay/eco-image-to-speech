import { useEffect, useState } from "react"
import {
  type ModelState,
  useModelState,
} from "../features/captioner/captioner-client"
import { totalDurationMs } from "../features/pipeline/runs-reducer"
import { STAGE_COPY } from "../features/pipeline/stage-copy"
import {
  type Run,
  STAGES,
  type StageId,
  type StageState,
} from "../features/pipeline/types"
import { cx, formatDuration, formatMegabytes } from "../lib/format"
import { CheckIcon, ChevronIcon, XIcon } from "./icons"

function useElapsed(startedAt: number | undefined) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (startedAt === undefined) return
    const timer = window.setInterval(() => setNow(Date.now()), 100)
    return () => window.clearInterval(timer)
  }, [startedAt])
  return startedAt === undefined ? 0 : Math.max(0, now - startedAt)
}

function runningText(stage: StageId, model: ModelState) {
  if (stage === "caption" && model.status === "loading") {
    // "Carregando", não "baixando": vindo do cache, o progresso também chega.
    // Com tudo carregado, ainda falta abrir a sessão ONNX.
    return model.total > 0 && model.loaded < model.total
      ? `Carregando o modelo de visão · ${formatMegabytes(model.loaded)} de ${formatMegabytes(model.total)}`
      : "Preparando o modelo de visão"
  }
  return STAGE_COPY[stage].running
}

function StatusGlyph({ status }: { status: StageState["status"] }) {
  switch (status) {
    case "running":
      return <span className="pulse-dot" />
    case "done":
      return <CheckIcon width={14} height={14} className="text-lilac" />
    case "failed":
      return <XIcon width={14} height={14} className="text-danger" />
    case "cancelled":
      return <XIcon width={14} height={14} className="text-fg/40" />
    case "pending":
      return <span className="size-2 rounded-full border border-fg/30" />
  }
}

function RunningRow({ stage, state }: { stage: StageId; state: StageState }) {
  const model = useModelState()
  const elapsed = useElapsed(state.startedAt)
  const downloading =
    stage === "caption" && model.status === "loading" && model.total > 0
  const percent = downloading
    ? Math.round((model.loaded / model.total) * 100)
    : 0

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 items-baseline gap-3">
        <span className="shimmer min-w-0 text-[15px]">
          {runningText(stage, model)}
        </span>
        <span
          aria-hidden="true"
          className="shrink-0 text-xs tabular-nums text-fg/40"
        >
          {formatDuration(elapsed)}
        </span>
      </div>
      {downloading && (
        <div
          role="progressbar"
          aria-label="Download do modelo de visão"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-0.75 w-full max-w-64 overflow-hidden rounded-full bg-fg/12"
        >
          <div
            className="h-full rounded-full bg-linear-to-r from-lilac to-rose transition-[width] duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </div>
  )
}

function StageRow({ stage, state }: { stage: StageId; state: StageState }) {
  const duration =
    state.startedAt !== undefined && state.endedAt !== undefined
      ? formatDuration(state.endedAt - state.startedAt)
      : null

  return (
    <li className="flex items-start gap-3">
      <span className="grid h-5.5 w-3.5 shrink-0 place-items-center">
        <StatusGlyph status={state.status} />
      </span>
      {state.status === "running" ? (
        <RunningRow stage={stage} state={state} />
      ) : (
        <span
          className={cx(
            "flex min-w-0 items-baseline gap-3 text-[15px]",
            state.status === "pending" ? "text-fg/40" : "text-fg/64",
          )}
        >
          {STAGE_COPY[stage].title}
          {state.status === "cancelled" && (
            <span className="text-xs">interrompido</span>
          )}
          {duration && state.status === "done" && (
            <span className="text-xs tabular-nums text-fg/40">{duration}</span>
          )}
        </span>
      )}
    </li>
  )
}

function StageList({ run }: { run: Run }) {
  return (
    <ol className="flex flex-col gap-2.5">
      {STAGES.map((stage) => (
        <StageRow key={stage} stage={stage} state={run.stages[stage]} />
      ))}
    </ol>
  )
}

function summary(run: Run) {
  if (run.status === "done")
    return `Pronto em ${formatDuration(totalDurationMs(run))}`
  const stopped = STAGES.find((stage) =>
    ["failed", "cancelled"].includes(run.stages[stage].status),
  )
  const where = stopped ? STAGE_COPY[stopped].title.toLowerCase() : "o processo"
  return run.status === "failed"
    ? `Falhou ao ${where}`
    : `Interrompido ao ${where}`
}

/** Enquanto roda: as etapas à vista. Depois: dobradas num resumo expansível. */
export function StageProgress({ run }: { run: Run }) {
  if (run.status === "running") {
    return <StageList run={run} />
  }

  return (
    <details className="group animate-fade">
      <summary className="inline-flex cursor-pointer items-center gap-1.5 rounded-full py-1 pr-2 text-sm text-fg/64 transition-colors hover:text-fg">
        <ChevronIcon
          width={14}
          height={14}
          className="transition-transform duration-200 group-open:rotate-90"
        />
        {summary(run)}
      </summary>
      <div className="mt-3 pl-1">
        <StageList run={run} />
      </div>
    </details>
  )
}
