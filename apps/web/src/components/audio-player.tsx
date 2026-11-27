import { useEffect, useRef, useState } from "react"
import { formatClock } from "../lib/format"
import { AlertIcon, PauseIcon, PlayIcon } from "./icons"

interface AudioPlayerProps {
  src: string
  /** Tenta tocar ao montar. Se o navegador bloquear, fica pausado. */
  autoPlay?: boolean
}

export function AudioPlayer({ src, autoPlay = false }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!autoPlay) return
    audioRef.current?.play().catch(() => {
      // Autoplay bloqueado pelo navegador: o botão de play continua ali.
    })
  }, [autoPlay])

  function toggle() {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) {
      audio.play().catch(() => setFailed(true))
    } else {
      audio.pause()
    }
  }

  function handlePlay() {
    setPlaying(true)
    // Um áudio por vez na página.
    for (const other of document.querySelectorAll("audio")) {
      if (other !== audioRef.current) other.pause()
    }
  }

  if (failed) {
    return (
      <p className="flex items-center gap-2 text-sm text-danger">
        <AlertIcon width={16} height={16} />
        Não foi possível carregar o áudio.
      </p>
    )
  }

  return (
    <div className="glass flex w-full max-w-sm items-center gap-3 rounded-full py-1.5 pr-4 pl-1.5">
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pausar áudio" : "Ouvir legenda"}
        className="grid size-9 shrink-0 place-items-center rounded-full bg-lilac text-ink transition-transform active:scale-95"
      >
        {playing ? (
          <PauseIcon width={16} height={16} />
        ) : (
          <PlayIcon width={16} height={16} />
        )}
      </button>
      <input
        type="range"
        className="scrubber min-w-0 flex-1"
        min={0}
        max={duration || 0}
        step={0.01}
        value={current}
        disabled={!duration}
        aria-label="Posição do áudio"
        aria-valuetext={`${formatClock(current)} de ${formatClock(duration)}`}
        onChange={(event) => {
          const audio = audioRef.current
          if (audio) audio.currentTime = Number(event.target.value)
        }}
      />
      <span className="shrink-0 text-xs tabular-nums text-fg/64">
        {formatClock(current)} / {formatClock(duration)}
      </span>
      {/** biome-ignore lint/a11y/useMediaCaption: a transcrição completa deste áudio é a legenda traduzida, exibida logo acima do player. */}
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onPlay={handlePlay}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
        onError={() => setFailed(true)}
      />
    </div>
  )
}
