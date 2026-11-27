import { useState } from "react"
import { generateCaption, translateCaption } from "./models/api"

import "./App.css"

function App() {
  const [imgSrc, setImgSrc] = useState("")
  const [caption, setCaption] = useState("")
  const [translatedCaption, setTranslatedCaption] = useState("")

  async function addCaption() {
    setCaption("Gerando...")
    const result = await generateCaption(imgSrc)
    const caption = result[0].generated_text
    setCaption(caption)

    setTranslatedCaption("Gerando e traduzindo...")
    const translatedCaption = await translateCaption(caption, "por_Latn")
    setTranslatedCaption(translatedCaption)
  }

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
      </div>
    </>
  )
}

export default App
