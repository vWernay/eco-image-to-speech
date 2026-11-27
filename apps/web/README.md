# Eco (web)

Front-end do projeto. A pessoa envia uma imagem (link, arquivo, colar ou arrastar) e o app roda três etapas em sequência:

1. **Legenda em inglês**, gerada no navegador com `Xenova/vit-gpt2-image-captioning` (transformers.js, dentro de um Web Worker).
2. **Tradução para português**, pelo serviço Node (`apps/node_server`, `POST /api/translate`).
3. **Voz**, pelo serviço Python com Bark (`apps/python_server`, `POST /api/text-to-audio`).

Stack: React 19, Tailwind CSS 4, Vite 8, TypeScript, Vitest.

## Como rodar

```bash
pnpm install
pnpm dev:node_server     # tradução, porta 3000
pnpm dev:python_server   # voz, porta 5001
pnpm dev:web             # front, porta 5173
```

Em dev, o Vite faz proxy de `/api` para o Node e de `/speech` para o Python. O código usa só caminhos relativos e não precisa de CORS. Os destinos e as URLs vistas pelo navegador podem ser trocados por variáveis de ambiente (veja [.env.example](.env.example)).

Na primeira legenda, o navegador baixa o modelo de visão (~237 MB) e o guarda no cache. Depois disso, ele só é carregado do cache.

## Scripts

| Comando                       | O que faz                            |
| ----------------------------- | ------------------------------------ |
| `pnpm --filter web dev`       | servidor de desenvolvimento          |
| `pnpm --filter web build`     | typecheck e build de produção        |
| `pnpm --filter web typecheck` | só o typecheck                       |
| `pnpm --filter web test`      | testes (Vitest)                      |
| `pnpm lint` (na raiz)         | Biome: lint e formatação do monorepo |

## Estrutura

```
src/
  app/App.tsx                 layout e composição da tela
  components/                 UI (composer, log, item, progresso, player, sidebar…)
  features/captioner/         worker do modelo de visão e cliente que conversa com ele
  features/pipeline/          tipos, reducer puro das execuções e hook que orquestra as etapas
  services/                   chamadas HTTP aos serviços, validação das respostas, health check
  lib/                        utilitários sem React (http, formatação, validação de entrada)
  config/env.ts               leitura das variáveis VITE_*
  styles/index.css            tokens do tema (@theme) e efeitos que utilitários não cobrem
```

## Decisões de arquitetura

**Modelo de visão num Web Worker.** A inferência ONNX bloqueava a thread principal: a tela congelava durante a legenda. No worker, a UI continua respondendo, as animações rodam e o transformers.js sai do bundle principal (vai para um chunk só do worker). O worker guarda a _promise_ do pipeline, não o resultado, então duas chamadas simultâneas não baixam o modelo duas vezes. As inferências rodam em fila, uma por vez.

**Proxy no mesmo origin em vez de URL absoluta.** A versão anterior chamava `http://localhost:5001` direto do código. Com o proxy, não há endereço fixo no código nem CORS em dev, e o endereço de produção vem de `VITE_SPEECH_BASE_URL` e `VITE_TRANSLATE_BASE_URL`.

**Reducer puro + hook orquestrador.** O estado das execuções (`runs-reducer.ts`) é uma função pura, testada sem React. O hook `use-pipeline.ts` cuida só dos efeitos: chamar as etapas, cancelar com `AbortController` e retomar a partir da etapa que falhou, sem refazer as anteriores. Não usamos biblioteca de estado: o estado é local a uma tela.

**Respostas validadas na fronteira.** Toda resposta HTTP passa por um parser que confere o formato antes de chegar à UI. O caminho do áudio só é aceito no formato que o serviço gera (`api/audio/<id>.wav`). Isso barra URL absoluta e `..`. Os parsers são escritos à mão, sem zod, porque são dois formatos pequenos e não justificam uma dependência no bundle.

**Erros com causa e ação.** `RequestError` distingue rede, timeout, HTTP e resposta inválida. A UI transforma isso numa mensagem que diz qual serviço falhou e qual comando o sobe.

**Tailwind para layout, CSS para efeitos.** Cores, fontes e curvas de animação são tokens no `@theme`, usados como utilitários (`text-fg/64`, `animate-land`). O que utilitário não expressa bem fica em `index.css`: `@property` animável (`--busy`, `--beam-angle`), o anel cônico do composer, o grão, a view transition e a mola amostrada em `linear()`.

**Testes na lógica pura.** O Vitest cobre o reducer, os parsers de resposta, a validação de entrada e a formatação. Não há testes de componente nem E2E (veja os limites abaixo).

## O que é garantido e o que não é

**Cobre:**

- Cancelar aborta as requisições em andamento e descarta o resultado do modelo de visão. Um resultado que chegue depois de "Parar" não avança o pipeline.
- Enter não envia outra imagem enquanto uma está em processamento.
- Uma falha numa etapa preserva o que as anteriores produziram, e "Tentar de novo" retoma dali.
- `prefers-reduced-motion` desliga animações, shimmer, o anel do composer e a view transition. O texto aparece inteiro.
- Layout verificado em 1440 px e 375 px, sem rolagem horizontal.

**Não cobre:**

- **Cancelamento no servidor.** Parar fecha a conexão, mas o Bark continua gerando o áudio no Python até terminar. O mesmo vale para uma inferência que já começou no worker: ela termina e o resultado é descartado.
- **Imagens por link de qualquer site.** O navegador baixa a imagem; se o site não permitir CORS, a legenda falha (a mensagem sugere enviar o arquivo).
- **Histórico persistente.** As execuções ficam só em memória. Recarregar a página apaga tudo.
- **Outros idiomas.** O destino é fixo em português, porque a voz do Bark é um preset `pt`.
- **Deploy do front.** Não há configuração de produção para o web: o Dockerfile cobre só o Node. Quem servir o build precisa configurar os headers de segurança (CSP, HSTS, `X-Content-Type-Options`) e, se não houver proxy, o CORS do serviço Python, que hoje só libera `localhost:5173`.
- **Testes de interface automatizados.** A verificação visual e de fluxo foi manual, com Chrome headless. Componentes e fluxo E2E não têm testes automatizados.
- **Auditoria com leitor de tela.** A tela tem labels, `role="log"`, `aria-busy` durante o processamento e botões reais, mas não foi testada com NVDA, JAWS ou VoiceOver.
- **Navegadores antigos.** Sem suporte a View Transitions, `@property` ou `linear()`, a tela funciona, mas sem a animação correspondente.
