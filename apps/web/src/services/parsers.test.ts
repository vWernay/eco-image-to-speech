import { describe, expect, it } from "vitest"
import { RequestError } from "../lib/http"
import { parseSpeech } from "./speech"
import { parseTranslation } from "./translation"

describe("parseTranslation", () => {
  it("returns the trimmed translation text", () => {
    expect(parseTranslation([{ translation_text: " um gato " }])).toBe(
      "um gato",
    )
  })

  it.each([
    ["not an array", { translation_text: "x" }],
    ["an empty array", []],
    ["a missing field", [{}]],
    ["a non-string field", [{ translation_text: 1 }]],
    ["a blank string", [{ translation_text: "  " }]],
  ])("rejects %s", (_, data) => {
    expect(() => parseTranslation(data)).toThrow(RequestError)
  })
})

describe("parseSpeech", () => {
  it("builds the audio URL from the service base", () => {
    expect(
      parseSpeech({ audio_path: "api/audio/3f2a-b1.wav" }, "/speech"),
    ).toBe("/speech/api/audio/3f2a-b1.wav")
  })

  it.each([
    ["an absolute URL", "https://evil.example/x.wav"],
    ["path traversal", "api/audio/../../secret.wav"],
    ["another extension", "api/audio/a.html"],
    ["a different folder", "static/a.wav"],
  ])("rejects %s", (_, audioPath) => {
    expect(() => parseSpeech({ audio_path: audioPath }, "/speech")).toThrow(
      RequestError,
    )
  })

  it("rejects a body without audio_path", () => {
    expect(() => parseSpeech(null, "/speech")).toThrow(RequestError)
  })
})
