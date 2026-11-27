from transformers import AutoProcessor, BarkModel

MODEL_NAME = "suno/bark-small"
VOICE_PRESET = "v2/pt_speaker_8"


class TextToAudio:
    def __init__(self):
        self.processor = AutoProcessor.from_pretrained(MODEL_NAME)
        self.model = BarkModel.from_pretrained(MODEL_NAME)
        self.sample_rate = self.model.generation_config.sample_rate

    def convert(self, text):
        inputs = self.processor(text, voice_preset=VOICE_PRESET)
        audio = self.model.generate(**inputs)
        return audio, self.sample_rate
