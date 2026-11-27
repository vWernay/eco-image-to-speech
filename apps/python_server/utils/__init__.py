import os

from scipy.io import wavfile

def save_audio(audio, sample_rate, file_id):
  filename = f"{file_id}.wav"
  audio = audio.numpy().squeeze()
  os.makedirs("audio", exist_ok=True)
  wavfile.write(f"audio/{filename}", sample_rate, audio)
  return f"api/audio/{filename}"