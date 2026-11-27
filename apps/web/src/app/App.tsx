import { useCallback, useRef } from "react"
import { Brand } from "../components/brand"
import { Composer } from "../components/composer"
import { Greeting } from "../components/greeting"
import { AlertIcon } from "../components/icons"
import { RunLog } from "../components/run-log"
import { NewImageButton, Sidebar } from "../components/sidebar"
import { Suggestions } from "../components/suggestions"
import type { ImageInput } from "../features/pipeline/types"
import { usePipeline } from "../features/pipeline/use-pipeline"
import { cx } from "../lib/format"
import { urlLabel } from "../lib/image-input"
import { withViewTransition } from "../lib/view-transition"
import type { ServiceId } from "../services/health"
import { type Health, useServiceHealth } from "../services/use-service-health"

const OFFLINE_HINT: Record<ServiceId, string> = {
  translate: "tradução (pnpm dev:node_server)",
  speech: "voz (pnpm dev:python_server)",
}

function OfflineNotice({ health }: { health: Record<ServiceId, Health> }) {
  const offline = (Object.keys(health) as ServiceId[]).filter(
    (id) => health[id] === "offline",
  )
  if (offline.length === 0) return null
  // A voz depende da tradução: sem tradução, as duas etapas falham.
  const consequence =
    health.translate === "offline"
      ? "A legenda em inglês funciona; tradução e voz vão falhar."
      : "Legenda e tradução funcionam; a voz vai falhar."
  return (
    <p className="px-4 text-center text-xs leading-relaxed text-danger/90">
      <AlertIcon
        width={14}
        height={14}
        className="mr-1 inline-block align-[-2px]"
      />
      Sem resposta do serviço de{" "}
      {offline.map((id) => OFFLINE_HINT[id]).join(" e ")}. {consequence}
    </p>
  )
}

export function App() {
  const { health, refresh } = useServiceHealth()
  const { runs, busy, start, stop, resume, clear } = usePipeline({
    onSettled: refresh,
  })
  const inputRef = useRef<HTMLInputElement>(null)
  const fresh = runs.length === 0

  const submit = useCallback(
    (input: ImageInput) => {
      // O primeiro envio leva o composer do centro para o rodapé numa view transition.
      if (fresh) withViewTransition(() => start(input))
      else start(input)
    },
    [fresh, start],
  )

  const pickSample = useCallback(
    (url: string) =>
      submit({ kind: "url", url, label: urlLabel(new URL(url)) }),
    [submit],
  )

  const startOver = useCallback(() => {
    if (fresh) return
    withViewTransition(clear)
    inputRef.current?.focus()
  }, [fresh, clear])

  const scrollToRun = useCallback((runId: string) => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches
    document.getElementById(`run-${runId}`)?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    })
  }, [])

  return (
    <>
      <div className="ambient" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      <div
        className={cx(
          "app relative z-2 grid h-dvh grid-cols-1 min-[820px]:grid-cols-[264px_minmax(0,1fr)]",
          busy && "busy",
        )}
      >
        <Sidebar
          runs={runs}
          health={health}
          onNew={startOver}
          onSelect={scrollToRun}
        />

        <main className="flex min-h-0 min-w-0 flex-col">
          <header className="flex h-14 shrink-0 items-center justify-between border-b border-fg/8 px-4 min-[820px]:hidden">
            <Brand />
            {!fresh && <NewImageButton onClick={startOver} disabled={false} />}
          </header>

          <div
            className={cx(
              "grid min-h-0 flex-1",
              fresh
                ? "grid-rows-[1fr_auto_1fr] overflow-y-auto"
                : "grid-rows-[minmax(0,1fr)_auto]",
            )}
          >
            {fresh ? (
              <Greeting />
            ) : (
              <RunLog
                runs={runs}
                busy={busy}
                onResume={resume}
                onRegenerate={submit}
              />
            )}

            <div
              className={cx(
                "mx-auto flex w-full max-w-[760px] flex-col gap-3 px-4",
                fresh ? "animate-sharpen [animation-delay:400ms]" : "pt-2 pb-4",
              )}
            >
              <Composer
                busy={busy}
                onSubmit={submit}
                onStop={stop}
                inputRef={inputRef}
              />
              <OfflineNotice health={health} />
              {!fresh && (
                <p className="hidden text-center text-xs text-fg/40 sm:block">
                  A imagem é lida no seu navegador. Só o texto da legenda vai
                  para os serviços de tradução e voz.
                </p>
              )}
            </div>

            {fresh && (
              <div className="pb-10">
                <Suggestions onPick={pickSample} />
              </div>
            )}
          </div>
        </main>
      </div>
    </>
  )
}
