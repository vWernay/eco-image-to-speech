import { describe, expect, it } from "vitest"
import {
  createRun,
  firstUnfinishedStage,
  runsReducer,
  totalDurationMs,
} from "./runs-reducer"
import type { ImageInput, Run } from "./types"

const input: ImageInput = {
  kind: "url",
  url: "https://example.com/a.jpg",
  label: "example.com",
}

function started(): Run[] {
  return runsReducer([], { type: "run-created", run: createRun("r1", input) })
}

function apply(runs: Run[], ...actions: Parameters<typeof runsReducer>[1][]) {
  return actions.reduce(runsReducer, runs)
}

describe("runsReducer", () => {
  it("creates a running run with every stage pending", () => {
    const [run] = started()
    expect(run.status).toBe("running")
    expect(Object.values(run.stages).map((stage) => stage.status)).toEqual([
      "pending",
      "pending",
      "pending",
    ])
  })

  it("stores each stage result in its own field and finishes after speech", () => {
    const [run] = apply(
      started(),
      { type: "stage-started", runId: "r1", stage: "caption", at: 0 },
      {
        type: "stage-succeeded",
        runId: "r1",
        stage: "caption",
        at: 100,
        value: "a cat",
      },
      { type: "stage-started", runId: "r1", stage: "translate", at: 100 },
      {
        type: "stage-succeeded",
        runId: "r1",
        stage: "translate",
        at: 300,
        value: "um gato",
      },
      { type: "stage-started", runId: "r1", stage: "speech", at: 300 },
      {
        type: "stage-succeeded",
        runId: "r1",
        stage: "speech",
        at: 1300,
        value: "/a.wav",
      },
    )
    expect(run).toMatchObject({
      status: "done",
      caption: "a cat",
      translation: "um gato",
      audioUrl: "/a.wav",
    })
    expect(totalDurationMs(run)).toBe(1300)
    expect(firstUnfinishedStage(run)).toBeNull()
  })

  it("marks the run as failed and keeps the error on the stage", () => {
    const [run] = apply(
      started(),
      { type: "stage-started", runId: "r1", stage: "caption", at: 0 },
      {
        type: "stage-failed",
        runId: "r1",
        stage: "caption",
        at: 50,
        error: "boom",
      },
    )
    expect(run.status).toBe("failed")
    expect(run.stages.caption).toMatchObject({
      status: "failed",
      error: "boom",
    })
  })

  it("stops only the running stage and leaves pending ones untouched", () => {
    const [run] = apply(
      started(),
      { type: "stage-started", runId: "r1", stage: "caption", at: 0 },
      {
        type: "stage-succeeded",
        runId: "r1",
        stage: "caption",
        at: 10,
        value: "a cat",
      },
      { type: "stage-started", runId: "r1", stage: "translate", at: 10 },
      { type: "run-stopped", runId: "r1", at: 20 },
    )
    expect(run.status).toBe("stopped")
    expect(run.stages.caption.status).toBe("done")
    expect(run.stages.translate.status).toBe("cancelled")
    expect(run.stages.speech.status).toBe("pending")
  })

  it("ignores a stop for a run that already ended", () => {
    const failed = apply(
      started(),
      { type: "stage-started", runId: "r1", stage: "caption", at: 0 },
      {
        type: "stage-failed",
        runId: "r1",
        stage: "caption",
        at: 5,
        error: "x",
      },
    )
    expect(
      runsReducer(failed, { type: "run-stopped", runId: "r1", at: 9 }),
    ).toEqual(failed)
  })

  it("resumes from the failed stage, keeping earlier results", () => {
    const failed = apply(
      started(),
      { type: "stage-started", runId: "r1", stage: "caption", at: 0 },
      {
        type: "stage-succeeded",
        runId: "r1",
        stage: "caption",
        at: 10,
        value: "a cat",
      },
      { type: "stage-started", runId: "r1", stage: "translate", at: 10 },
      {
        type: "stage-failed",
        runId: "r1",
        stage: "translate",
        at: 20,
        error: "offline",
      },
    )
    expect(firstUnfinishedStage(failed[0])).toBe("translate")

    const [run] = runsReducer(failed, {
      type: "run-resumed",
      runId: "r1",
      from: "translate",
    })
    expect(run.status).toBe("running")
    expect(run.caption).toBe("a cat")
    expect(run.stages.caption.status).toBe("done")
    expect(run.stages.translate).toEqual({ status: "pending" })
    expect(run.stages.speech).toEqual({ status: "pending" })
  })

  it("only touches the run named in the action", () => {
    const two = runsReducer(started(), {
      type: "run-created",
      run: createRun("r2", input),
    })
    const next = runsReducer(two, {
      type: "stage-started",
      runId: "r2",
      stage: "caption",
      at: 1,
    })
    expect(next[0]).toBe(two[0])
    expect(next[1].stages.caption.status).toBe("running")
  })

  it("clears every run", () => {
    expect(runsReducer(started(), { type: "runs-cleared" })).toEqual([])
  })
})
