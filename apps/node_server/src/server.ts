import { buildApp } from "./app.ts"
import { env } from "./env.ts"
import { getTranslator } from "./models/translator.ts"

const app = buildApp()

// Start loading the model now so the first request doesn't pay for it.
getTranslator()
  .then(() => app.log.info("Translation model loaded"))
  .catch((err) => app.log.error(err, "Failed to load the translation model"))

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, async () => {
    app.log.info(`${signal} received, shutting down`)
    await app.close()
    process.exit(0)
  })
}

app.listen({ port: env.PORT, host: "0.0.0.0" }).catch((err) => {
  app.log.error(err)
  process.exit(1)
})
