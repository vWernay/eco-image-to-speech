export const MAX_IMAGE_BYTES = 10 * 1024 * 1024

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export function parseImageUrl(raw: string): Parsed<URL> {
  const value = raw.trim()
  if (!value)
    return {
      ok: false,
      error: "Cole o link de uma imagem ou anexe um arquivo.",
    }

  let url: URL
  try {
    url = new URL(value)
  } catch {
    return {
      ok: false,
      error:
        "Isso não parece um link. Cole um endereço que comece com https://",
    }
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return { ok: false, error: "Use um link http:// ou https://." }
  }
  return { ok: true, value: url }
}

export function validateImageFile(file: {
  type: string
  size: number
}): string | null {
  if (!file.type.startsWith("image/")) return "Esse arquivo não é uma imagem."
  if (file.size > MAX_IMAGE_BYTES)
    return "A imagem passa de 10 MB. Escolha uma menor."
  return null
}

/** Rótulo curto da origem: "https://www.example.com/fotos/gato.jpg" → "example.com · gato.jpg" */
export function urlLabel(url: URL): string {
  const host = url.hostname.replace(/^www\./, "")
  const last = url.pathname.split("/").filter(Boolean).at(-1) ?? ""
  let file = last
  try {
    file = decodeURIComponent(last)
  } catch {
    // "%E0%A4%A" e afins: mantém o trecho como veio.
  }
  return file ? `${host} · ${file}` : host
}
