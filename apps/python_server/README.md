# python_server

Flask service that turns text into speech with [Bark](https://huggingface.co/suno/bark-small) (`suno/bark-small`, Portuguese voice preset). The web app calls it after translating the caption.

## Running

Requires [uv](https://docs.astral.sh/uv/). From the repo root:

```bash
pnpm dev:python_server
```

Or from this folder:

```bash
uv run flask --app main run --debug --no-reload --port 5001
```

The first start downloads the model and voice presets to the Hugging Face cache (a few GB). The server only starts listening after the model has loaded.

`--no-reload` is intentional: Flask's reloader runs the app in a second process, which loads Bark twice. That doubles memory use and crashed the server on Windows with exit code `-1073741819` (access violation). Restart the server by hand after editing the code.

## Endpoints

| Method | Path                  | Description                                                                                |
| ------ | --------------------- | ------------------------------------------------------------------------------------------ |
| `GET`  | `/api/health`         | `{"status": "ok"}`                                                                         |
| `POST` | `/api/text-to-audio`  | Body `{"text": "..."}` (1–300 characters). Returns `{"audio_path": "api/audio/<id>.wav"}`. |
| `GET`  | `/api/audio/<id>.wav` | The generated WAV file.                                                                    |

Errors return `{"error": "..."}` with status `400` (invalid text) or `500` (generation failed).

## Limits

- Runs on CPU: each request takes from a few seconds to about a minute.
- Bark generates about 13 seconds of audio per call; longer text gets cut off.
- Generated files stay in `audio/` until deleted by hand.
