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
    // O transformers.js só é importado pelo worker, que o Vite não varre na
    // subida. Sem isto, o primeiro uso reotimiza as deps e recarrega a página
    // no meio da execução.
    optimizeDeps: { include: ["@huggingface/transformers"] },
    server: {
      // Em dev os dois back-ends ficam atrás do mesmo origin do Vite:
      // nada de URL absoluta no código e nada de CORS para configurar.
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
