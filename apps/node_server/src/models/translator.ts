import type {
  TranslationOutput,
  TranslationPipeline,
} from "@huggingface/transformers"

const MODEL_NAME = "Xenova/nllb-200-distilled-600M"

// Cache the promise, not the result, so concurrent calls share one load.
let translator: Promise<TranslationPipeline> | null = null

export function getTranslator(): Promise<TranslationPipeline> {
  if (!translator) {
    translator = import("@huggingface/transformers").then(({ pipeline }) =>
      pipeline("translation", MODEL_NAME, { dtype: "q8" }),
    )
    translator.catch(() => {
      translator = null // allow a retry after a failed download
    })
  }
  return translator
}

export async function translate(
  text: string,
  targetLanguage: string,
): Promise<TranslationOutput> {
  const model = await getTranslator()
  return model(text, { src_lang: "eng_Latn", tgt_lang: targetLanguage })
}
