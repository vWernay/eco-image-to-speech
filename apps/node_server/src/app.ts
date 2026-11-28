import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "@fastify/type-provider-zod"
import Fastify, { type FastifyError } from "fastify"
import { env } from "./env.ts"
import { translateRoute } from "./routes/translate.ts"

export function buildApp() {
  const app = Fastify({
    logger: env.NODE_ENV !== "test",
    forceCloseConnections: true,
  }).withTypeProvider<ZodTypeProvider>()
  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)

  // Client errors keep their message; server errors are logged, not exposed.
  app.setErrorHandler<FastifyError>((error, request, reply) => {
    if (error.statusCode && error.statusCode < 500) {
      return reply.status(error.statusCode).send({ error: error.message })
    }
    request.log.error(error)
    return reply.status(500).send({ error: "Internal server error." })
  })

  app.get("/api/health", async () => {
    return { status: "ok" }
  })

  app.register(translateRoute, { prefix: "/api" })

  return app
}
