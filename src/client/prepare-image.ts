/**
 * Browser-side slot upload: knock out a black matte and encode WebP under the
 * slot byte cap so replacements land instead of failing at the file-size check.
 */

/** Outcome of {@link prepareSlotImage}. */
export type PrepareImageResult =
  | { uri: string }
  | { error: 'invalid-image' | 'image-too-large' }

const BLACK = 20
const QUALITIES = [0.84, 0.72, 0.58, 0.44]
const SCALES = [1, 0.75, 0.55, 0.4]

/**
 * Treat near-black pixels as transparent. RGB cutouts from a black sheet
 * otherwise draw as an opaque slab over the palace.
 * @param pixels - `ImageData.data` RGBA buffer, mutated in place.
 * @param threshold - max channel treated as matte.
 */
export function knockoutNearBlack(pixels: Uint8ClampedArray, threshold = BLACK): void {
  const fade = threshold + 16
  for (let i = 0; i < pixels.length; i += 4) {
    const lum = Math.max(pixels[i]!, pixels[i + 1]!, pixels[i + 2]!)
    if (lum <= threshold) {
      pixels[i + 3] = 0
      continue
    }
    if (lum < fade) {
      const alpha = Math.round(((lum - threshold) / 16) * 255)
      const current = pixels[i + 3]!
      pixels[i + 3] = alpha < current ? alpha : current
    }
  }
}

/**
 * True when the image is a cutout on a black sheet (border is nearly black).
 * Palace photos stay untouched.
 * @param data - sampled bitmap.
 * @returns whether {@link knockoutNearBlack} should run.
 */
export function hasBlackMatte(data: ImageData): boolean {
  const { width, height, data: pixels } = data
  if (width < 4 || height < 4) return false
  let dark = 0
  let total = 0
  const sample = (x: number, y: number): void => {
    const i = (y * width + x) * 4
    const lum = Math.max(pixels[i]!, pixels[i + 1]!, pixels[i + 2]!)
    total += 1
    if (lum <= BLACK) dark += 1
  }
  for (let x = 0; x < width; x += 2) {
    sample(x, 0)
    sample(x, height - 1)
  }
  for (let y = 1; y < height - 1; y += 2) {
    sample(0, y)
    sample(width - 1, y)
  }
  return total > 0 && dark / total >= 0.8
}

function blobToDataUri(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

function canvasFromImageData(data: ImageData): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = data.width
  canvas.height = data.height
  const ctx = canvas.getContext('2d')
  if (ctx === null) throw new Error('canvas')
  ctx.putImageData(data, 0, 0)
  return canvas
}

function scaleImageData(data: ImageData, scale: number): ImageData {
  if (scale === 1) return data
  const width = Math.max(1, Math.round(data.width * scale))
  const height = Math.max(1, Math.round(data.height * scale))
  const src = canvasFromImageData(data)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (ctx === null) throw new Error('canvas')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(src, 0, 0, width, height)
  return ctx.getImageData(0, 0, width, height)
}

function encodeCanvas(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise(resolve => {
    canvas.toBlob(blob => resolve(blob), type, quality)
  })
}

/**
 * Encode `data` as a data URI at or under `maxBytes`.
 * @param data - RGBA bitmap, already matted if needed.
 * @param maxBytes - slot cap.
 * @returns a `data:image/...` URI, or `undefined` when every attempt exceeds the cap.
 */
async function encodeUnderCap(data: ImageData, maxBytes: number): Promise<string | undefined> {
  for (const scale of SCALES) {
    const frame = scaleImageData(data, scale)
    const canvas = canvasFromImageData(frame)
    for (const quality of QUALITIES) {
      const webp = await encodeCanvas(canvas, 'image/webp', quality)
      if (webp !== null && webp.size <= maxBytes) return blobToDataUri(webp)
    }
    const png = await encodeCanvas(canvas, 'image/png', 1)
    if (png !== null && png.size <= maxBytes) return blobToDataUri(png)
  }
  return undefined
}

/**
 * Read a user file into a slot-sized data URI. Black-sheet cutouts lose the matte.
 * @param file - image chosen in the settings file input.
 * @param maxBytes - the slot's `maxBytes`.
 * @returns a data URI, or an error code the settings page already localizes.
 */
export async function prepareSlotImage(file: File, maxBytes: number): Promise<PrepareImageResult> {
  if (!file.type.startsWith('image/')) return { error: 'invalid-image' }
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    return { error: 'invalid-image' }
  }
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const ctx = canvas.getContext('2d')
  if (ctx === null) {
    bitmap.close()
    return { error: 'invalid-image' }
  }
  ctx.drawImage(bitmap, 0, 0)
  bitmap.close()
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
  if (hasBlackMatte(data)) knockoutNearBlack(data.data)
  try {
    const uri = await encodeUnderCap(data, maxBytes)
    if (uri === undefined) return { error: 'image-too-large' }
    return { uri }
  } catch {
    return { error: 'invalid-image' }
  }
}
