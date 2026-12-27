import { json, type Database } from './store'

const limit = 900 * 1024
const path = '/api/social/images/'
const invalid = () => json({ error: 'استخدم صورة ثابتة صالحة فقط.' }, 422)

// Canvas exports a single baseline JPEG. Reject animation containers, extra frames,
// trailing files, oversized dimensions and unbounded metadata.
function dimensions(bytes: Uint8Array) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (bytes.length < 64 || v.getUint16(0) !== 0xffd8) return
  let w = 0,
    h = 0,
    quant = false,
    huffman = false
  for (let i = 2; i + 4 < bytes.length;) {
    if (bytes[i++] !== 255) return
    const type = bytes[i++],
      length = v.getUint16(i)
    if (length < 2 || i + length >= bytes.length) return
    if (type === 0xc0) {
      if (w || length !== 17 || bytes[i + 2] !== 8 || bytes[i + 7] !== 3) return
      h = v.getUint16(i + 3)
      w = v.getUint16(i + 5)
      if (!h || !w || Math.max(w, h) > 2048) return
    } else if (type === 0xdb) quant = true
    else if (type === 0xc4) huffman = true
    else if (type === 0xda) {
      if (
        !quant ||
        !huffman ||
        !w ||
        length !== 12 ||
        i + length + 2 >= bytes.length
      )
        return
      for (let j = i + length; j < bytes.length - 1; j++) {
        if (bytes[j] !== 255) continue
        const marker = bytes[++j]
        if (marker === 0xd9 && j === bytes.length - 1)
          return { width: w, height: h }
        if (marker !== 0 && !(marker >= 0xd0 && marker <= 0xd7)) return
      }
      return
    } else if (type === 0xe2) {
      // Browser canvas encoders may retain a single bounded ICC colour profile.
      if (length < 16 || length > 16384 ||
          new TextDecoder().decode(bytes.subarray(i+2,i+14)) !== 'ICC_PROFILE\0' ||
          bytes[i+14] !== 1 || bytes[i+15] !== 1) return
    } else if (type !== 0xdd && !(type === 0xe0 && length === 16)) return
    i += length
  }
}

export async function socialImage(
  request: Request,
  db: Database,
  owner: string,
) {
  const url = new URL(request.url)
  const headers = {
    'Content-Type': 'image/jpeg',
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Content-Security-Policy': "default-src 'none'; sandbox",
  }
  if (request.method === 'GET') {
    const row = await db
      .prepare('SELECT content FROM social_images WHERE owner_id=? AND url=?')
      .bind(owner, url.pathname)
      .first<{ content: ArrayBuffer | number[] }>()
    return row
      ? new Response(new Uint8Array(row.content), { headers })
      : json({ error: 'الصورة غير متاحة' }, 404)
  }
  if (request.method !== 'POST' || url.pathname !== '/api/social/images')
    return json({ error: 'طلب غير مدعوم' }, 405)
  if (request.headers.get('Content-Type') !== 'image/jpeg' || !request.body)
    return invalid()
  const reader = request.body.getReader(),
    buffer = new Uint8Array(limit)
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (size + value.length > limit) {
      await reader.cancel()
      return json({ error: 'الصورة كبيرة جدًا' }, 413)
    }
    buffer.set(value, size)
    size += value.length
  }
  const bytes = buffer.slice(0, size)
  const shape = dimensions(bytes)
  if (!shape) return invalid()
  const key = path + crypto.randomUUID() + '.jpg'
  await db
    .prepare(
      `DELETE FROM social_images WHERE owner_id=? AND created_at<? AND NOT EXISTS
 (SELECT 1 FROM social_posts WHERE owner_id=social_images.owner_id AND media_url=social_images.url)`,
    )
    .bind(owner, Date.now() - 86400000)
    .run()
  const added = (await db
    .prepare(
      `INSERT INTO social_images(owner_id,url,width,height,content,created_at)
 SELECT ?,?,?,?,?,? WHERE (SELECT COALESCE(SUM(length(content)),0) FROM social_images WHERE owner_id=?)+?<=?`,
    )
    .bind(
      owner,
      key,
      shape.width,
      shape.height,
      bytes.buffer,
      Date.now(),
      owner,
      size,
      50 * 1024 * 1024,
    )
    .run()) as { meta: { changes: number } }
  if (!added.meta.changes)
    return json({ error: 'مساحة الصور المتاحة ممتلئة' }, 409)
  return json({ url: key, ...shape }, 201)
}

export async function ownedImage(db: Database, owner: string, url: string) {
  if (!url) return null
  let parsed: URL
  try {
    parsed = new URL(url, 'https://localhost')
  } catch {
    return null
  }
  if (
    !decodeURIComponentSafe(parsed.pathname)
      .toLowerCase()
      .startsWith('/api/social/images')
  )
    return null
  const row = await db
    .prepare(
      'SELECT width,height FROM social_images WHERE owner_id=? AND url=?',
    )
    .bind(owner, url)
    .first<{ width: number; height: number }>()
  return row || false
}
function decodeURIComponentSafe(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}
