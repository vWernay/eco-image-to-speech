from .text_to_audio import TextToAudio

# Carregado uma vez na importação, não a cada requisição.
tts = TextToAudio()

def convert_text_to_audio(text):
  return tts.convert(text)