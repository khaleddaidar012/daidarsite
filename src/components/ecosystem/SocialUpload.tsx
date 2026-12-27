import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Loader2 } from 'lucide-react'

async function normalize(file: File) {
  if (
    file.size > 10 * 1024 * 1024 ||
    !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)
  )
    throw Error()
  const data = new Uint8Array(await file.arrayBuffer())
  const ascii = (start: number, end: number) =>
    String.fromCharCode(...data.subarray(start, end))
  const v = new DataView(data.buffer)
  if (file.type === 'image/png') {
    if (v.getUint32(0) !== 0x89504e47) throw Error()
    for (let i = 8; i + 8 <= data.length; i += 12 + v.getUint32(i))
      if (ascii(i + 4, i + 8) === 'acTL') throw Error()
  } else if (file.type === 'image/webp') {
    if (ascii(0, 4) !== 'RIFF' || ascii(8, 12) !== 'WEBP') throw Error()
    for (let i = 12; i + 8 <= data.length;) {
      const type = ascii(i, i + 4),
        len = v.getUint32(i + 4, true)
      if (
        type === 'ANIM' ||
        type === 'ANMF' ||
        (type === 'VP8X' && data[i + 8] & 2)
      )
        throw Error()
      i += 8 + len + (len % 2)
    }
  } else if (v.getUint16(0) !== 0xffd8) throw Error()
  const image = await createImageBitmap(file)
  try {
    if (image.width * image.height > 40000000) throw Error()
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) throw Error()
    for (const max of [2048, 1600, 1200, 900]) {
      const scale = Math.min(1, max / Math.max(image.width, image.height))
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.87),
      )
      if (blob && blob.size <= 900 * 1024) return blob
    }
    throw Error()
  } finally {
    image.close()
  }
}

export function SocialUpload({
  ar,
  disabled,
  onChange,
  onBusy,
}: {
  ar: boolean
  disabled: boolean
  onChange: (url: string, w: string, h: string) => void
  onBusy: (busy: boolean) => void
}) {
  const file = useRef<HTMLInputElement>(null)
  const request = useRef<AbortController | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  useEffect(
    () => () => {
      request.current?.abort()
      onBusy(false)
    },
    [onBusy],
  )
  async function upload(input: File) {
    if (request.current) return
    const controller = new AbortController()
    request.current = controller
    setLoading(true)
    onBusy(true)
    setError('')
    let valid = false
    try {
      const body = await normalize(input)
      valid = true
      const result = await fetch('/api/social/images', {
        method: 'POST',
        headers: { 'Content-Type': 'image/jpeg' },
        body,
        signal: controller.signal,
      })
      if (!result.ok) throw Error()
      const image = await result.json()
      if (!controller.signal.aborted)
        onChange(image.url, String(image.width), String(image.height))
    } catch {
      if (!controller.signal.aborted)
        setError(
          valid
            ? ar
              ? 'فشل الرفع، أعد المحاولة.'
              : 'Upload failed. Try again.'
            : ar
              ? 'اختر صورة JPG أو PNG أو WebP ثابتة بحد أقصى 10 ميجابايت.'
              : 'Choose a still JPG, PNG or WebP up to 10 MB.',
        )
    } finally {
      request.current = null
      if (!controller.signal.aborted) {
        onBusy(false)
        setLoading(false)
      }
    }
  }
  return (
    <div className="space-y-2">
      <input
        ref={file}
        type="file"
        hidden
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (f) void upload(f)
        }}
      />
      <button
        id="social-image"
        type="button"
        disabled={disabled || loading}
        onClick={() => file.current?.click()}
        className="flex w-full flex-wrap items-center justify-center gap-2 rounded-xl border border-dashed border-cyan-500 bg-cyan-50 p-4 text-sm font-bold text-cyan-950 dark:bg-cyan-950 dark:text-cyan-100"
      >
        {loading ? (
          <Loader2 className="animate-spin" size={18} />
        ) : (
          <ImagePlus size={18} />
        )}
        {loading
          ? ar
            ? 'جارٍ الرفع…'
            : 'Uploading…'
          : ar
            ? 'اختر صورة من جهازك'
            : 'Choose a device image'}
        <span dir="ltr" className="text-xs font-normal">
          JPG · PNG · WebP ≤ 10 MB
        </span>
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}
