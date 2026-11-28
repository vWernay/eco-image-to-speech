# node_server

Fastify service that translates English text with [NLLB-200](https://huggingface.co/Xenova/nllb-200-distilled-600M) (`Xenova/nllb-200-distilled-600M`, quantized to q8) through transformers.js. The web app calls it to translate the image caption.

## Running

From the repo root:

```bash
pnpm dev:node_server
```

The model starts loading as soon as the server boots, and the log prints `Translation model loaded` when it's ready. The first run downloads it to `node_modules/@huggingface/transformers/.cache` (or the `/models` volume in Docker). Requests that arrive before that wait for the load to finish.

Configuration comes from `.env` (see [.env.example](.env.example)): `PORT` (default `3000`) and `NODE_ENV`.

## Scripts

| Command          | What it does                        |
| ---------------- | ----------------------------------- |
| `pnpm dev`       | run with watch mode                 |
| `pnpm build`     | compile to `dist/` (tests excluded) |
| `pnpm start`     | run the compiled build              |
| `pnpm typecheck` | typecheck, tests included           |
| `pnpm test`      | tests with `node:test`              |

## Endpoints

| Method | Path             | Description                                                                                                                 |
| ------ | ---------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/health`    | `{"status": "ok"}`                                                                                                          |
| `POST` | `/api/translate` | Body `{"text": "...", "targetLanguage": "por_Latn"}`. `text` is 1–1000 characters. Returns `[{"translation_text": "..."}]`. |

`targetLanguage` is an NLLB code (`por_Latn`, `spa_Latn`, `zho_Hans`…). Errors return `{"error": "..."}`: `400` for an invalid body, `500` for anything else (details go to the log only).

## Limits

- The source language is fixed to English.
- Only the format of `targetLanguage` is validated. A well-formed code that NLLB doesn't know returns `500`.
- `/api/health` answers before the model finishes loading; it says the server is up, not that translation is ready.
- Tests cover health and validation only; they don't load the model.
