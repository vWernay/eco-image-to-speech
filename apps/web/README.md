# Eco (web)

Front-end of the project. The user sends an image (link, file, paste or drag and drop) and the app runs three stages in sequence:

1. **English caption**, generated in the browser with `Xenova/vit-gpt2-image-captioning` (transformers.js, inside a Web Worker).
2. **Portuguese translation**, by the Node service (`apps/node_server`, `POST /api/translate`).
3. **Speech**, by the Python service with Bark (`apps/python_server`, `POST /api/text-to-audio`).

Stack: React 19, Tailwind CSS 4, Vite 8, TypeScript, Vitest. The UI copy is in Brazilian Portuguese.

## Running

```bash
pnpm install
pnpm dev:node_server     # translation, port 3000
pnpm dev:python_server   # speech, port 5001
pnpm dev:web             # front-end, port 5173
```

In dev, Vite proxies `/api` to Node and `/speech` to Python. The code only uses relative paths and needs no CORS. Proxy targets and browser-facing URLs can be changed through environment variables (see [.env.example](.env.example)).

The first caption downloads the vision model (~237 MB) and stores it in the browser cache. After that it loads from the cache.

## Scripts

| Command                       | What it does                                 |
| ----------------------------- | -------------------------------------------- |
| `pnpm --filter web dev`       | development server                           |
| `pnpm --filter web build`     | typecheck and production build               |
| `pnpm --filter web typecheck` | typecheck only                               |
| `pnpm --filter web test`      | tests (Vitest)                               |
| `pnpm lint` (repo root)       | Biome lint and format check for the monorepo |

## Structure

```
src/
  app/App.tsx                 screen layout and composition
  components/                 UI (composer, log, run item, progress, player, sidebar…)
  features/captioner/         vision model worker and the client that talks to it
  features/pipeline/          types, pure reducer for runs, and the hook that orchestrates stages
  services/                   HTTP calls to the services, response validation, health check
  lib/                        React-free utilities (http, formatting, input validation)
  config/env.ts               reads the VITE_* variables
  styles/index.css            theme tokens (@theme) and effects utilities can't express
```

## Architecture decisions

**Vision model in a Web Worker.** ONNX inference blocked the main thread and froze the UI during captioning. In the worker, the UI stays responsive, animations keep running, and transformers.js leaves the main bundle (it ships in a worker-only chunk). The worker caches the pipeline _promise_, not its result, so concurrent calls don't download the model twice. Inferences run in a queue, one at a time.

**Same-origin proxy instead of absolute URLs.** The previous version called `http://localhost:5001` from the code. With the proxy there is no hardcoded address and no CORS in dev; production addresses come from `VITE_SPEECH_BASE_URL` and `VITE_TRANSLATE_BASE_URL`.

**Pure reducer plus an orchestrating hook.** Run state (`runs-reducer.ts`) is a pure function, tested without React. The `use-pipeline.ts` hook only handles effects: calling the stages, cancelling with `AbortController`, and resuming from the failed stage without redoing earlier ones. There is no state library: the state is local to one screen.

**Responses validated at the boundary.** Every HTTP response goes through a parser that checks its shape before it reaches the UI. The audio path is only accepted in the format the service generates (`api/audio/<id>.wav`), which rejects absolute URLs and `..`. The parsers are handwritten instead of using zod: two small shapes don't justify a bundle dependency.

**Errors with a cause and an action.** `RequestError` distinguishes network, timeout, HTTP and invalid-response failures. The UI turns that into a message naming the failed service and the command that starts it.

**Tailwind for layout, CSS for effects.** Colors, fonts and easing curves are `@theme` tokens used as utilities (`text-fg/64`, `animate-land`). Whatever utilities don't express well lives in `index.css`: animatable `@property` values (`--busy`, `--beam-angle`), the composer's conic ring, the grain, the view transition, and the spring sampled into `linear()`.

**Tests on pure logic.** Vitest covers the reducer, response parsers, input validation and formatting. There are no component or E2E tests (see the limits below).

## Guarantees and limits

**Covered:**

- Stopping aborts in-flight requests and discards the vision model's result. A result that arrives after "Stop" does not advance the pipeline.
- Enter does not submit another image while one is being processed.
- A failure in one stage keeps what earlier stages produced, and "Try again" resumes from there.
- `prefers-reduced-motion` disables animations, the shimmer, the composer ring and the view transition. Text appears whole.
- Layout checked at 1440 px and 375 px, with no horizontal scroll.

**Not covered:**

- **Server-side cancellation.** Stopping closes the connection, but Bark keeps generating the audio in Python until it finishes. The same applies to an inference already running in the worker: it completes and its result is discarded.
- **Image links from any site.** The browser downloads the image; if the host doesn't allow CORS, captioning fails (the message suggests uploading the file instead).
- **Persistent history.** Runs live in memory only. Reloading the page clears them.
- **Other languages.** The target is fixed to Portuguese because the Bark voice is a `pt` preset.
- **Front-end deployment.** There is no production setup for the web app: the Dockerfile only covers Node. Whoever serves the build must configure security headers (CSP, HSTS, `X-Content-Type-Options`) and, without a proxy, CORS on the Python service, which currently only allows `localhost:5173`.
- **Automated UI tests.** Visual and flow checks were manual, with headless Chrome. Components and the end-to-end flow have no automated tests.
- **Screen reader audit.** The screen has labels, `role="log"`, `aria-busy` while processing and real buttons, but it was not tested with NVDA, JAWS or VoiceOver.
- **Older browsers.** Without View Transitions, `@property` or `linear()` support, the app works but without the matching animation.
