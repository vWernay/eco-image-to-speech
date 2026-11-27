from flask import Flask, request, send_from_directory
from flask_cors import CORS
from utils import save_audio
from models.api import convert_text_to_audio
from uuid import uuid4

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "http://localhost:5173"}})

@app.route("/api/health")
def health():
    return {"status": "ok"}

@app.route("/api/text-to-audio", methods=["POST"])
def text_to_audio():
    data = request.json
    text = data.get("text")

    audio, sample_rate = convert_text_to_audio(text)

    file_id = uuid4()
    audio_path = save_audio(audio, sample_rate, file_id)

    return {"audio_path": audio_path}

@app.route("/api/audio/<path:audio_file>")
def get_audio(audio_file):
    return send_from_directory("audio", audio_file)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001)