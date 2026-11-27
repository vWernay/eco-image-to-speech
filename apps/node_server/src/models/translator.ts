/** biome-ignore-all lint/complexity/noStaticOnlyClass: This class only contains static methods and properties for translation purposes */
import type {
  TranslationOutput,
  TranslationPipeline,
} from "@huggingface/transformers"

class Translator {
  static translator: TranslationPipeline | null = null

  static async getTranslator() {
    if (!Translator.translator) {
      const { pipeline } = await import("@huggingface/transformers")
      Translator.translator = await pipeline(
        "translation",
        "Xenova/nllb-200-distilled-600M",
        { dtype: "q8" },
      )
    }
    return Translator.translator
  }

  static async translate(
    text: string,
    targetLanguage: string,
  ): Promise<TranslationOutput> {
    return Translator.getTranslator().then((t) =>
      t(text, {
        src_lang: "eng_Latn",
        tgt_lang: targetLanguage,
      }),
    )
  }
}

export { Translator }
