import type { FastifyPluginCallbackZod } from "@fastify/type-provider-zod"
import { z } from "zod"
import { translate } from "../models/api.ts"

export const translateRoute: FastifyPluginCallbackZod = (app) => {
  app.post(
    "/translate",
    {
      schema: {
        summary: "Translate English text to a target language",
        operationId: "translateText",
        tags: ["Translation"],
        body: z.object({
          text: z.string().trim().min(1).max(1000),
          // NLLB language code, e.g. "por_Latn" or "zho_Hans".
          targetLanguage: z.string().regex(/^[a-z]{3}_[A-Z][a-z]{3}$/),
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
    async (request) => {
      const { text, targetLanguage } = request.body
      return translate(text, targetLanguage)
    },
  )
}
