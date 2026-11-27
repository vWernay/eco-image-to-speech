import { RequestError } from "../../lib/http"
import { TARGET_LANGUAGE } from "../../services/translation"
import type { StageId } from "./types"

export const STAGE_COPY: Record<StageId, { title: string; running: string }> = {
  caption: {
    title: "Descrever a imagem",
    running: "Descrevendo a imagem no seu navegador",
  },
  translate: {
    title: `Traduzir para ${TARGET_LANGUAGE.label}`,
    running: `Traduzindo a legenda para ${TARGET_LANGUAGE.label}`,
  },
  speech: {
    title: "Gerar a voz",
    running: "Gerando a voz. Em CPU isso leva de segundos a um minuto",
  },
}

const SERVICE: Partial<
  Record<StageId, { name: string; command: string; limit: string }>
> = {
  translate: {
    name: "O serviço de tradução",
    command: "pnpm dev:node_server",
    limit: "1 minuto",
  },
  speech: {
    name: "O serviço de voz",
    command: "pnpm dev:python_server",
    limit: "3 minutos",
  },
}

/** Mensagem para quem está usando: o que deu errado e o que fazer. */
export function stageErrorMessage(stage: StageId, error: unknown): string {
  const service = SERVICE[stage]
  if (!service || !(error instanceof RequestError)) {
    return error instanceof Error
      ? error.message
      : "Algo deu errado nesta etapa."
  }

  switch (error.kind) {
    case "network":
      return `${service.name} não respondeu. Confira se ele está rodando (${service.command}).`
    case "timeout":
      return `${service.name} passou de ${service.limit} sem responder.`
    case "http":
      return error.status !== undefined && error.status >= 500
        ? `${service.name} falhou (erro ${error.status}). Confira se ele está rodando (${service.command}).`
        : `${service.name} recusou o pedido (erro ${error.status}).`
    case "invalid-response":
      return error.message
  }
}
