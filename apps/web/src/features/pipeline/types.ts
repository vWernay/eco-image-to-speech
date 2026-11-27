export const STAGES = ["caption", "translate", "speech"] as const
export type StageId = (typeof STAGES)[number]

export type StageStatus =
  | "pending"
  | "running"
  | "done"
  | "failed"
  | "cancelled"

export interface StageState {
  status: StageStatus
  startedAt?: number
  endedAt?: number
  error?: string
}

export type ImageInput =
  | { kind: "url"; url: string; label: string }
  | { kind: "file"; file: File; previewUrl: string; label: string }

export type RunStatus = "running" | "done" | "failed" | "stopped"

export interface Run {
  id: string
  input: ImageInput
  status: RunStatus
  stages: Record<StageId, StageState>
  /** Legenda em inglês, gerada no navegador. */
  caption?: string
  /** Legenda traduzida. */
  translation?: string
  audioUrl?: string
}

export function imageSrc(input: ImageInput): string {
  return input.kind === "url" ? input.url : input.previewUrl
}
