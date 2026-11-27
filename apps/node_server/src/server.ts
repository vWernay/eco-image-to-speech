import { buildApp } from "./app.ts"
import { env } from "./env.ts"
import { Translator } from "./models/translator.ts"

Translator.getTranslator()

const app = buildApp()
app
  .listen({ port: env.PORT, host: "0.0.0.0" })
  .then(() => {
    console.log(`Server listening on port ${env.PORT}`)
  })
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
