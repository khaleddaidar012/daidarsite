'use client'

import { useState } from 'react'
import { Check, Copy, Download, Plus, Printer, Trash2 } from 'lucide-react'
import type { Locale } from '@/types'
import { WhatsAppLinkTool } from './WhatsAppLinkTool'

const fmt = (n: number, isAr: boolean) =>
  new Intl.NumberFormat(isAr ? 'ar-EG' : 'en-EG', { maximumFractionDigits: 2 }).format(n)

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function printCleanHtml(html: string) {
  const iframe = document.createElement('iframe')
  iframe.setAttribute('aria-hidden', 'true')
  iframe.style.position = 'fixed'
  iframe.style.right = '0'
  iframe.style.bottom = '0'
  iframe.style.width = '0'
  iframe.style.height = '0'
  iframe.style.border = '0'
  iframe.style.opacity = '0'
  iframe.style.pointerEvents = 'none'
  document.body.appendChild(iframe)

  const doc = iframe.contentDocument || iframe.contentWindow?.document
  if (!doc || !iframe.contentWindow) {
    iframe.remove()
    window.print()
    return
  }

  doc.open()
  doc.write(html)
  doc.close()

  let cleaned = false
  const cleanup = () => {
    if (cleaned) return
    cleaned = true
    setTimeout(() => iframe.remove(), 500)
  }

  iframe.contentWindow.onafterprint = cleanup
  setTimeout(() => {
    try {
      iframe.contentWindow?.focus()
      iframe.contentWindow?.print()
    } finally {
      setTimeout(cleanup, 60000)
    }
  }, 200)
}

