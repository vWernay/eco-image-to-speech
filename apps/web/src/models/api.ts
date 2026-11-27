import { ImageCaptioner } from "./image-captioner"

async function generateCaption(imgSrc: string) {
  await ImageCaptioner.getCaptioner()
  return ImageCaptioner.generateCaption(imgSrc)
}

export { generateCaption }
