import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import type { CsvImportPreviewResult } from '../types';

interface Props {
  open: boolean;
  storeId: string;
  isArabic: boolean;
  onClose: () => void;
  onImported: () => Promise<void>;
}

const TEMPLATE_CSV =
  '\uFEFFname,price,category,description,is_available,image_url\n' +
  'تيشيرت قطن مصري,280,ملابس,خامة قطن 100% مقاسات متعددة,1,\n' +
  'حذاء رياضي خفيف,650,أحذية,مريح للمشي اليومي,1,\n';

export const ProductCsvImportModal: React.FC<Props> = ({
  open,
  storeId,
  isArabic: ar,
  onClose,
  onImported,
}) => {
  const text = (a: string, e: string) => (ar ? a : e);
  const [csvText, setCsvText] = useState('');
  const [duplicatePolicy, setDuplicatePolicy] = useState<'skip' | 'reject'>('skip');
  const [preview, setPreview] = useState<CsvImportPreviewResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [error, setError] = useState('');
  const [commitSuccess, setCommitSuccess] = useState<{ imported: number; skipped: number } | null>(null);

  if (!open) return null;

  const downloadTemplate = () => {
    const blob = new Blob([TEMPLATE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'matjari-products-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setPreview(null);
    setCommitSuccess(null);
    if (file.size > 1_048_576) {
      setError(text('حجم الملف يتجاوز 1 ميجابايت.', 'File exceeds the 1 MB limit.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result || ''));
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handlePreview = async () => {
    setError('');
    setCommitSuccess(null);
    if (!csvText.trim()) {
      setError(text('ارفع ملف CSV أو الصق بياناته أولًا.', 'Upload or paste a CSV file first.'));
      return;
    }
    setLoading(true);
    try {
      const res = await api.previewProductCsvImport(storeId, csvText, duplicatePolicy);
      setPreview(res);
    } catch (e) {
      setPreview(null);
      setError(e instanceof Error ? e.message : text('تعذرت معاينة الملف', 'Could not preview CSV'));
    } finally {
      setLoading(false);
    }
  };

  const handleCommit = async () => {
    if (!preview?.can_commit || committing) return;
    setError('');
    setCommitting(true);
    try {
      const res = await api.commitProductCsvImport(storeId, csvText, duplicatePolicy);
      setCommitSuccess({ imported: res.imported_count, skipped: res.skipped_duplicates_count });
      setPreview(null);
      setCsvText('');
      await onImported();
    } catch (e) {
      setError(e instanceof Error ? e.message : text('تعذر إتمام الاستيراد', 'Import failed'));
    } finally {
      setCommitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={text('استيراد منتجات من CSV', 'Import Products from CSV')}
      onClick={() => !committing && onClose()}
      className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-sm p-0 sm:p-4 font-cairo"
    >
      <div
        dir={ar ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-3xl max-h-[92dvh] rounded-t-3xl sm:rounded-3xl bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h3 className="text-base sm:text-lg font-black text-[#071B33]">
              {text('استيراد المنتجات من ملف CSV', 'Import Products via CSV')}
            </h3>
            <p className="text-xs font-semibold text-slate-500 mt-0.5">
              {text(
                'لباقتي الفضية والذهبية · ترميز UTF-8 · حتى 500 صف / 1 ميجابايت · معاينة وفحص الأخطاء قبل الحفظ',
                'Silver & Gold plans · UTF-8 · Up to 500 rows / 1 MB · Full preview before saving'
              )}
            </p>
          </div>
          <button
            type="button"
            disabled={committing}
            onClick={onClose}
            aria-label={text('إغلاق', 'Close')}
            className="h-9 w-9 rounded-full bg-slate-100 text-slate-600 grid place-items-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Template & Policy Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
            <button
              type="button"
              onClick={downloadTemplate}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3.5 py-1.5 text-xs font-black text-[#0084d6] hover:bg-sky-50 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{text('تحميل نموذج CSV جاهز (UTF-8)', 'Download CSV Template (UTF-8)')}</span>
            </button>

            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-slate-600">{text('عند تكرار منتج:', 'On duplicates:')}</span>
              <select
                value={duplicatePolicy}
                onChange={(e) => {
                  setDuplicatePolicy(e.target.value as 'skip' | 'reject');
                  setPreview(null);
                }}
                className="min-h-[36px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-black text-slate-800"
              >
                <option value="skip">{text('تخطي المكرر مع التقرير', 'Skip duplicates (report)')}</option>
                <option value="reject">{text('رفض الملف عند التكرار', 'Block on duplicates')}</option>
              </select>
            </div>
          </div>

          {/* File Upload + Direct Paste */}
          <div className="space-y-2.5">
            <label className="flex items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-sky-300 bg-sky-50/50 hover:bg-sky-50 p-4 text-xs sm:text-sm font-black text-[#0084d6] cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>{text('اختر ملف CSV من جهازك (.csv)', 'Choose a .csv file from your device')}</span>
              <input type="file" accept=".csv,text/csv" onChange={handleFileChange} className="hidden" />
            </label>

            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => {
                setCsvText(e.target.value);
                setPreview(null);
                setCommitSuccess(null);
              }}
              placeholder={text(
                'أو الصق محتوى CSV هنا: name,price,category,description,is_available,image_url',
                'Or paste CSV text here: name,price,category,description,is_available,image_url'
              )}
              className="w-full rounded-2xl border border-slate-200 p-3 text-xs font-mono focus:border-[#0084d6] focus:outline-none"
            />
          </div>

          {error && (
            <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {commitSuccess && (
            <div role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-black text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>
                {text(
                  `تم استيراد ${commitSuccess.imported} منتج بنجاح (وتخطي ${commitSuccess.skipped} صف مكرر).`,
                  `Imported ${commitSuccess.imported} product(s) successfully (${commitSuccess.skipped} duplicate(s) skipped).`
                )}
              </span>
            </div>
          )}

          {/* Preview Results Table */}
          {preview && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                  <span className="block text-[11px] font-bold text-slate-500">{text('إجمالي الصفوف', 'Total Rows')}</span>
                  <strong className="text-lg font-black text-[#071B33]">{preview.summary.total_rows}</strong>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3">
                  <span className="block text-[11px] font-bold text-emerald-700">{text('صالحة للحفظ', 'Valid')}</span>
                  <strong className="text-lg font-black text-emerald-800">{preview.summary.valid_rows}</strong>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3">
                  <span className="block text-[11px] font-bold text-amber-800">{text('مكرر (تخطي)', 'Duplicates')}</span>
                  <strong className="text-lg font-black text-amber-900">{preview.summary.duplicate_rows}</strong>
                </div>
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3">
                  <span className="block text-[11px] font-bold text-rose-700">{text('أخطاء مانعة', 'Blocking Errors')}</span>
                  <strong className="text-lg font-black text-rose-800">{preview.summary.error_rows}</strong>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 overflow-x-auto max-h-64">
                <table className="w-full text-xs text-start">
                  <thead className="bg-slate-100 text-slate-700 font-black">
                    <tr>
                      <th className="p-2.5">#</th>
                      <th className="p-2.5">{text('المنتج', 'Product')}</th>
                      <th className="p-2.5">{text('السعر', 'Price')}</th>
                      <th className="p-2.5">{text('التصنيف', 'Category')}</th>
                      <th className="p-2.5">{text('الحالة / الملاحظات', 'Status / Errors')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {preview.rows.slice(0, 100).map((r) => (
                      <tr key={r.row_number} className={r.status === 'error' ? 'bg-rose-50/70' : r.status === 'duplicate_skipped' ? 'bg-amber-50/50' : ''}>
                        <td className="p-2.5 font-mono font-bold text-slate-500">{r.row_number}</td>
                        <td className="p-2.5 font-bold text-slate-900">{r.data.name || '—'}</td>
                        <td className="p-2.5 font-mono font-bold">{r.data.price}</td>
                        <td className="p-2.5 text-slate-600">{r.data.category}</td>
                        <td className="p-2.5">
                          {r.status === 'valid' && (
                            <span className="font-black text-emerald-700">{text('جاهز للحفظ', 'Ready')}</span>
                          )}
                          {r.status === 'duplicate_skipped' && (
                            <span className="font-black text-amber-800">{text('مكرر — سيتم تخطيه', 'Duplicate — skipped')}</span>
                          )}
                          {r.status === 'error' && (
                            <span className="font-bold text-rose-700">{r.errors.join(' · ')}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            disabled={committing}
            onClick={onClose}
            className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-700 cursor-pointer"
          >
            {text('إغلاق', 'Close')}
          </button>
          <button
            type="button"
            disabled={loading || committing || !csvText.trim()}
            onClick={() => void handlePreview()}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 disabled:opacity-50 px-4 py-2 text-xs font-black text-sky-900 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{text('فحص ومعاينة الصفوف', 'Validate & Preview')}</span>
          </button>
          <button
            type="button"
            disabled={!preview?.can_commit || committing}
            onClick={() => void handleCommit()}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-[#0084d6] hover:bg-[#0070b8] disabled:opacity-40 px-5 py-2 text-xs sm:text-sm font-black text-white shadow-sm cursor-pointer disabled:cursor-not-allowed"
          >
            {committing && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{text('تأكيد الاستيراد وحفظ المنتجات', 'Confirm & Import Products')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
