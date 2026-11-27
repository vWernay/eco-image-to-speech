from .text_to_audio import TextToAudio

# Loaded once at import time, not on every request.
tts = TextToAudio()


def convert_text_to_audio(text):
    return tts.convert(text)
