function withoutTrailingSlash(value: string) {
  return value.replace(/\/+$/, "")
}

export const env = {
  translateBaseUrl: withoutTrailingSlash(
    import.meta.env.VITE_TRANSLATE_BASE_URL ?? "",
  ),
  speechBaseUrl: withoutTrailingSlash(
    import.meta.env.VITE_SPEECH_BASE_URL ?? "/speech",
  ),
} as const
