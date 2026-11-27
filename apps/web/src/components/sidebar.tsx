import {
  type ModelState,
  useModelState,
} from "../features/captioner/captioner-client"
import { imageSrc, type Run } from "../features/pipeline/types"
import { cx, sentenceCase } from "../lib/format"
import type { ServiceId } from "../services/health"
import type { Health } from "../services/use-service-health"
import { Brand } from "./brand"
import { PlusIcon } from "./icons"

interface SidebarProps {
  runs: Run[]
  health: Record<ServiceId, Health>
  onNew: () => void
  onSelect: (runId: string) => void
}

export function NewImageButton({
  onClick,
  disabled,
}: {
  onClick: () => void
  disabled: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center justify-center gap-2 rounded-full border border-fg/12 px-4 py-2 text-sm font-medium transition-colors hover:border-fg/24 hover:bg-fg/6 disabled:pointer-events-none disabled:opacity-40"
    >
      <PlusIcon width={16} height={16} />
      Nova imagem
    </button>
  )
}

function runTitle(run: Run) {
  if (run.translation) return sentenceCase(run.translation)
  if (run.caption) return sentenceCase(run.caption)
  if (run.status === "running") return "Processando…"
  if (run.status === "failed") return "Não concluída"
  return "Interrompida"
}

function modelStatus(model: ModelState): { tone: Health; text: string } {
  switch (model.status) {
    case "idle":
      return { tone: "checking", text: "sob demanda" }
    case "loading":
      return {
        tone: "checking",
        text:
          model.total > 0
            ? `carregando ${Math.round((model.loaded / model.total) * 100)}%`
            : "preparando",
      }
    case "ready":
      return { tone: "online", text: "pronto" }
  }
}

const HEALTH_TEXT: Record<Health, string> = {
  checking: "verificando",
  online: "online",
  offline: "offline",
}

function StatusRow({
  name,
  tone,
  text,
}: {
  name: string
  tone: Health
  text: string
}) {
  return (
    <li className="flex items-center justify-between gap-3 text-sm">
      <span className="whitespace-nowrap text-fg/64">{name}</span>
      <span className="flex items-center gap-2 whitespace-nowrap text-xs text-fg/40">
        {text}
        <span
          aria-hidden="true"
          className={cx(
            "size-1.5 rounded-full",
            tone === "online" && "bg-lilac shadow-[0_0_8px_var(--color-lilac)]",
            tone === "offline" && "bg-danger",
            tone === "checking" && "bg-fg/30",
          )}
        />
      </span>
    </li>
  )
}

export function Sidebar({ runs, health, onNew, onSelect }: SidebarProps) {
  const model = modelStatus(useModelState())

  return (
    <aside className="relative z-10 hidden min-h-0 flex-col gap-6 border-r border-fg/8 bg-ink/40 p-4 min-[820px]:flex">
      <div className="px-2 pt-1">
        <Brand />
      </div>

      <NewImageButton onClick={onNew} disabled={runs.length === 0} />

      <nav
        aria-labelledby="session-heading"
        className="flex min-h-0 flex-1 flex-col gap-2"
      >
        <h2
          id="session-heading"
          className="px-2 text-[11px] font-semibold tracking-wider text-fg/40 uppercase"
        >
          Nesta sessão
        </h2>
        {runs.length === 0 ? (
          <p className="px-2 text-sm leading-relaxed text-fg/40">
            As legendas que você gerar aparecem aqui.
          </p>
        ) : (
          <ul className="-mx-1 flex min-h-0 flex-col gap-0.5 overflow-y-auto px-1">
            {runs.map((run) => (
              <li key={run.id}>
                <button
                  type="button"
                  onClick={() => onSelect(run.id)}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left text-sm text-fg/64 transition-colors hover:bg-fg/6 hover:text-fg"
                >
                  <img
                    src={imageSrc(run.input)}
                    alt=""
                    className="size-7 shrink-0 rounded-md border border-fg/12 bg-glass object-cover"
                  />
                  <span className="min-w-0 truncate">{runTitle(run)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </nav>

      <section
        aria-labelledby="services-heading"
        className="flex flex-col gap-2 px-2 pb-1"
      >
        <h2
          id="services-heading"
          className="text-[11px] font-semibold tracking-wider text-fg/40 uppercase"
        >
          Modelos
        </h2>
        <ul className="flex flex-col gap-1.5">
          <StatusRow
            name="Visão · navegador"
            tone={model.tone}
            text={model.text}
          />
          <StatusRow
            name="Tradução · Node"
            tone={health.translate}
            text={HEALTH_TEXT[health.translate]}
          />
          <StatusRow
            name="Voz · Python"
            tone={health.speech}
            text={HEALTH_TEXT[health.speech]}
          />
        </ul>
      </section>
    </aside>
  )
}
