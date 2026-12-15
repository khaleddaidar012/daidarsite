'use client'

import { useState } from 'react'
import { Download, Plus, Trash2 } from 'lucide-react'
import type { Locale } from '@/types'

export type ExcelTemplateKind = 'inventory' | 'sales' | 'expenses' | 'feasibility'

interface TemplatePreset {
  fileName: string
  headersAr: string[]
  headersEn: string[]
  rowsAr: string[][]
  rowsEn: string[][]
}

const PRESETS: Record<ExcelTemplateKind, TemplatePreset> = {
  inventory: {
    fileName: 'daidar-inventory-template.csv',
    headersAr: ['كود الصنف', 'اسم المنتج', 'القسم', 'الكمية المتاحة', 'حد إعادة الطلب', 'سعر التكلفة (ج.م)', 'سعر البيع (ج.م)'],
    headersEn: ['SKU', 'Product Name', 'Category', 'Stock Qty', 'Reorder Level', 'Unit Cost (EGP)', 'Selling Price (EGP)'],
    rowsAr: [
      ['SKU-001', 'تيشيرت قطن أسود L', 'ملابس', '45', '10', '180', '320'],
      ['SKU-002', 'حذاء رياضي مقاس 42', 'أحذية', '12', '5', '420', '750'],
      ['SKU-003', 'شنطة ظهر عملية', 'إكسسوارات', '8', '5', '310', '550'],
    ],
    rowsEn: [
      ['SKU-001', 'Black Cotton Tee L', 'Apparel', '45', '10', '180', '320'],
      ['SKU-002', 'Running Sneakers 42', 'Footwear', '12', '5', '420', '750'],
      ['SKU-003', 'Everyday Backpack', 'Accessories', '8', '5', '310', '550'],
    ],
  },
  sales: {
    fileName: 'daidar-daily-sales-template.csv',
    headersAr: ['التاريخ', 'رقم الطلب', 'اسم العميل', 'المنتج', 'الكمية', 'الإجمالي (ج.م)', 'طريقة الدفع'],
    headersEn: ['Date', 'Order #', 'Customer', 'Product', 'Qty', 'Total (EGP)', 'Payment Method'],
    rowsAr: [
      ['2026-12-14', 'ORD-101', 'أحمد محمود', 'تيشيرت قطن أسود L', '2', '640', 'كاش عند الاستلام'],
      ['2026-12-14', 'ORD-102', 'سارة علي', 'شنطة ظهر عملية', '1', '550', 'إنستاباي'],
    ],
    rowsEn: [
      ['2026-12-14', 'ORD-101', 'Ahmed Mahmoud', 'Black Cotton Tee L', '2', '640', 'Cash on Delivery'],
      ['2026-12-14', 'ORD-102', 'Sara Ali', 'Everyday Backpack', '1', '550', 'InstaPay'],
    ],
  },
  expenses: {
    fileName: 'daidar-expenses-template.csv',
    headersAr: ['التاريخ', 'البند', 'التصنيف', 'المبلغ (ج.م)', 'طريقة السداد', 'ملاحظات'],
    headersEn: ['Date', 'Expense Item', 'Category', 'Amount (EGP)', 'Paid Via', 'Notes'],
    rowsAr: [
      ['2026-12-01', 'إيجار المحل الشهري', 'مصروف ثابت', '8000', 'تحويل بنكي', 'شهر ديسمبر'],
      ['2026-12-05', 'حملة إعلانات ميتا', 'تسويق', '3500', 'بطاقة', 'عروض الشتاء'],
      ['2026-12-08', 'أكياس وتغليف طلبات', 'تشغيل', '1200', 'كاش', 'دفعة 500 كيس'],
    ],
    rowsEn: [
      ['2026-12-01', 'Monthly Shop Rent', 'Fixed Cost', '8000', 'Bank Transfer', 'December'],
      ['2026-12-05', 'Meta Ads Campaign', 'Marketing', '3500', 'Card', 'Winter promo'],
      ['2026-12-08', 'Packaging Bags', 'Operations', '1200', 'Cash', '500 pcs batch'],
    ],
  },
  feasibility: {
    fileName: 'daidar-feasibility-study-template.csv',
    headersAr: ['القسم', 'البند', 'النوع', 'التكلفة / القيمة التقديرية (ج.م)', 'ملاحظات'],
    headersEn: ['Section', 'Item', 'Type', 'Estimated Amount (EGP)', 'Notes'],
    rowsAr: [
      ['رأس المال التأسيسي', 'تجهيز البضاعة الأولى', 'تأسيسي (مرة واحدة)', '45000', 'مخزون افتتاحي'],
      ['رأس المال التأسيسي', 'متجر إلكتروني (منصة متجري)', 'تشغيلي شهري', '200', 'تجربة 14 يوم مجانًا'],
      ['مصروفات شهرية', 'إيجار / مرافق / إنترنت', 'ثابت شهري', '6000', 'حسب الموقع'],
      ['مصروفات شهرية', 'تسويق وإعلانات ممولة', 'متغير شهري', '5000', 'ميزانية مبدئية'],
      ['الإيراد المتوقع', 'مبيعات شهرية مستهدفة', 'إيراد شهري', '35000', 'تقدير تحفظي'],
    ],
    rowsEn: [
      ['Startup Capital', 'Initial Inventory', 'One-time Setup', '45000', 'Opening stock'],
      ['Startup Capital', 'Online Store (Matjari)', 'Monthly Plan', '200', '14-day free trial'],
      ['Monthly Costs', 'Rent / Utilities / Internet', 'Monthly Fixed', '6000', 'Location based'],
      ['Monthly Costs', 'Paid Marketing & Ads', 'Monthly Variable', '5000', 'Initial budget'],
      ['Projected Revenue', 'Target Monthly Sales', 'Monthly Revenue', '35000', 'Conservative estimate'],
    ],
  },
}

