from pathlib import Path

import numpy as np
from scipy.io import wavfile

# Absolute path, so it works no matter which folder the server starts from.
AUDIO_DIR = Path(__file__).resolve().parent.parent / "audio"


def save_audio(audio, sample_rate, file_id):
    samples = audio.cpu().numpy().squeeze()

    # Bark can go slightly past [-1, 1]; scale it down so playback doesn't distort.
    peak = np.abs(samples).max()
    if peak > 1:
        samples = samples / peak

    filename = f"{file_id}.wav"
    AUDIO_DIR.mkdir(exist_ok=True)
    wavfile.write(AUDIO_DIR / filename, sample_rate, samples)
    return f"api/audio/{filename}"
