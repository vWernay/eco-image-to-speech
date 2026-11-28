import assert from "node:assert/strict"
import { after, describe, it } from "node:test"

process.env.NODE_ENV = "test"
const { buildApp } = await import("./app.ts")

// These requests fail validation before reaching the model, so nothing is downloaded.
const app = buildApp()
after(() => app.close())

function postTranslate(body: unknown) {
  return app.inject({
    method: "POST",
    url: "/api/translate",
    payload: body as object,
  })
}

describe("GET /api/health", () => {
  it("returns ok", async () => {
    const response = await app.inject({ method: "GET", url: "/api/health" })
    assert.equal(response.statusCode, 200)
    assert.deepEqual(response.json(), { status: "ok" })
  })
})

describe("POST /api/translate validation", () => {
  const cases: Array<[string, unknown]> = [
    ["missing body", undefined],
    ["missing text", { targetLanguage: "por_Latn" }],
    ["blank text", { text: "   ", targetLanguage: "por_Latn" }],
    ["text too long", { text: "a".repeat(1001), targetLanguage: "por_Latn" }],
    [
      "malformed language code",
      { text: "a cat", targetLanguage: "portuguese" },
    ],
  ]

  for (const [name, body] of cases) {
    it(`rejects ${name} with 400`, async () => {
      const response = await postTranslate(body)
      assert.equal(response.statusCode, 400)
      assert.equal(typeof response.json().error, "string")
    })
  }
})
