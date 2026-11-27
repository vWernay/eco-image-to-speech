/** biome-ignore-all lint/complexity/noStaticOnlyClass: This class only contains static methods and properties. Still a wip */
import { type ImageToTextPipeline, pipeline } from "@huggingface/transformers"

class ImageCaptioner {
  static captioner: ImageToTextPipeline | null = null

  static async getCaptioner() {
    if (!ImageCaptioner.captioner) {
      ImageCaptioner.captioner = await pipeline(
        "image-to-text",
        "Xenova/vit-gpt2-image-captioning",
        { dtype: "q8" },
      )
    }
    return ImageCaptioner.captioner
  }

  static async generateCaption(imgSrc: string) {
    return ImageCaptioner.getCaptioner().then((captioner) =>
      captioner(imgSrc, { do_sample: true }),
    )
  }
}

export { ImageCaptioner }
