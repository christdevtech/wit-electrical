import { readFile } from 'node:fs/promises'
import type { Config } from 'payload'

type Bytes = Buffer | Uint8Array | string
type Resize = {
  width?: number
  height?: number
  fit?: string
  withoutEnlargement?: boolean
  position?: string
}
type Crop = { left: number; top: number; width: number; height: number }
type ImageResult = {
  data: Buffer
  info: { width: number; height: number; size: number; format: string }
}

const formats: Record<string, ImageOutputOptions['format']> = {
  avif: 'image/avif',
  gif: 'image/gif',
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  tiff: 'image/png',
}

function stream(bytes: Uint8Array) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes)
      controller.close()
    },
  })
}

async function imageInfo(images: ImagesBinding, bytes: Uint8Array) {
  const info = await images.info(stream(bytes))
  if (!('width' in info) || !info.width || !info.height)
    throw new Error('Image dimensions are unavailable')
  return { width: info.width, height: info.height, format: info.format.replace(/^image\//, '') }
}

// Payload owns focal-point positioning, variant names, and storage. The binding supplies
// the subset of Sharp's pipeline that Payload uses to produce the resulting bytes.
function imagePipeline(
  getImages: () => ImagesBinding,
  source: Promise<Buffer>,
  sourceInfo: () => Promise<Awaited<ReturnType<typeof imageInfo>>>,
  animated: boolean,
) {
  let input = source
  let operations: ImageTransform[] = []
  let format: ImageOutputOptions['format'] | undefined
  let quality: number | undefined
  let cached: Promise<ImageResult> | undefined

  const pipeline = {
    clone: () => imagePipeline(getImages, source, sourceInfo, animated),
    metadata: sourceInfo,
    // Images automatically handles EXIF rotation when transforming the input.
    rotate: () => pipeline,
    resize({ width, height, fit, withoutEnlargement, position }: Resize) {
      if (width || height) {
        const resize: ImageTransform = { width, height }
        if (withoutEnlargement) resize.fit = 'scale-down'
        else if (!width || !height || fit === 'inside' || fit === 'contain') resize.fit = 'contain'
        else resize.fit = 'cover'
        if (position && ['left', 'right', 'top', 'bottom', 'center'].includes(position)) {
          resize.gravity = position as ImageTransform['gravity']
        }
        operations.push(resize)
        cached = undefined
      }
      return pipeline
    },
    extract(crop: Crop) {
      // Payload measures a resized frame before selecting its focal rectangle. Keep those
      // coordinates relative to that frame because Images applies trimming before resizing.
      if (cached) {
        input = cached.then((result) => result.data)
        operations = []
      }
      operations.push({ trim: crop })
      cached = undefined
      return pipeline
    },
    toFormat(nextFormat: string, options?: { quality?: number }) {
      format = formats[nextFormat]
      if (!format) throw new Error(`Unsupported output image format ${nextFormat}`)
      quality = options?.quality
      cached = undefined
      return pipeline
    },
    trim() {
      operations.push({ trim: 'border' })
      cached = undefined
      return pipeline
    },
    toBuffer(options?: { resolveWithObject?: boolean }) {
      if (!cached) {
        const bytes = input
        const transforms = [...operations]
        const requestedFormat = format
        const requestedQuality = quality
        cached = (async () => {
          let data = await bytes
          const images = getImages()
          let info = bytes === source ? await sourceInfo() : await imageInfo(images, data)
          if (transforms.length || requestedFormat) {
            const output = requestedFormat || formats[info.format]
            if (!output) throw new Error(`Unsupported input image format ${info.format}`)
            let image = images.input(stream(data))
            for (const transform of transforms) image = image.transform(transform)
            const processed = await image.output({
              format: output,
              quality: requestedQuality,
              anim: animated,
            })
            data = Buffer.from(await processed.response().arrayBuffer())
            info = await imageInfo(images, data)
          }
          return { data, info: { ...info, size: data.length } }
        })()
      }
      return options?.resolveWithObject ? cached : cached.then((result) => result.data)
    },
  }

  return pipeline
}

export function createCloudflareImageProcessor(
  getImages: () => ImagesBinding,
): NonNullable<Config['sharp']> {
  function create(input: Bytes, options?: { animated?: boolean }) {
    const source = typeof input === 'string' ? readFile(input) : Promise.resolve(Buffer.from(input))
    let metadata: Promise<Awaited<ReturnType<typeof imageInfo>>> | undefined
    const sourceInfo = () => (metadata ??= source.then((bytes) => imageInfo(getImages(), bytes)))
    return imagePipeline(getImages, source, sourceInfo, options?.animated ?? false)
  }
  // Payload types the entire Sharp module even though its upload path uses the methods above.
  return create as unknown as NonNullable<Config['sharp']>
}
