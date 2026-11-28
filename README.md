# Public AI models: browser, Node and Python

A course project about running public AI models from [Hugging Face](https://huggingface.co) in three different environments. Each environment is one case, and the three are chained into a small app called **Eco**: you send an image, get a caption, read it in Portuguese and hear it spoken.

> **This is a study project, not production software.** It exists to show that these models can run in each environment. It skips much of what a real product would need (see [What this is not](#what-this-is-not)).

## Preview

![Eco after processing an image of two cats: English caption, Portuguese translation, audio player and actions](.github/assets/preview-result.webp)

<p align="center">
  <img src=".github/assets/preview-home.webp" alt="Home screen with the image link field and three sample images" width="72%">
  <img src=".github/assets/preview-mobile.webp" alt="The same result on a 390 px wide phone screen" width="21%">
</p>

Real screenshots with all three services running; the captions are what the model actually produced.

## The three cases

| Case                         | Where it runs                       | Model                                                                                         | Library                | Task                             |
| ---------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------- | -------------------------------- |
| [Web](apps/web)              | In the browser, inside a Web Worker | [`Xenova/vit-gpt2-image-captioning`](https://huggingface.co/Xenova/vit-gpt2-image-captioning) | transformers.js        | Image → English caption          |
| [Node](apps/node_server)     | Node.js server (Fastify)            | [`Xenova/nllb-200-distilled-600M`](https://huggingface.co/Xenova/nllb-200-distilled-600M)     | transformers.js        | English → Portuguese translation |
| [Python](apps/python_server) | Python server (Flask)               | [`suno/bark-small`](https://huggingface.co/suno/bark-small)                                   | transformers + PyTorch | Portuguese text → speech         |

```
image ──▶ [browser] caption ──▶ [Node] translation ──▶ [Python] speech ──▶ audio player
```

All models run on the CPU of whoever runs the project. Nothing is sent to a paid API.

## Running it

Requirements: Node.js 26, pnpm 12, Python 3.13 and [uv](https://docs.astral.sh/uv/).

```bash
pnpm install

# one terminal per service
pnpm dev:node_server     # translation, port 3000
pnpm dev:python_server   # speech, port 5001
pnpm dev:web             # web app, http://localhost:5173
```

The first run downloads several GB of model weights (the vision model to the browser cache, the others to local caches). Startup and the first requests are slow; speech generation took about a minute per sentence on the CPU it was tested on.

## Repository layout

```
apps/
  web/            React + Tailwind front-end; runs the vision model in the browser
  node_server/    Fastify translation service
  python_server/  Flask speech service
Dockerfile        builds the Node service only
```

Each app has its own README with setup details and known limits; the web one also records its architecture decisions.

| Root script                                              | What it does                                   |
| -------------------------------------------------------- | ---------------------------------------------- |
| `pnpm dev:web` / `dev:node_server` / `dev:python_server` | run one service in dev mode                    |
| `pnpm build`                                             | build the JavaScript apps                      |
| `pnpm lint` / `lint:fix`                                 | Biome lint and format check for the whole repo |

## What this is not

The code has validation, error handling and some tests, but it is not built or hardened for real users:

- **No deployment setup.** There is a Dockerfile for the Node service only; the web app and the Python service run only as local dev servers (Flask's dev server included).
- **No security layer.** No authentication, rate limiting or security headers. CORS on the Python service allows `localhost:5173` only.
- **No persistence.** History lives in browser memory; generated audio files pile up on disk until deleted by hand.
- **Slow and resource-heavy.** CPU inference, multi-GB downloads, and every service loads its model into memory.
- **Limited tests.** Unit tests cover the web app's logic and the Node service's validation. There are no Python tests and no end-to-end tests.
- **Models used as-is.** Captions are often wrong and translations imperfect; the models are small, quantized versions chosen to run on ordinary hardware. Check each model's license on its Hugging Face page before reusing it: some are not licensed for commercial use.
