import { Translator } from "./translator.ts"

function translate(text: string, targetLanguage: string) {
  return Translator.translate(text, targetLanguage)
}

export { translate }