export function QrCodeTool({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const [content, setContent] = useState('https://daidarsoluations.com')
  const [size, setSize] = useState('300')

  const trimmed = content.trim()
  const qrPng = trimmed
    ? `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=12&format=png&data=${encodeURIComponent(trimmed)}`
    : ''
  const qrSvg = trimmed
    ? `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=12&format=svg&data=${encodeURIComponent(trimmed)}`
    : ''

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
      <div className="md:col-span-7 space-y-4">
        <label className="block">
          <span className="block text-sm font-bold text-[#071B33] dark:text-slate-100 mb-1.5">
            {isAr ? 'الرابط أو النص أو رابط الواتساب' : 'URL, WhatsApp Link, or Text'}
          </span>
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            dir="ltr"
            placeholder="https://daidarsoluations.com"
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-4 py-3 text-sm font-mono text-[#071B33] dark:text-white focus:border-[#0099DC] focus:outline-none"
          />
        </label>

        <div>
          <span className="block text-sm font-bold text-[#071B33] dark:text-slate-100 mb-1.5">
            {isAr ? 'دقة الصورة:' : 'Image Size:'}
          </span>
          <div className="flex flex-wrap gap-2">
            {(['200', '300', '500'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSize(s)}
                className={`rounded-xl border px-4 py-2 text-xs font-bold ${
                  size === s ? 'bg-[#0099DC] text-white border-[#0099DC]' : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                {s}×{s} px
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          {qrPng && (
            <a
              href={qrPng}
              data-tool-event="use" download="daidar-qr.png"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0099DC] hover:bg-[#0086c4] px-5 py-2.5 text-sm font-extrabold text-white"
            >
              <Download size={16} />
              <span>{isAr ? 'تحميل PNG' : 'Download PNG'}</span>
            </a>
          )}
          {qrSvg && (
            <a
              href={qrSvg}
              data-tool-event="use" download="daidar-qr.svg"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-sm font-bold text-[#071B33] dark:text-white hover:border-[#0099DC]"
            >
              <Download size={16} />
              <span>{isAr ? 'تحميل SVG للطباعة' : 'Download Print SVG'}</span>
            </a>
          )}
        </div>
      </div>

      <div className="md:col-span-5 flex flex-col items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#09182e] p-6">
        {qrPng ? (
          <img
            src={qrPng}
            alt={isAr ? 'معاينة رمز QR Code' : 'QR Code Preview'}
            width={220}
            height={220}
            className="rounded-xl bg-white p-3 shadow-sm"
          />
        ) : (
          <div className="h-[220px] w-[220px] grid place-items-center text-xs text-slate-400">
            {isAr ? 'أدخل رابطًا للمعاينة' : 'Enter content to preview'}
          </div>
        )}
      </div>
    </div>
  )
}

interface LineItem {
  id: number
  desc: string
  qty: number
  price: number
}

export function DocumentGeneratorTool({
  locale,
  kind,
}: {
  locale: Locale
  kind: 'invoice' | 'quotation'
}) {
  const isAr = locale === 'ar'
  const isQuote = kind === 'quotation'
  const [seller, setSeller] = useState(isAr ? 'اسم متجرك أو شركتك' : 'Your Business Name')
  const [client, setClient] = useState(isAr ? 'اسم العميل' : 'Client Name')
  const [docNo, setDocNo] = useState(isQuote ? 'QT-2026-001' : 'INV-2026-001')
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0])
  const [validDays, setValidDays] = useState('14')
  const [discount, setDiscount] = useState('0')
  const [taxPct, setTaxPct] = useState('0')
  const [notes, setNotes] = useState(
    isQuote
      ? isAr
        ? 'الأسعار سارية خلال مدة صلاحية عرض السعر. التنفيذ يبدأ بعد التعميد.'
        : 'Prices valid through the quotation validity period.'
      : isAr
        ? 'شكرًا لتعاملكم معنا.'
        : 'Thank you for your business.'
  )
  const [items, setItems] = useState<LineItem[]>([
    { id: 1, desc: isAr ? 'المنتج أو الخدمة الأولى' : 'First product or service', qty: 1, price: 500 },
  ])

  const subtotal = items.reduce((s, i) => s + Math.max(0, i.qty) * Math.max(0, i.price), 0)
  const discVal = Math.min(subtotal, Math.max(0, Number(discount) || 0))
  const afterDisc = subtotal - discVal
  const taxVal = (afterDisc * Math.max(0, Number(taxPct) || 0)) / 100
  const grandTotal = afterDisc + taxVal
  const cur = isAr ? 'ج.م' : 'EGP'

  const updateItem = (id: number, patch: Partial<LineItem>) =>
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, ...patch } : x)))

  const addItem = () =>
    setItems((prev) => [...prev, { id: Date.now(), desc: '', qty: 1, price: 0 }])

  const removeItem = (id: number) =>
    setItems((prev) => (prev.length > 1 ? prev.filter((x) => x.id !== id) : prev))

  const handlePrintDocument = () => {
    const dir = isAr ? 'rtl' : 'ltr'
    const docTitle = isQuote ? (isAr ? 'عرض سعر' : 'QUOTATION') : isAr ? 'فاتورة بيع' : 'INVOICE'
    const rowsHtml = items
      .map(
        (item, idx) => `
          <tr>
            <td class="num">${idx + 1}</td>
            <td class="desc">${escapeHtml(item.desc || '—')}</td>
            <td class="center">${item.qty}</td>
            <td class="end">${escapeHtml(fmt(item.price, isAr))} ${escapeHtml(cur)}</td>
            <td class="end strong">${escapeHtml(fmt(Math.max(0, item.qty) * Math.max(0, item.price), isAr))} ${escapeHtml(cur)}</td>
          </tr>
        `
      )
      .join('')

    const html = `<!DOCTYPE html>
<html lang="${isAr ? 'ar' : 'en'}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(docTitle)} - ${escapeHtml(docNo)}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body { margin: 0; padding: 0; background: #ffffff; color: #081525; font-family: "Cairo", "Segoe UI", Tahoma, Arial, sans-serif; }
    .sheet { min-height: 265mm; display: flex; flex-direction: column; justify-content: space-between; }
    .accent-bar { height: 6px; border-radius: 999px; background: linear-gradient(90deg, #081525 0%, #0088c2 65%, #08bde1 100%); margin-bottom: 22px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; padding-bottom: 18px; border-bottom: 1.5px solid #dfe7ed; }
    .seller-name { font-size: 24px; font-weight: 800; color: #081525; margin: 0 0 8px; }
    .meta-line { font-size: 13px; color: #475569; margin: 3px 0; }
    .meta-line strong { color: #081525; }
    .doc-box { text-align: ${isAr ? 'left' : 'right'}; }
    .doc-badge { display: inline-block; background: #081525; color: #ffffff; font-size: 14px; font-weight: 800; padding: 6px 14px; border-radius: 8px; letter-spacing: 0.4px; }
    .doc-meta { margin-top: 8px; font-size: 12.5px; color: #475569; line-height: 1.7; }
    .doc-meta .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 700; color: #081525; }
    table { width: 100%; border-collapse: collapse; margin-top: 22px; font-size: 13px; }
    thead th { background: #081525; color: #ffffff; font-weight: 700; padding: 10px 12px; text-align: start; }
    thead th:first-child { border-radius: ${isAr ? '0 8px 8px 0' : '8px 0 0 8px'}; width: 42px; text-align: center; }
    thead th:last-child { border-radius: ${isAr ? '8px 0 0 8px' : '0 8px 8px 0'}; }
    thead th.center, tbody td.center { text-align: center; }
    thead th.end, tbody td.end { text-align: ${isAr ? 'left' : 'right'}; white-space: nowrap; }
    tbody td { padding: 11px 12px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    tbody tr:nth-child(even) td { background: #f8fafc; }
    tbody td.num { text-align: center; color: #64748b; font-weight: 700; }
    tbody td.desc { font-weight: 600; color: #081525; }
    tbody td.strong { font-weight: 800; color: #081525; }
    .summary-wrap { display: flex; justify-content: flex-end; margin-top: 22px; }
    .summary { width: 290px; border: 1.5px solid #dfe7ed; border-radius: 12px; padding: 14px 16px; background: #f8fafc; }
    .sum-row { display: flex; justify-content: space-between; font-size: 13px; color: #334155; padding: 5px 0; }
    .sum-row.discount { color: #e11d48; }
    .sum-total { display: flex; justify-content: space-between; align-items: center; margin-top: 10px; padding-top: 10px; border-top: 1.5px solid #cbd5e1; font-size: 16px; font-weight: 900; color: #081525; }
    .sum-total .amount { color: #0088c2; }
    .notes { margin-top: 24px; padding: 12px 14px; border-radius: 10px; border: 1px solid #e2e8f0; background: #ffffff; font-size: 12.5px; color: #475569; line-height: 1.7; }
    .notes-label { font-weight: 800; color: #081525; margin-bottom: 4px; }
    .powered { margin-top: 28px; padding-top: 12px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 11px; font-weight: 600; color: #94a3b8; letter-spacing: 0.3px; direction: ltr; }
  </style>
</head>
<body>
  <div class="sheet">
    <div>
      <div class="accent-bar"></div>
      <div class="header">
        <div>
          <h1 class="seller-name">${escapeHtml(seller || '—')}</h1>
          <div class="meta-line">${isAr ? 'موجّهة إلى:' : 'Billed To:'} <strong>${escapeHtml(client || '—')}</strong></div>
        </div>
        <div class="doc-box">
          <div class="doc-badge">${escapeHtml(docTitle)}</div>
          <div class="doc-meta">
            <div>${isAr ? 'الرقم:' : 'No:'} <span class="mono">${escapeHtml(docNo || '—')}</span></div>
            <div>${isAr ? 'التاريخ:' : 'Date:'} <span class="mono">${escapeHtml(date || '—')}</span></div>
            ${isQuote ? `<div>${isAr ? `صالح لمدة ${escapeHtml(validDays)} يومًا` : `Valid for ${escapeHtml(validDays)} days`}</div>` : ''}
          </div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>${isAr ? 'البند' : 'Description'}</th>
            <th class="center">${isAr ? 'الكمية' : 'Qty'}</th>
            <th class="end">${isAr ? 'سعر الوحدة' : 'Unit Price'}</th>
            <th class="end">${isAr ? 'الإجمالي' : 'Total'}</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>

      <div class="summary-wrap">
        <div class="summary">
          <div class="sum-row"><span>${isAr ? 'المجموع الفرعي' : 'Subtotal'}</span><strong>${escapeHtml(fmt(subtotal, isAr))} ${escapeHtml(cur)}</strong></div>
          ${discVal > 0 ? `<div class="sum-row discount"><span>${isAr ? 'الخصم' : 'Discount'}</span><strong>-${escapeHtml(fmt(discVal, isAr))} ${escapeHtml(cur)}</strong></div>` : ''}
          ${taxVal > 0 ? `<div class="sum-row"><span>${isAr ? `الضريبة (${escapeHtml(taxPct)}%)` : `Tax (${escapeHtml(taxPct)}%)`}</span><strong>${escapeHtml(fmt(taxVal, isAr))} ${escapeHtml(cur)}</strong></div>` : ''}
          <div class="sum-total">
            <span>${isAr ? 'الإجمالي النهائي' : 'Grand Total'}</span>
            <span class="amount">${escapeHtml(fmt(grandTotal, isAr))} ${escapeHtml(cur)}</span>
          </div>
        </div>
      </div>

      ${notes.trim() ? `<div class="notes"><div class="notes-label">${isAr ? 'ملاحظات' : 'Notes'}</div><div>${escapeHtml(notes)}</div></div>` : ''}
    </div>

    <div class="powered">Powered by daidarsoluations</div>
  </div>
</body>
</html>`

    printCleanHtml(html)
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 print:hidden">
        <label className="block">
          <span className="block text-xs font-bold mb-1">{isAr ? 'اسم شركتك / محلك' : 'Your Business'}</span>
          <input value={seller} onChange={(e) => setSeller(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-3 py-2 text-sm" />
        </label>
        <label className="block">
          <span className="block text-xs font-bold mb-1">{isAr ? 'اسم العميل' : 'Client Name'}</span>
          <input value={client} onChange={(e) => setClient(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-3 py-2 text-sm" />
        </label>
        <label className="block">
          <span className="block text-xs font-bold mb-1">{isAr ? 'رقم المستند' : 'Document #'}</span>
          <input value={docNo} onChange={(e) => setDocNo(e.target.value)} dir="ltr" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-3 py-2 text-sm font-mono" />
        </label>
        <label className="block">
          <span className="block text-xs font-bold mb-1">{isAr ? 'التاريخ' : 'Date'}</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-3 py-2 text-sm" />
        </label>
      </div>

      <div className="space-y-2.5 print:hidden">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold">{isAr ? 'البنود:' : 'Line Items:'}</span>
          <button type="button" onClick={addItem} className="inline-flex items-center gap-1 rounded-lg bg-[#0099DC]/10 px-3 py-1.5 text-xs font-extrabold text-[#0099DC]">
            <Plus size={14} /> {isAr ? 'إضافة بند' : 'Add Item'}
          </button>
        </div>
        {items.map((item) => (
          <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
            <input
              value={item.desc}
              onChange={(e) => updateItem(item.id, { desc: e.target.value })}
              placeholder={isAr ? 'وصف البند' : 'Description'}
              className="col-span-6 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-3 py-2 text-sm"
            />
            <input
              type="number"
              min="1"
              value={item.qty}
              onChange={(e) => updateItem(item.id, { qty: Number(e.target.value) || 0 })}
              className="col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-2 py-2 text-sm text-center"
            />
            <input
              type="number"
              min="0"
              value={item.price}
              onChange={(e) => updateItem(item.id, { price: Number(e.target.value) || 0 })}
              className="col-span-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-2 py-2 text-sm"
            />
            <button type="button" onClick={() => removeItem(item.id)} aria-label="Remove" className="col-span-1 grid place-items-center text-rose-500 hover:text-rose-600">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 print:hidden">
        <label className="block">
          <span className="block text-xs font-bold mb-1">{isAr ? 'خصم (ج.م)' : 'Discount (EGP)'}</span>
          <input type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-3 py-2 text-sm" />
        </label>
        <label className="block">
          <span className="block text-xs font-bold mb-1">{isAr ? 'ضريبة (%)' : 'Tax (%)'}</span>
          <input type="number" min="0" value={taxPct} onChange={(e) => setTaxPct(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-3 py-2 text-sm" />
        </label>
        {isQuote && (
          <label className="block">
            <span className="block text-xs font-bold mb-1">{isAr ? 'صلاحية العرض (أيام)' : 'Validity (Days)'}</span>
            <input type="number" min="1" value={validDays} onChange={(e) => setValidDays(e.target.value)} className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-3 py-2 text-sm" />
          </label>
        )}
      </div>

      <label className="block print:hidden">
        <span className="block text-xs font-bold mb-1">{isAr ? 'ملاحظات أسفل المستند' : 'Document Notes'}</span>
        <input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-3 py-2 text-sm"
        />
      </label>

      {/* Printable Preview Sheet */}
      <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white text-[#071B33] p-6 space-y-5 shadow-sm">
        <div className="flex flex-wrap justify-between items-start gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="text-xl font-black">{seller}</div>
            <div className="text-xs text-slate-500 mt-1">
              {isAr ? 'إلى:' : 'To:'} <strong className="text-[#071B33]">{client}</strong>
            </div>
          </div>
          <div className="text-end">
            <div className="text-lg font-black text-[#0099DC]">
              {isQuote ? (isAr ? 'عرض سعر' : 'QUOTATION') : isAr ? 'فاتورة بيع' : 'INVOICE'}
            </div>
            <div className="text-xs font-mono text-slate-600">{docNo} · {date}</div>
            {isQuote && (
              <div className="text-xs text-slate-500">
                {isAr ? `صالح لمدة ${validDays} يومًا` : `Valid for ${validDays} days`}
              </div>
            )}
          </div>
        </div>

        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2 text-start">{isAr ? 'البند' : 'Item'}</th>
              <th className="py-2 text-center">{isAr ? 'الكمية' : 'Qty'}</th>
              <th className="py-2 text-end">{isAr ? 'السعر' : 'Price'}</th>
              <th className="py-2 text-end">{isAr ? 'الإجمالي' : 'Total'}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id} className="border-b border-slate-100">
                <td className="py-2 font-semibold">{i.desc || '—'}</td>
                <td className="py-2 text-center">{i.qty}</td>
                <td className="py-2 text-end">{fmt(i.price, isAr)}</td>
                <td className="py-2 text-end font-bold">{fmt(i.qty * i.price, isAr)} {cur}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex justify-end">
          <div className="w-full sm:w-64 space-y-1.5 text-sm">
            <div className="flex justify-between"><span>{isAr ? 'المجموع الفرعي' : 'Subtotal'}</span><span>{fmt(subtotal, isAr)} {cur}</span></div>
            {discVal > 0 && <div className="flex justify-between text-rose-600"><span>{isAr ? 'الخصم' : 'Discount'}</span><span>-{fmt(discVal, isAr)} {cur}</span></div>}
            {taxVal > 0 && <div className="flex justify-between"><span>{isAr ? `الضريبة (${taxPct}%)` : `Tax (${taxPct}%)`}</span><span>{fmt(taxVal, isAr)} {cur}</span></div>}
            <div className="flex justify-between text-base font-black border-t border-slate-200 pt-2 text-[#0099DC]">
              <span>{isAr ? 'الإجمالي النهائي' : 'Grand Total'}</span>
              <span>{fmt(grandTotal, isAr)} {cur}</span>
            </div>
          </div>
        </div>

        {notes && <p className="text-xs text-slate-500 border-t border-slate-100 pt-3">{notes}</p>}
        <div dir="ltr" className="border-t border-slate-100 pt-3 text-center text-[11px] font-semibold text-slate-400">
          Powered by daidarsoluations
        </div>
      </div>

      <div className="flex flex-wrap gap-3 print:hidden">
        <button
          type="button"
          data-tool-event="use"
          onClick={handlePrintDocument}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0099DC] hover:bg-[#0086c4] px-5 py-2.5 text-sm font-extrabold text-white"
        >
          <Printer size={16} />
          <span>{isAr ? 'طباعة / حفظ PDF' : 'Print / Save PDF'}</span>
        </button>
      </div>
    </div>
  )
}

export function ProductCatalogTool({ locale }: { locale: Locale }) {
  const isAr = locale === 'ar'
  const [storeName, setStoreName] = useState(isAr ? 'متجر النور' : 'Al-Nour Store')
  const [copied, setCopied] = useState(false)
  const [products, setProducts] = useState([
    { id: 1, name: isAr ? 'تيشيرت قطن مصري' : 'Egyptian Cotton T-Shirt', category: isAr ? 'ملابس' : 'Apparel', price: 320 },
    { id: 2, name: isAr ? 'شنطة جلد طبيعي' : 'Leather Bag', category: isAr ? 'إكسسوارات' : 'Accessories', price: 750 },
  ])

  const addProduct = () =>
    setProducts((p) => [...p, { id: Date.now(), name: '', category: '', price: 0 }])
  const update = (id: number, patch: Partial<(typeof products)[number]>) =>
    setProducts((p) => p.map((x) => (x.id === id ? { ...x, ...patch } : x)))
  const remove = (id: number) =>
    setProducts((p) => (p.length > 1 ? p.filter((x) => x.id !== id) : p))

  const cur = isAr ? 'ج.م' : 'EGP'
  const whatsappText = [
    `🛍️ ${storeName}`,
    '━━━━━━━━━━━━',
    ...products.map((p, idx) => `${idx + 1}. ${p.name || '—'} ${p.category ? `(${p.category})` : ''} — ${fmt(p.price, isAr)} ${cur}`),
  ].join('\n')

  async function copyList() {
    try {
      await navigator.clipboard.writeText(whatsappText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  const handlePrintCatalog = () => {
    const dir = isAr ? 'rtl' : 'ltr'
    const cardsHtml = products
      .map(
        (p) => `
          <div class="card">
            <div>
              <div class="p-name">${escapeHtml(p.name || '—')}</div>
              ${p.category ? `<div class="p-cat">${escapeHtml(p.category)}</div>` : ''}
            </div>
            <div class="p-price">${escapeHtml(fmt(p.price, isAr))} ${escapeHtml(cur)}</div>
          </div>
        `
      )
      .join('')

    const html = `<!DOCTYPE html>
<html lang="${isAr ? 'ar' : 'en'}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(storeName || (isAr ? 'كتالوج المنتجات' : 'Product Catalog'))}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    html, body { margin: 0; padding: 0; background: #ffffff; color: #081525; font-family: "Cairo", "Segoe UI", Tahoma, Arial, sans-serif; }
    .sheet { min-height: 265mm; display: flex; flex-direction: column; justify-content: space-between; }
    .accent-bar { height: 6px; border-radius: 999px; background: linear-gradient(90deg, #081525 0%, #0088c2 65%, #08bde1 100%); margin-bottom: 20px; }
    .title { font-size: 24px; font-weight: 800; color: #081525; margin: 0 0 18px; padding-bottom: 12px; border-bottom: 1.5px solid #dfe7ed; }
    .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
    .card { border: 1.5px solid #dfe7ed; border-radius: 12px; padding: 14px 16px; display: flex; justify-content: space-between; align-items: center; gap: 12px; background: #f8fafc; page-break-inside: avoid; }
    .p-name { font-size: 14px; font-weight: 800; color: #081525; }
    .p-cat { font-size: 12px; color: #64748b; margin-top: 2px; }
    .p-price { font-size: 15px; font-weight: 900; color: #0088c2; white-space: nowrap; }
    .powered { margin-top: 28px; padding-top: 12px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 11px; font-weight: 600; color: #94a3b8; letter-spacing: 0.3px; direction: ltr; }
  </style>
</head>
<body>
  <div class="sheet">
    <div>
      <div class="accent-bar"></div>
      <h1 class="title">${escapeHtml(storeName || '—')}</h1>
      <div class="grid">${cardsHtml}</div>
    </div>
    <div class="powered">Powered by daidarsoluations</div>
  </div>
</body>
</html>`

    printCleanHtml(html)
  }

  return (
    <div className="space-y-6">
      <label className="block print:hidden">
        <span className="block text-sm font-bold mb-1.5">{isAr ? 'اسم المتجر' : 'Store Name'}</span>
        <input value={storeName} onChange={(e) => setStoreName(e.target.value)} className="w-full sm:w-80 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-4 py-2.5 text-sm font-bold" />
      </label>

      <div className="space-y-2.5 print:hidden">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold">{isAr ? 'قائمة المنتجات:' : 'Products:'}</span>
          <button type="button" onClick={addProduct} className="inline-flex items-center gap-1 rounded-lg bg-[#0099DC]/10 px-3 py-1.5 text-xs font-extrabold text-[#0099DC]">
            <Plus size={14} /> {isAr ? 'إضافة منتج' : 'Add Product'}
          </button>
        </div>
        {products.map((item) => (
          <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
            <input value={item.name} onChange={(e) => update(item.id, { name: e.target.value })} placeholder={isAr ? 'اسم المنتج' : 'Product Name'} className="col-span-5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-3 py-2 text-sm" />
            <input value={item.category} onChange={(e) => update(item.id, { category: e.target.value })} placeholder={isAr ? 'القسم' : 'Category'} className="col-span-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-3 py-2 text-sm" />
            <input type="number" min="0" value={item.price} onChange={(e) => update(item.id, { price: Number(e.target.value) || 0 })} className="col-span-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-3 py-2 text-sm" />
            <button type="button" onClick={() => remove(item.id)} aria-label="Remove" className="col-span-1 grid place-items-center text-rose-500"><Trash2 size={16} /></button>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white text-[#071B33] p-6 space-y-4">
        <div className="text-xl font-black border-b border-slate-200 pb-3">{storeName}</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {products.map((p) => (
            <div key={p.id} className="rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-bold">{p.name || '—'}</div>
                {p.category && <div className="text-xs text-slate-500">{p.category}</div>}
              </div>
              <div className="font-black text-[#0099DC] shrink-0">{fmt(p.price, isAr)} {cur}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-3 print:hidden">
        <button type="button" data-tool-event="use" onClick={copyList} className="inline-flex items-center gap-2 rounded-xl bg-[#0099DC] hover:bg-[#0086c4] px-5 py-2.5 text-sm font-extrabold text-white">
          {copied ? <Check size={16} /> : <Copy size={16} />}
          <span>{copied ? (isAr ? 'تم نسخ الكتالوج لواتساب!' : 'Copied for WhatsApp!') : (isAr ? 'نسخ كقائمة لواتساب' : 'Copy WhatsApp List')}</span>
        </button>
        <button type="button" data-tool-event="use" onClick={handlePrintCatalog} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-sm font-bold">
          <Printer size={16} />
          <span>{isAr ? 'طباعة / حفظ PDF' : 'Print / Save PDF'}</span>
        </button>
      </div>
    </div>
  )
}

export { WhatsAppLinkTool }
