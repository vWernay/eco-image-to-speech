import type { FastifyPluginCallbackZod } from "@fastify/type-provider-zod"
import { z } from "zod"
import { translate } from "../models/api.ts"

export const translateRoute: FastifyPluginCallbackZod = (app) => {
  app.post(
    "/translate",
    {
      schema: {
        summary: "Translate text to a target language",
        operationId: "translateText",
        tags: ["Translation"],
        body: z.object({
          text: z.string(),
          targetLanguage: z.string(),
        }),
        response: {
          200: z.array(
            z.object({
              translation_text: z.string(),
            }),
          ),
        },
      },
    },
    async (request, _reply) => {
      const { text, targetLanguage } = request.body
      return translate(text, targetLanguage)
    },
  )
}
