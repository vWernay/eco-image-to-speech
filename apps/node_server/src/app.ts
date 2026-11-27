import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "@fastify/type-provider-zod"
import Fastify from "fastify"
import { env } from "./env.ts"

import { translateRoute } from "./routes/translate.ts"

export function buildApp() {
  const app = Fastify({
    logger: env.NODE_ENV !== "test",
    forceCloseConnections: true,
  }).withTypeProvider<ZodTypeProvider>()
  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)

  app.get("/api/health", async () => {
    return { status: "ok" }
  })

  app.register(translateRoute, { prefix: "/api" })

  return app
}
