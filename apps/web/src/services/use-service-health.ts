import { useCallback, useEffect, useRef, useState } from "react"
import { isServiceOnline, type ServiceId } from "./health"

export type Health = "checking" | "online" | "offline"

export function useServiceHealth() {
  const [health, setHealth] = useState<Record<ServiceId, Health>>({
    translate: "checking",
    speech: "checking",
  })
  const inFlight = useRef<AbortController | null>(null)

  const refresh = useCallback(async () => {
    inFlight.current?.abort()
    const controller = new AbortController()
    inFlight.current = controller

    const [translate, speech] = await Promise.all([
      isServiceOnline("translate", controller.signal),
      isServiceOnline("speech", controller.signal),
    ])
    if (controller.signal.aborted) return
    setHealth({
      translate: translate ? "online" : "offline",
      speech: speech ? "online" : "offline",
    })
  }, [])

  useEffect(() => {
    void refresh()
    const onFocus = () => void refresh()
    window.addEventListener("focus", onFocus)
    return () => {
      window.removeEventListener("focus", onFocus)
      inFlight.current?.abort()
    }
  }, [refresh])

  return { health, refresh }
}
