import JsBarcode from 'jsbarcode'

export type LabelItem = {
  variant: string
  name: string
  label: string
  barcode: string | null
  price: number
}
export type Paper = {
  width: number
  height: number
  sheet: boolean
  price: boolean
  store: boolean
}
export const presets = [
  [30, 20],
  [40, 25],
  [50, 30],
  [58, 40],
  [70, 40],
  [100, 50],
]
export const maxCopies = 500
export const validSize = (p: Paper) =>
  Number.isInteger(p.width) &&
  Number.isInteger(p.height) &&
  p.width >= 25 &&
  p.width <= 100 &&
  p.height >= 20 &&
  p.height <= 80
export function layout(p: Paper) {
  const columns = p.sheet ? Math.floor(202 / (p.width + 2)) : 1
  const rows = p.sheet ? Math.floor(288 / (p.height + 2)) : 1
  return { columns, perPage: columns * rows }
}
// Use whole dots at 8 dots/mm, with at least 10 blank modules on either side.
export function encode(code: string | null, width: number) {
  if (!code) return { issue: 'missing' } as const
  if (!/^[ -~]+$/.test(code)) return { issue: 'unsupported' } as const
  try {
    const out: { encodings?: { data: string }[] } = {}
    JsBarcode(out, code, { format: 'CODE128', displayValue: false })
    const bits = out.encodings?.map((e) => e.data).join('')
    if (!bits || !/^[01]+$/.test(bits)) return { issue: 'unsupported' } as const
    const moduleWidth = Math.min(
      5,
      Math.floor(((width - 2) * 8) / (bits.length + 20)),
    )
    if (moduleWidth < 2) return { issue: 'wide' } as const
    return { bits, moduleWidth, issue: null } as const
  } catch {
    return { issue: 'unsupported' } as const
  }
}
const ns = 'http://www.w3.org/2000/svg'
function svgTag(name: string, attrs: Record<string, string | number>) {
  const node = document.createElementNS(ns, name)
  for (const [key, value] of Object.entries(attrs))
    node.setAttribute(key, String(value))
  return node
}
// The preview and the print job use exactly the same vector artwork.
export function labelSVG(
  p: Paper,
  item: LabelItem,
  shop: string,
  currency: string,
) {
  const bars = encode(item.barcode, p.width)
  if (bars.issue || !validSize(p)) throw Error('invalid label')
  const { bits, moduleWidth } = bars
  const w = p.width * 8,
    h = p.height * 8
  const svg = svgTag('svg', {
    viewBox: '0 0 ' + w + ' ' + h,
    width: '100%',
    height: '100%',
    role: 'img',
    'aria-label': [item.name, item.label, item.barcode]
      .filter(Boolean)
      .join(' '),
  })
  svg.appendChild(
    svgTag('rect', { x: 0, y: 0, width: w, height: h, fill: 'white' }),
  )
  const ctx = document.createElement('canvas').getContext('2d')!
  function text(
    raw: string,
    y: number,
    preferred: number,
    bold = false,
    clip = false,
  ) {
    let size = preferred
    let str =
      clip && raw.length > 140 ? raw.slice(0, 70) + '…' + raw.slice(-70) : raw
    const weight = bold ? 'bold' : 'normal'
    const measure = () => {
      ctx.font = weight + ' ' + size + 'px Arial'
      return ctx.measureText(str).width
    }
    while (measure() > w - 22 && size > 17) size--
    if (clip && measure() > w - 22) {
      const chars = Array.from(str)
      while (chars.length && measure() > w - 22) {
        chars.splice(Math.floor(chars.length / 2), 1)
        str =
          chars.slice(0, Math.ceil(chars.length / 2)).join('') +
          '…' +
          chars.slice(Math.ceil(chars.length / 2)).join('')
      }
    }
    const node = svgTag('text', {
      x: w / 2,
      y,
      'text-anchor': 'middle',
      fill: 'black',
      'font-family': 'Arial, sans-serif',
      'font-size': size,
      'font-weight': weight,
      direction: 'ltr',
    })
    if (measure() > w - 22) {
      node.setAttribute('textLength', String(w - 22))
      node.setAttribute('lengthAdjust', 'spacingAndGlyphs')
    }
    node.textContent = str
    svg.appendChild(node)
  }
  const scale = Math.min(h / 240, w / 400, 1.2)
  const font = Math.max(18, Math.round(25 * scale))
  let y = 7
  if (p.store && shop) {
    text(shop, y + font, font, false, true)
    y += font + 6
  }
  text(
    [item.name, item.label].filter(Boolean).join(' · '),
    y + font,
    font,
    true,
    true,
  )
  y += font + 10
  const footer = p.price ? font + 9 : 0
  const bottom = h - footer - font - 9
  const start = Math.floor((w - bits.length * moduleWidth) / 2)
  let path = ''
  for (const run of bits.matchAll(/1+/g)) {
    const x = start + run.index! * moduleWidth
    path +=
      'M' +
      x +
      ' ' +
      y +
      'h' +
      run[0].length * moduleWidth +
      'V' +
      bottom +
      'H' +
      x +
      'Z'
  }
  svg.appendChild(
    svgTag('path', { d: path, fill: '#000', 'shape-rendering': 'crispEdges' }),
  )
  text(item.barcode!, h - footer - 7, font)
  if (p.price)
    text((item.price / 100).toFixed(2) + ' ' + currency, h - 9, font + 2, true)
  return svg
}
export function printLabels(
  p: Paper,
  list: { item: LabelItem; copies: number }[],
  shop: string,
  currency: string,
) {
  const { columns, perPage } = layout(p)
  const frame = document.createElement('iframe')
  frame.title = 'D_hub · Barcode labels'
  frame.style.cssText =
    'position:fixed;left:-12000px;top:0;width:900px;height:1200px;border:0'
  document.body.appendChild(frame)
  try {
    const doc = frame.contentDocument!,
      win = frame.contentWindow!
    const pageSize = p.sheet ? 'A4 portrait' : p.width + 'mm ' + p.height + 'mm'
    const style = doc.createElement('style')
    style.textContent =
      '@page{margin:0;size:' +
      pageSize +
      '}html,body{margin:0;padding:0}section{display:grid;grid-template-columns:repeat(' +
      columns +
      ',' +
      p.width +
      'mm);grid-auto-rows:' +
      p.height +
      'mm;gap:2mm;justify-content:center;' +
      (p.sheet ? 'padding-top:5mm;' : '') +
      '}section+section{break-before:page}svg{display:block;' +
      (p.sheet ? 'outline:.15mm dashed #bbb;' : '') +
      '}'
    doc.head.appendChild(style)
    let page: HTMLElement | undefined,
      count = 0
    for (const { item, copies } of list) {
      const svg = labelSVG(p, item, shop, currency)
      for (let n = 0; n < copies; n++) {
        if (!page || count % perPage === 0) {
          page = doc.createElement('section')
          doc.body.appendChild(page)
        }
        page.appendChild(svg.cloneNode(true))
        count++
      }
    }
    if (!count || count > maxCopies) throw Error('invalid copies')
    win.onafterprint = () => setTimeout(() => frame.remove(), 1000)
    win.focus()
    win.print()
    setTimeout(() => frame.remove(), 120000)
  } catch (e) {
    frame.remove()
    throw e
  }
}
