import { useEffect, useRef } from "react"
import type { ImageInput, Run } from "../features/pipeline/types"
import { RunItem } from "./run-item"

/** Distância do fim a partir da qual paramos de seguir o conteúdo. */
const PIN_THRESHOLD_PX = 140

interface RunLogProps {
  runs: Run[]
  busy: boolean
  onResume: (runId: string) => void
  onRegenerate: (input: ImageInput) => void
}

export function RunLog({ runs, busy, onResume, onRegenerate }: RunLogProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const pinned = useRef(true)

  // Fica preso ao fim enquanto o conteúdo cresce (texto, imagem, player),
  // a menos que a pessoa tenha rolado para cima.
  useEffect(() => {
    const scroller = scrollerRef.current
    const content = contentRef.current
    if (!scroller || !content) return
    const observer = new ResizeObserver(() => {
      if (pinned.current) scroller.scrollTop = scroller.scrollHeight
    })
    observer.observe(content)
    return () => observer.disconnect()
  }, [])

  // Um envio novo sempre volta para o fim.
  const count = runs.length
  useEffect(() => {
    if (count === 0) return
    pinned.current = true
    const scroller = scrollerRef.current
    if (scroller) scroller.scrollTop = scroller.scrollHeight
  }, [count])

  return (
    <div
      ref={scrollerRef}
      className="min-h-0 overflow-y-auto overscroll-contain"
      onScroll={(event) => {
        const el = event.currentTarget
        pinned.current =
          el.scrollHeight - el.scrollTop - el.clientHeight < PIN_THRESHOLD_PX
      }}
    >
      <div
        ref={contentRef}
        role="log"
        aria-label="Legendas geradas"
        className="mx-auto flex max-w-[760px] flex-col gap-12 px-4 pt-8 pb-8"
      >
        {runs.map((run) => (
          <RunItem
            key={run.id}
            run={run}
            busy={busy}
            onResume={onResume}
            onRegenerate={onRegenerate}
          />
        ))}
      </div>
    </div>
  )
}
