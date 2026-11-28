from uuid import uuid4

from flask import Flask, request, send_from_directory
from flask_cors import CORS

from models.api import convert_text_to_audio
from utils import AUDIO_DIR, save_audio

# Bark generates about 13 seconds of audio per call; longer text gets cut off.
MAX_TEXT_LENGTH = 300

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "http://localhost:5173"}})


@app.route("/api/health")
def health():
    return {"status": "ok"}


@app.route("/api/text-to-audio", methods=["POST"])
def text_to_audio():
    data = request.get_json(silent=True)
    text = data.get("text") if isinstance(data, dict) else None

    if not isinstance(text, str) or not text.strip():
        return {"error": "Field 'text' must be a non-empty string."}, 400
    if len(text) > MAX_TEXT_LENGTH:
        return {"error": f"Field 'text' must have at most {MAX_TEXT_LENGTH} characters."}, 400

    try:
        audio, sample_rate = convert_text_to_audio(text.strip())
        audio_path = save_audio(audio, sample_rate, uuid4())
    except Exception:
        app.logger.exception("Failed to generate audio")
        return {"error": "Failed to generate audio."}, 500

    return {"audio_path": audio_path}


@app.route("/api/audio/<path:audio_file>")
def get_audio(audio_file):
    return send_from_directory(AUDIO_DIR, audio_file)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001)
