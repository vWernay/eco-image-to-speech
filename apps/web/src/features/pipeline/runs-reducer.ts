import { type ImageInput, type Run, STAGES, type StageId } from "./types"

export type RunsAction =
  | { type: "run-created"; run: Run }
  | { type: "stage-started"; runId: string; stage: StageId; at: number }
  | {
      type: "stage-succeeded"
      runId: string
      stage: StageId
      at: number
      value: string
    }
  | {
      type: "stage-failed"
      runId: string
      stage: StageId
      at: number
      error: string
    }
  | { type: "run-stopped"; runId: string; at: number }
  | { type: "run-resumed"; runId: string; from: StageId }
  | { type: "runs-cleared" }

const RESULT_FIELD = {
  caption: "caption",
  translate: "translation",
  speech: "audioUrl",
} as const satisfies Record<StageId, keyof Run>

export function createRun(id: string, input: ImageInput): Run {
  return {
    id,
    input,
    status: "running",
    stages: {
      caption: { status: "pending" },
      translate: { status: "pending" },
      speech: { status: "pending" },
    },
  }
}

/** Primeira etapa que ainda não terminou com sucesso. */
export function firstUnfinishedStage(run: Run): StageId | null {
  return STAGES.find((stage) => run.stages[stage].status !== "done") ?? null
}

export function totalDurationMs(run: Run): number {
  let total = 0
  for (const stage of STAGES) {
    const { startedAt, endedAt } = run.stages[stage]
    if (startedAt !== undefined && endedAt !== undefined) {
      total += endedAt - startedAt
    }
  }
  return total
}

function updateRun(
  runs: Run[],
  runId: string,
  update: (run: Run) => Run,
): Run[] {
  return runs.map((run) => (run.id === runId ? update(run) : run))
}

export function runsReducer(runs: Run[], action: RunsAction): Run[] {
  switch (action.type) {
    case "run-created":
      return [...runs, action.run]

    case "stage-started":
      return updateRun(runs, action.runId, (run) => ({
        ...run,
        stages: {
          ...run.stages,
          [action.stage]: { status: "running", startedAt: action.at },
        },
      }))

    case "stage-succeeded":
      return updateRun(runs, action.runId, (run) => ({
        ...run,
        [RESULT_FIELD[action.stage]]: action.value,
        status: action.stage === "speech" ? "done" : run.status,
        stages: {
          ...run.stages,
          [action.stage]: {
            ...run.stages[action.stage],
            status: "done",
            endedAt: action.at,
          },
        },
      }))

    case "stage-failed":
      return updateRun(runs, action.runId, (run) => ({
        ...run,
        status: "failed",
        stages: {
          ...run.stages,
          [action.stage]: {
            ...run.stages[action.stage],
            status: "failed",
            endedAt: action.at,
            error: action.error,
          },
        },
      }))

    case "run-stopped":
      return updateRun(runs, action.runId, (run) => {
        if (run.status !== "running") return run
        const stages = { ...run.stages }
        for (const stage of STAGES) {
          if (stages[stage].status === "running") {
            stages[stage] = {
              ...stages[stage],
              status: "cancelled",
              endedAt: action.at,
            }
          }
        }
        return { ...run, status: "stopped", stages }
      })

    case "run-resumed":
      return updateRun(runs, action.runId, (run) => {
        const next: Run = {
          ...run,
          status: "running",
          stages: { ...run.stages },
        }
        for (const stage of STAGES.slice(STAGES.indexOf(action.from))) {
          next.stages[stage] = { status: "pending" }
          delete next[RESULT_FIELD[stage]]
        }
        return next
      })

    case "runs-cleared":
      return []
  }
}
