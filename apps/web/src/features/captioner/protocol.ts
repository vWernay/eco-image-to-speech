export const CAPTION_MODEL = "Xenova/vit-gpt2-image-captioning"

/** Arquivos vão como Blob (clonado para o worker); links vão como string. */
export type CaptionSource =
  | { kind: "url"; url: string }
  | { kind: "file"; file: Blob }

export type WorkerRequest = {
  type: "caption"
  id: number
  source: CaptionSource
}

export type WorkerResponse =
  | { type: "progress"; loaded: number; total: number }
  | { type: "ready" }
  | { type: "result"; id: number; text: string }
  | { type: "error"; id: number; message: string }
