import { ImageCaptioner } from "./image-captioner"

async function generateCaption(imgSrc: string) {
  await ImageCaptioner.getCaptioner()
  return ImageCaptioner.generateCaption(imgSrc)
}

async function translateCaption(englishText: string, targetLanguage: string) {
  const response = await fetch("/api/translate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text: englishText, targetLanguage }),
  })
  const data = await response.json()
  return data[0].translation_text
}

async function convertToAudio(translatedText: string) {
  const response = await fetch("http://localhost:5001/api/text-to-audio", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text: translatedText }),
  })
  const data = await response.json()
  return data.audio_path
}

export { convertToAudio, generateCaption, translateCaption }
