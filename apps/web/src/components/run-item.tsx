import { useEffect, useRef, useState } from "react"
import { STAGE_COPY } from "../features/pipeline/stage-copy"
import {
  type ImageInput,
  imageSrc,
  type Run,
  STAGES,
} from "../features/pipeline/types"
import { cx, sentenceCase } from "../lib/format"
import { AudioPlayer } from "./audio-player"
import {
  AlertIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  RefreshIcon,
} from "./icons"
import { RevealText } from "./reveal-text"
import { StageProgress } from "./stage-progress"

interface RunItemProps {
  run: Run
  busy: boolean
  onResume: (runId: string) => void
  onRegenerate: (input: ImageInput) => void
}

const quietButton =
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-fg/64 transition-colors hover:bg-fg/8 hover:text-fg disabled:pointer-events-none disabled:opacity-40"

function LanguageTag({ children }: { children: string }) {
  return (
    <span
      aria-hidden="true"
      className="mr-2 inline-block rounded-md border border-fg/12 px-1.5 align-[2px] text-[10px] font-semibold tracking-wider text-fg/64"
    >
      {children}
    </span>
  )
}

function SentImage({ input }: { input: ImageInput }) {
  const [broken, setBroken] = useState(false)
  return (
    <figure className="ml-auto flex max-w-[min(320px,85%)] animate-land flex-col items-end">
      {broken ? (
        <div className="glass grid h-32 w-56 place-items-center rounded-[22px] rounded-br-md px-4 text-center text-sm text-fg/64">
          Não foi possível exibir esta imagem
        </div>
      ) : (
        <img
          src={imageSrc(input)}
          alt={`Imagem enviada: ${input.label}`}
          onError={() => setBroken(true)}
          className="max-h-72 w-auto rounded-[22px] rounded-br-md border border-fg/12 bg-glass/40 object-cover"
        />
      )}
      <figcaption className="mt-1.5 max-w-full truncate text-xs text-fg/40">
        {input.label}
      </figcaption>
    </figure>
  )
}

function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle")
  const timer = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setState("copied")
    } catch {
      setState("failed")
    }
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setState("idle"), 1800)
  }

  return (
    <button type="button" onClick={copy} className={quietButton}>
      {state === "copied" ? (
        <CheckIcon width={15} height={15} className="text-lilac" />
      ) : (
        <CopyIcon width={15} height={15} />
      )}
      <span aria-live="polite">
        {state === "copied"
          ? "Copiado"
          : state === "failed"
            ? "Não deu para copiar"
            : "Copiar"}
      </span>
    </button>
  )
}

export function RunItem({ run, busy, onResume, onRegenerate }: RunItemProps) {
  const running = run.status === "running"
  const failedStage = STAGES.find(
    (stage) => run.stages[stage].status === "failed",
  )

  return (
    <article
      id={`run-${run.id}`}
      aria-busy={running}
      aria-label={`Legenda de ${run.input.label}`}
      className="flex scroll-mt-6 flex-col gap-5"
    >
      <SentImage input={run.input} />

      <div className="flex animate-land flex-col gap-4 [animation-delay:80ms]">
        <StageProgress run={run} />

        {run.caption && (
          <p
            lang="en"
            className="animate-fade text-[15px] leading-relaxed text-fg/64"
          >
            <LanguageTag>EN</LanguageTag>
            <span className="sr-only">Em inglês: </span>
            {sentenceCase(run.caption)}
          </p>
        )}

        {run.translation && (
          <div className="flex items-baseline">
            <LanguageTag>PT</LanguageTag>
            <span className="sr-only">Em português: </span>
            <RevealText lang="pt-BR" text={sentenceCase(run.translation)} />
          </div>
        )}

        {run.audioUrl && (
          <div className="animate-land">
            <AudioPlayer src={run.audioUrl} autoPlay />
          </div>
        )}

        {failedStage && (
          <div className="animate-land rounded-2xl border border-danger/25 bg-danger/6 p-4">
            <p className="flex items-center gap-2 text-[15px] font-medium text-danger">
              <AlertIcon width={16} height={16} />
              Não deu para {STAGE_COPY[failedStage].title.toLowerCase()}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-fg/64">
              {run.stages[failedStage].error}
            </p>
            <button
              type="button"
              onClick={() => onResume(run.id)}
              disabled={busy}
              className={cx(quietButton, "-ml-3 mt-2 text-fg")}
            >
              <RefreshIcon width={15} height={15} />
              Tentar de novo a partir daqui
            </button>
          </div>
        )}

        {run.status === "stopped" && (
          <div className="-ml-3 flex animate-fade">
            <button
              type="button"
              onClick={() => onResume(run.id)}
              disabled={busy}
              className={quietButton}
            >
              <RefreshIcon width={15} height={15} />
              Continuar
            </button>
          </div>
        )}

        {run.status === "done" && run.translation && (
          <div className="-ml-3 flex animate-fade flex-wrap items-center gap-1 [animation-delay:500ms]">
            <CopyButton text={run.translation} />
            <button
              type="button"
              onClick={() => onRegenerate(run.input)}
              disabled={busy}
              className={quietButton}
            >
              <RefreshIcon width={15} height={15} />
              Outra legenda
            </button>
            {run.audioUrl && (
              <a href={run.audioUrl} download className={quietButton}>
                <DownloadIcon width={15} height={15} />
                Baixar áudio
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
