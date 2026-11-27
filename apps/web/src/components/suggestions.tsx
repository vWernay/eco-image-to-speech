import type { PointerEvent } from "react"

const SAMPLE_BASE =
  "https://huggingface.co/datasets/Xenova/transformers.js-docs/resolve/main"

/** Imagens de exemplo da documentação do transformers.js (servidas com CORS liberado). */
export const SAMPLES = [
  { title: "Gatos no sofá", url: `${SAMPLE_BASE}/cats.jpg` },
  { title: "Um tigre", url: `${SAMPLE_BASE}/tiger.jpg` },
  { title: "Rua da cidade", url: `${SAMPLE_BASE}/city-streets.jpg` },
] as const

function trackPointer(event: PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty(
    "--mx",
    `${event.clientX - rect.left}px`,
  )
  event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`)
}

export function Suggestions({
  onPick,
}: {
  onPick: (url: string, title: string) => void
}) {
  return (
    <section aria-labelledby="samples-heading" className="px-4 pt-6">
      <h2 id="samples-heading" className="sr-only">
        Experimente com uma imagem de exemplo
      </h2>
      <ul className="mx-auto grid max-w-[760px] gap-3 sm:grid-cols-3">
        {SAMPLES.map((sample, index) => (
          <li
            key={sample.url}
            className="animate-sharpen"
            style={{ animationDelay: `${460 + index * 80}ms` }}
          >
            <button
              type="button"
              onClick={() => onPick(sample.url, sample.title)}
              onPointerMove={trackPointer}
              className="glass lit flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition-[transform,border-color] duration-300 hover:-translate-y-0.5 hover:border-fg/24"
            >
              <img
                src={sample.url}
                alt=""
                loading="lazy"
                className="size-12 shrink-0 rounded-xl border border-fg/12 bg-glass object-cover"
              />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-[15px] font-medium">
                  {sample.title}
                </span>
                <span className="truncate text-xs text-fg/40">
                  Imagem de exemplo
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
