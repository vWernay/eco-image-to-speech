import { z } from "zod"

const schema = z.object({
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  WEB_DIST_DIR: z.string().optional(),
})

export const env = schema.parse(process.env)
