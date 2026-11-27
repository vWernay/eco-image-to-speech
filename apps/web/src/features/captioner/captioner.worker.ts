import {
  type ImageToTextPipeline,
  type ProgressInfo,
  pipeline,
} from "@huggingface/transformers"
import {
  CAPTION_MODEL,
  type WorkerRequest,
  type WorkerResponse,
} from "./protocol"

// O lib "DOM" do tsconfig tipa `self` como Window; aqui só precisamos disto.
interface WorkerScope {
  postMessage(message: WorkerResponse): void
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null
}
const scope = self as unknown as WorkerScope

let captioner: Promise<ImageToTextPipeline> | null = null

function loadCaptioner() {
  if (!captioner) {
    const files = new Map<string, { loaded: number; total: number }>()

    const onProgress = (info: ProgressInfo) => {
      if (info.status !== "progress") return
      files.set(info.file, { loaded: info.loaded, total: info.total })
      let loaded = 0
      let total = 0
      for (const file of files.values()) {
        loaded += file.loaded
        total += file.total
      }
      scope.postMessage({ type: "progress", loaded, total })
    }

    // Guarda a promise, não o resultado: duas chamadas simultâneas
    // compartilham o mesmo carregamento em vez de baixar o modelo duas vezes.
    captioner = pipeline("image-to-text", CAPTION_MODEL, {
      dtype: "q8",
      progress_callback: onProgress,
    })
    captioner.then(
      () => scope.postMessage({ type: "ready" }),
      () => {
        captioner = null // permite tentar de novo depois de uma falha de rede
      },
    )
  }
  return captioner
}

function firstGeneratedText(output: unknown): string {
  const flat = Array.isArray(output) ? output.flat() : [output]
  const first: unknown = flat[0]
  if (
    typeof first === "object" &&
    first !== null &&
    "generated_text" in first &&
    typeof first.generated_text === "string"
  ) {
    return first.generated_text.trim()
  }
  return ""
}

function describeInferenceError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  if (/fetch|read image|decode|image/i.test(message)) {
    return "Não foi possível abrir a imagem. O link pode estar fora do ar ou bloquear acesso de outros sites (CORS). Tente enviar o arquivo."
  }
  return "O modelo de visão falhou ao descrever a imagem."
}

// Uma inferência por vez: a sessão ONNX não deve rodar em paralelo.
let queue: Promise<void> = Promise.resolve()

scope.onmessage = ({ data }) => {
  if (data.type !== "caption") return
  const { id, source } = data

  queue = queue.then(async () => {
    let model: ImageToTextPipeline
    try {
      model = await loadCaptioner()
    } catch {
      scope.postMessage({
        type: "error",
        id,
        message:
          "Não foi possível baixar o modelo de visão. Confira a conexão e tente de novo.",
      })
      return
    }

    try {
      const input = source.kind === "url" ? source.url : source.file
      const output = await model(input, { do_sample: true })
      const text = firstGeneratedText(output)
      if (!text) {
        scope.postMessage({
          type: "error",
          id,
          message: "O modelo não conseguiu descrever esta imagem.",
        })
        return
      }
      scope.postMessage({ type: "result", id, text })
    } catch (error) {
      scope.postMessage({
        type: "error",
        id,
        message: describeInferenceError(error),
      })
    }
  })
}
