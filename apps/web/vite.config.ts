/// <reference types="vitest/config" />
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv } from "vite"

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "")
  const translateTarget = env.DEV_TRANSLATE_TARGET ?? "http://localhost:3000"
  const speechTarget = env.DEV_SPEECH_TARGET ?? "http://localhost:5001"

  return {
    plugins: [react(), tailwindcss()],
    worker: { format: "es" },
    // transformers.js is only imported by the worker, which Vite doesn't scan on
    // startup; without this, first use re-optimizes deps and reloads the page.
    optimizeDeps: { include: ["@huggingface/transformers"] },
    server: {
      // Both back-ends share Vite's origin in dev: no absolute URLs, no CORS.
      proxy: {
        "/api": translateTarget,
        "/speech": {
          target: speechTarget,
          rewrite: (path) => path.replace(/^\/speech/, ""),
        },
      },
    },
    test: {
      environment: "node",
      include: ["src/**/*.test.ts"],
    },
  }
})
