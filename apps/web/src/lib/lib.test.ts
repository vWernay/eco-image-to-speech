import { describe, expect, it } from "vitest"
import {
  formatClock,
  formatDuration,
  formatMegabytes,
  sentenceCase,
} from "./format"
import {
  MAX_IMAGE_BYTES,
  parseImageUrl,
  urlLabel,
  validateImageFile,
} from "./image-input"

describe("parseImageUrl", () => {
  it("accepts http and https links", () => {
    const result = parseImageUrl("  https://example.com/cat.jpg ")
    expect(result.ok && result.value.href).toBe("https://example.com/cat.jpg")
    expect(parseImageUrl("http://localhost:8080/a.png").ok).toBe(true)
  })

  it.each([
    "",
    "   ",
    "gato.jpg",
    "javascript:alert(1)",
    "file:///C:/a.png",
    "data:image/png;base64,AA",
  ])("rejects %j", (raw) => {
    expect(parseImageUrl(raw).ok).toBe(false)
  })
})

describe("validateImageFile", () => {
  it("accepts an image within the size limit", () => {
    expect(validateImageFile({ type: "image/png", size: 1024 })).toBeNull()
  })

  it("rejects non-images and oversized files", () => {
    expect(
      validateImageFile({ type: "application/pdf", size: 10 }),
    ).not.toBeNull()
    expect(
      validateImageFile({ type: "image/jpeg", size: MAX_IMAGE_BYTES + 1 }),
    ).not.toBeNull()
  })
})

describe("urlLabel", () => {
  it("shows host without www and the file name", () => {
    expect(
      urlLabel(new URL("https://www.example.com/fotos/gato%20preto.jpg")),
    ).toBe("example.com · gato preto.jpg")
  })

  it("falls back to the host and survives bad escapes", () => {
    expect(urlLabel(new URL("https://example.com/"))).toBe("example.com")
    expect(urlLabel(new URL("https://example.com/%E0%A4%A"))).toBe(
      "example.com · %E0%A4%A",
    )
  })
})

describe("format", () => {
  it("formats durations, clocks and sizes in pt-BR", () => {
    expect(formatDuration(1234)).toBe("1,2 s")
    expect(formatDuration(-5)).toBe("0,0 s")
    expect(formatClock(75.4)).toBe("1:15")
    expect(formatClock(Number.NaN)).toBe("0:00")
    expect(formatMegabytes(52_428_800)).toBe("50 MB")
  })

  it("capitalizes the first letter only", () => {
    expect(sentenceCase(" a cat on a couch")).toBe("A cat on a couch")
    expect(sentenceCase("")).toBe("")
  })
})
