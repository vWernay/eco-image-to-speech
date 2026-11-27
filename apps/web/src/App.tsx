import { useEffect, useRef, useState } from "react"
import { convertToAudio, generateCaption, translateCaption } from "./models/api"

import "./App.css"

function App() {
  const [imgSrc, setImgSrc] = useState("")
  const [caption, setCaption] = useState("")
  const [translatedCaption, setTranslatedCaption] = useState("")
  const [audioSrc, setAudioSrc] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement>(null)

  async function addCaption() {
    setCaption("Gerando...")
    const result = await generateCaption(imgSrc)
    const caption = result[0].generated_text
    setCaption(caption)

    setTranslatedCaption("Gerando e traduzindo...")
    const translatedCaption = await translateCaption(caption, "por_Latn")
    setTranslatedCaption(translatedCaption)

    const audioEndpoint = await convertToAudio(translatedCaption)
    const audioUrl = `http://localhost:5001/${audioEndpoint}`
    setAudioSrc(audioUrl)
  }

  useEffect(() => {
    if (audioRef.current && audioSrc) {
      audioRef.current.pause()
      audioRef.current.load()
      audioRef.current.play()
    }
  }, [audioSrc])

  return (
    <>
      <h1 className="text-4xl font-bold">Gerador de Legendas</h1>
      <div className="flex space-x-2">
        <input
          className="border p-2"
          type="text"
          value={imgSrc}
          onChange={(e) => setImgSrc(e.target.value)}
        />
        <button
          className="bg-blue-500 text-white p-2"
          type="button"
          onClick={addCaption}
        >
          Gerar
        </button>
      </div>
      <div className="flex space-x-2">
        <img
          src={imgSrc}
          height="200"
          width="200"
          alt="Generated caption"
          className="border"
        />
        <span className="text-lg font-medium">{caption}</span>
        <span className="text-lg font-medium">{translatedCaption}</span>
        {/** biome-ignore lint/a11y/useMediaCaption: Audio element does not have a caption rn */}
        <audio controls ref={audioRef}>
          <source src={audioSrc} type="audio/wav"></source>
        </audio>
      </div>
    </>
  )
}

export default App
