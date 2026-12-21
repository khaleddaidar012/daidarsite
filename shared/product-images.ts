export const DEFAULT_MAX_PRODUCT_IMAGES = 3
export const MAX_PRODUCT_IMAGE_LENGTH = 1_000_000

const ALLOWED_IMAGE_VALUE_PATTERN = /^(data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=\s]+|https:\/\/[^\s"'<>]+)$/

export function isValidProductImageValue(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > MAX_PRODUCT_IMAGE_LENGTH) return false
  if (/^data:image\/svg/i.test(trimmed)) return false
  if (!ALLOWED_IMAGE_VALUE_PATTERN.test(trimmed)) return false
  if (trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed)
      if (parsed.protocol !== 'https:' || !parsed.hostname) return false
    } catch {
      return false
    }
  }
  return true
}

export function resolveProductImages(row: {
  image_data?: string | null
  images_json?: string | null
  images?: unknown
}): string[] {
  if (Array.isArray(row.images)) {
    const clean = row.images.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).map((s) => s.trim())
    if (clean.length > 0) return clean
  }
  if (typeof row.images_json === 'string' && row.images_json.trim()) {
    try {
      const parsed = JSON.parse(row.images_json)
      if (Array.isArray(parsed)) {
        return parsed
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .map((s) => s.trim())
      }
    } catch {
      // Fallback to legacy image_data column
    }
  }
  if (typeof row.image_data === 'string' && row.image_data.trim()) {
    return [row.image_data.trim()]
  }
  return []
}

export type ParsedProductImagesResult =
  | { ok: true; provided: boolean; images: string[]; primaryImage: string; imagesJson: string | null }
  | { ok: false; status: number; error: string }

/**
 * Validates incoming product image fields (`images` array or legacy `image_data`).
 * - Enforces plan `maxImages` (default 3) strictly on the server.
 * - Supports 0..maxImages when explicit `images` array is provided.
 * - Preserves legacy `POST` requirement when only `image_data` is sent without `images`.
 */
export function parseProductImagesInput(
  body: Record<string, unknown>,
  maxImages = DEFAULT_MAX_PRODUCT_IMAGES,
  options: { isCreate: boolean }
): ParsedProductImagesResult {
  const safeMax = Math.max(1, Math.min(10, Math.floor(maxImages || DEFAULT_MAX_PRODUCT_IMAGES)))

  if (body.images !== undefined) {
    if (!Array.isArray(body.images)) {
      return { ok: false, status: 400, error: 'قائمة صور المنتج غير صالحة' }
    }
    if (body.images.length > safeMax) {
      return {
        ok: false,
        status: 400,
        error: `الحد الأقصى للصور هو ${safeMax} صور لكل منتج حسب الباقة.`,
      }
    }
    const cleanImages: string[] = []
    for (const item of body.images) {
      if (!isValidProductImageValue(item)) {
        return {
          ok: false,
          status: 400,
          error: 'إحدى صور المنتج غير صالحة أو يتجاوز حجمها الحد المسموح (PNG أو JPG أو WebP حتى ١ ميجابايت).',
        }
      }
      cleanImages.push(item.trim())
    }
    return {
      ok: true,
      provided: true,
      images: cleanImages,
      primaryImage: cleanImages[0] || '',
      imagesJson: JSON.stringify(cleanImages),
    }
  }

  // Legacy single-image compatibility path (`image_data` only)
  const rawImage = body.image_data
  if (options.isCreate) {
    if (!isValidProductImageValue(rawImage)) {
      return { ok: false, status: 400, error: 'راجع اسم المنتج والسعر والصورة (حتى ١ ميجابايت)' }
    }
    const clean = rawImage.trim()
    return {
      ok: true,
      provided: true,
      images: [clean],
      primaryImage: clean,
      imagesJson: JSON.stringify([clean]),
    }
  }

  // PUT without `images`
  if (rawImage === undefined || rawImage === null || rawImage === '') {
    return { ok: true, provided: false, images: [], primaryImage: '', imagesJson: null }
  }
  if (!isValidProductImageValue(rawImage)) {
    return { ok: false, status: 400, error: 'صورة المنتج غير صالحة أو يتجاوز حجمها الحد المسموح (١ ميجابايت).' }
  }
  const clean = rawImage.trim()
  return {
    ok: true,
    provided: true,
    images: [clean],
    primaryImage: clean,
    imagesJson: JSON.stringify([clean]),
  }
}