function escapeCsvCell(val: string): string {
  const safe = /^[=+\-@]/.test(val) ? `'${val}` : val
  if (/[",\r\n]/.test(safe)) return `"${safe.replace(/"/g, '""')}"`
  return safe
}

export function ExcelTemplatesTool({
  locale,
  kind,
}: {
  locale: Locale
  kind: ExcelTemplateKind
}) {
  const isAr = locale === 'ar'
  const preset = PRESETS[kind]
  const headers = isAr ? preset.headersAr : preset.headersEn
  const [rows, setRows] = useState<string[][]>(() => (isAr ? preset.rowsAr : preset.rowsEn).map((r) => [...r]))

  const updateCell = (rIdx: number, cIdx: number, val: string) =>
    setRows((prev) => prev.map((row, i) => (i === rIdx ? row.map((cell, j) => (j === cIdx ? val : cell)) : row)))

  const addRow = () => setRows((prev) => [...prev, headers.map(() => '')])
  const removeRow = (rIdx: number) =>
    setRows((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== rIdx) : prev))

  function downloadExcelCsv() {
    const csvLines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(','))
    const bom = '\uFEFF'
    const blob = new Blob([bom + csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = preset.fileName
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {isAr
            ? 'عدّل البيانات مباشرة في الجدول أدناه أو أضف صفوفًا، ثم اضغط تحميل لفتح الملف فورًا في Microsoft Excel أو Google Sheets.'
            : 'Edit or add rows directly below, then download a UTF-8 BOM file ready for Microsoft Excel or Google Sheets.'}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={addRow}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-bold hover:border-[#0099DC]"
          >
            <Plus size={14} /> {isAr ? 'إضافة صف' : 'Add Row'}
          </button>
          <button
            type="button"
            data-tool-event="use" onClick={downloadExcelCsv}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2 text-sm font-extrabold text-white"
          >
            <Download size={16} /> {isAr ? 'تحميل ملف Excel (.csv)' : 'Download Excel (.csv)'}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
        <table className="w-full min-w-[640px] text-sm border-collapse">
          <thead className="bg-slate-100 dark:bg-[#09182e]">
            <tr>
              {headers.map((h) => (
                <th key={h} className="px-3 py-2.5 text-start text-xs font-extrabold text-[#071B33] dark:text-slate-200 border-b border-slate-200 dark:border-slate-800">
                  {h}
                </th>
              ))}
              <th className="w-10 border-b border-slate-200 dark:border-slate-800" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rIdx) => (
              <tr key={rIdx} className="border-b border-slate-100 dark:border-slate-800/70">
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="p-1.5">
                    <input
                      value={cell}
                      onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                      className="w-full rounded-lg border border-transparent hover:border-slate-300 focus:border-[#0099DC] bg-transparent focus:bg-white dark:focus:bg-[#081529] px-2 py-1.5 text-xs sm:text-sm focus:outline-none"
                    />
                  </td>
                ))}
                <td className="p-1.5 text-center">
                  <button type="button" onClick={() => removeRow(rIdx)} aria-label="Remove row" className="text-rose-500 hover:text-rose-600">
                    <Trash2 size={15} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
