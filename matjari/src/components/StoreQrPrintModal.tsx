import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Loader2,
  Palette,
  Printer,
  QrCode,
  RotateCcw,
  Smartphone,
  X,
} from 'lucide-react';
import type { Store } from '../types';
import {
  buildQrMatrix,
  buildQrSvgPath,
  DEFAULT_QR_COPY,
  downloadStoreQrPdf,
  getStoreMonogram,
  getStoreQrPalette,
  printStoreQrPoster,
  sanitizePublicStoreUrl,
  type QrPosterStyle,
  type StoreQrPosterConfig,
} from '../services/store-qr-pdf';

interface StoreQrPrintModalProps {
  open: boolean;
  onClose: () => void;
  store: Store;
  storeUrl: string;
  hasCustomDomain: boolean;
  isArabic: boolean;
  onToast?: (message: string) => void;
}

export const StoreQrPrintModal: React.FC<StoreQrPrintModalProps> = ({
  open,
  onClose,
  store,
  storeUrl,
  hasCustomDomain,
  isArabic,
  onToast,
}) => {
  const ar = isArabic;
  const text = (a: string, e: string) => (ar ? a : e);
  const defaults = ar ? DEFAULT_QR_COPY.ar : DEFAULT_QR_COPY.en;

  const [styleMode, setStyleMode] = useState<QrPosterStyle>('colored');
  const [showLogo, setShowLogo] = useState<boolean>(!!store.logo_data);
  const [headline, setHeadline] = useState<string>(defaults.headline);
  const [description, setDescription] = useState<string>(defaults.description);
  const [downloading, setDownloading] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (open) {
      setShowLogo(!!store.logo_data);
      setActionError('');
    }
  }, [open, store.logo_data]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !downloading && !printing) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, downloading, printing]);

  const cleanUrl = useMemo(() => sanitizePublicStoreUrl(storeUrl), [storeUrl]);
  const displayUrl = useMemo(
    () => cleanUrl.replace(/^https?:\/\//i, '').replace(/\/$/, ''),
    [cleanUrl]
  );

  const qrSvg = useMemo(() => {
    if (!cleanUrl) return null;
    try {
      const matrix = buildQrMatrix(cleanUrl);
      return buildQrSvgPath(matrix, 4);
    } catch {
      return null;
    }
  }, [cleanUrl]);

  const palette = useMemo(
    () => getStoreQrPalette(store.theme_id, styleMode),
    [store.theme_id, styleMode]
  );

  const posterConfig: StoreQrPosterConfig = useMemo(
    () => ({
      store,
      publicUrl: cleanUrl,
      isArabic: ar,
      style: styleMode,
      showLogo,
      headline: headline.trim() || defaults.headline,
      description: description.trim() || defaults.description,
      scanCta: defaults.scanCta,
      footerText: defaults.footerText,
    }),
    [store, cleanUrl, ar, styleMode, showLogo, headline, description, defaults]
  );

  if (!open) return null;

  const handleDownloadPdf = async () => {
    setActionError('');
    setDownloading(true);
    try {
      const filename = await downloadStoreQrPdf(posterConfig);
      onToast?.(
        text(`تم تحميل ملف PDF الجاهز للطباعة (${filename})`, `Downloaded print-ready PDF (${filename})`)
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : text('تعذر إنشاء ملف PDF. حاول مرة أخرى.', 'Could not generate PDF. Please try again.')
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleDirectPrint = async () => {
    setActionError('');
    setPrinting(true);
    try {
      await printStoreQrPoster(posterConfig);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : text('تعذر فتح نافذة الطباعة. جرّب تحميل PDF.', 'Could not open print dialog. Try downloading PDF.')
      );
    } finally {
      setPrinting(false);
    }
  };

  const resetDefaults = () => {
    setStyleMode('colored');
    setShowLogo(!!store.logo_data);
    setHeadline(defaults.headline);
    setDescription(defaults.description);
  };

  const headlineLines = (headline.trim() || defaults.headline).split('\n');

  return (
    <div
      dir={ar ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-label={text('معاينة وطباعة QR Code للمتجر', 'Store QR Code Print Preview')}
      onClick={() => !downloading && !printing && onClose()}
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 p-2 sm:p-4 backdrop-blur-sm animate-fadeIn"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[95vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        {/* Top Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/90 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#0084d6] text-white shadow-sm">
              <QrCode className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-base sm:text-lg font-black text-slate-900">
                {text('طباعة رابط المتجر QR — مقاس A4', 'Print Store QR Poster — A4')}
              </h2>
              <p className="truncate text-xs font-semibold text-slate-500">
                {hasCustomDomain
                  ? text('مرتبط بدومينك المخصص الفعّال · جاهز للطباعة عالية الجودة', 'Linked to your active custom domain · print-ready A4')
                  : text('مرتبط برابط متجرك العام الدائم · لا تنتهي صلاحيته', 'Linked to your permanent public store URL')}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={downloading || printing}
            onClick={onClose}
            aria-label={text('إغلاق المعاينة', 'Close preview')}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Main 2-Pane Split: Customization Controls + A4 Live Preview */}
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
          {/* Controls Column */}
          <div className="space-y-5 border-b border-slate-200 bg-white p-4 sm:p-6 lg:col-span-5 lg:border-b-0 lg:border-e lg:overflow-y-auto">
            {actionError && (
              <div
                role="alert"
                className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700"
              >
                {actionError}
              </div>
            )}

            {/* Style Mode Selector */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs sm:text-sm font-black text-slate-900">
                  <Palette className="h-4 w-4 text-[#0084d6]" />
                  <span>{text('نمط التصميم والطباعة', 'Print Design Mode')}</span>
                </label>
                <button
                  type="button"
                  onClick={resetDefaults}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-[#0084d6] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{text('استعادة الافتراضي', 'Reset')}</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setStyleMode('colored')}
                  className={`flex flex-col items-start gap-1 rounded-2xl border p-3 text-start transition cursor-pointer ${
                    styleMode === 'colored'
                      ? 'border-[#0084d6] bg-sky-50/70 ring-2 ring-[#0084d6]/20'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-xs sm:text-sm font-black text-slate-900">
                    {styleMode === 'colored' && <Check className="h-4 w-4 text-[#0084d6]" />}
                    <span>{text('ملون بهوية المتجر', 'Store Brand Colors')}</span>
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {text('يستخدم ألوان ثيم متجرك تلقائيًا', 'Matches your active store theme')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setStyleMode('bw')}
                  className={`flex flex-col items-start gap-1 rounded-2xl border p-3 text-start transition cursor-pointer ${
                    styleMode === 'bw'
                      ? 'border-slate-900 bg-slate-100 ring-2 ring-slate-900/15'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-xs sm:text-sm font-black text-slate-900">
                    {styleMode === 'bw' && <Check className="h-4 w-4 text-slate-900" />}
                    <span>{text('أبيض وأسود', 'Black & White')}</span>
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {text('موفر للحبر للطابعات العادية', 'Ink-saving monochrome print')}
                  </span>
                </button>
              </div>
            </div>

            {/* Logo Toggle */}
            <label className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 cursor-pointer">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-black text-slate-900">
                  {text('إظهار شعار المتجر', 'Show Store Logo')}
                </p>
                <p className="text-[11px] font-semibold text-slate-500">
                  {store.logo_data
                    ? text('عند الإخفاء يظهر شعار حروف أنيق باسم المتجر', 'When hidden, a typographic monogram is shown')
                    : text('لا يوجد شعار مرفوع — يتم عرض شعار حروف أنيق تلقائيًا', 'No logo uploaded — showing typographic monogram')}
                </p>
              </div>
              <input
                type="checkbox"
                checked={showLogo}
                disabled={!store.logo_data}
                onChange={(e) => setShowLogo(e.target.checked)}
                className="h-5 w-5 shrink-0 accent-[#0084d6] disabled:opacity-40"
              />
            </label>

            {/* Editable Marketing Headline */}
            <label className="block space-y-1.5">
              <span className="text-xs sm:text-sm font-black text-slate-900">
                {text('العنوان التسويقي', 'Marketing Headline')}
              </span>
              <textarea
                rows={2}
                maxLength={120}
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full rounded-2xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-[#0084d6] focus:outline-none focus:ring-2 focus:ring-[#0084d6]/20"
              />
            </label>

            {/* Editable Description */}
            <label className="block space-y-1.5">
              <span className="text-xs sm:text-sm font-black text-slate-900">
                {text('النص التعريفي', 'Description Copy')}
              </span>
              <textarea
                rows={3}
                maxLength={220}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-2xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-[#0084d6] focus:outline-none focus:ring-2 focus:ring-[#0084d6]/20"
              />
            </label>

            {/* Public URL Preview */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-black text-slate-600">
                  {text('الرابط المشفر داخل QR Code:', 'URL encoded in QR Code:')}
                </span>
                <a
                  href={cleanUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#0084d6] hover:underline"
                >
                  <span>{text('اختبار الرابط', 'Test link')}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <p dir="ltr" className="break-all font-mono text-xs font-bold text-slate-900">
                {cleanUrl}
              </p>
            </div>

            {/* Print Quality Note */}
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-[11.5px] font-semibold text-emerald-900 leading-relaxed">
              {text(
                'تم تصميم الكود محليًا بتباين قياسي ومساحة أمان بيضاء (Quiet Zone) ليُمسح بسرعة من شاشة الموبايل أو الورقة المطبوعة (A4 — 210×297mm).',
                'Generated 100% locally with high-contrast modules and quiet zone for instant camera scanning on screen or printed A4 (210×297mm).'
              )}
            </div>
          </div>

          {/* Live A4 Preview Stage */}
          <div className="flex flex-col items-center justify-center bg-slate-100/90 p-4 sm:p-6 lg:col-span-7 lg:overflow-y-auto">
            <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold text-slate-500">
              <span>{text('معاينة حية لورقة A4 (210 × 297 mm)', 'Live A4 Preview (210 × 297 mm)')}</span>
            </div>

            {/* Aspect-Ratio Locked A4 Sheet (210 / 297) */}
            <div
              className="w-full max-w-[430px] shadow-xl rounded-xl overflow-hidden transition-all"
              style={{
                aspectRatio: '210 / 297',
                backgroundColor: palette.paperBg,
              }}
            >
              {/* Safe Home Printer Margin Padding (~6.6%) */}
              <div className="h-full w-full p-[6.5%]">
                <div
                  className="flex h-full w-full flex-col overflow-hidden rounded-2xl"
                  style={{
                    backgroundColor: palette.paperBg,
                    border: `2px solid ${palette.border}`,
                  }}
                >
                  {/* Top Header Band */}
                  <div
                    className="relative flex flex-col items-center px-4 pb-2.5 pt-3 text-center"
                    style={{
                      backgroundColor: palette.headerBg,
                      borderBottom: `1px solid ${palette.border}`,
                    }}
                  >
                    <div
                      className="absolute inset-x-0 top-0"
                      style={{
                        height: styleMode === 'bw' ? '4px' : '6px',
                        backgroundColor: palette.accent,
                      }}
                    />

                    {/* Store Logo or Typographic Monogram */}
                    {showLogo && store.logo_data ? (
                      <div
                        className="mt-1 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center overflow-hidden rounded-xl bg-white p-1 shadow-sm"
                        style={{ border: `1.5px solid ${palette.border}` }}
                      >
                        <img
                          src={store.logo_data}
                          alt={store.name}
                          className="h-full w-full object-contain"
                          style={styleMode === 'bw' ? { filter: 'grayscale(100%) contrast(115%)' } : undefined}
                        />
                      </div>
                    ) : (
                      <div
                        className="mt-1 flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl text-base sm:text-lg font-black tracking-tight"
                        style={
                          styleMode === 'bw'
                            ? { backgroundColor: '#FFFFFF', color: '#000000', border: '2px solid #000000' }
                            : { backgroundColor: palette.accent, color: '#FFFFFF' }
                        }
                      >
                        {getStoreMonogram(store.name)}
                      </div>
                    )}

                    <h3
                      className="mt-1.5 max-w-full truncate text-sm sm:text-base font-black leading-tight"
                      style={{ color: palette.headerText }}
                    >
                      {store.name}
                    </h3>

                    {store.activity_type?.trim() && (
                      <span
                        className="mt-1 inline-block rounded-full px-2.5 py-0.5 text-[9px] font-extrabold"
                        style={{
                          backgroundColor: palette.isDarkHeader ? 'rgba(255,255,255,0.14)' : palette.accentSoft,
                          color: palette.isDarkHeader ? '#E2E8F0' : palette.accent,
                        }}
                      >
                        {store.activity_type.trim()}
                      </span>
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="flex flex-1 flex-col items-center justify-between px-3.5 py-2.5 text-center">
                    {/* Marketing Copy */}
                    <div className="space-y-0.5">
                      <p
                        className="text-xs sm:text-sm font-black leading-snug"
                        style={{ color: palette.primaryText }}
                      >
                        {headlineLines.map((line, i) => (
                          <React.Fragment key={i}>
                            {line}
                            {i < headlineLines.length - 1 && <br />}
                          </React.Fragment>
                        ))}
                      </p>
                      <p
                        className="mx-auto max-w-[94%] text-[9px] sm:text-[9.5px] font-semibold leading-snug"
                        style={{ color: palette.secondaryText }}
                      >
                        {description.trim() || defaults.description}
                      </p>
                    </div>

                    {/* Hero Scannable SVG QR Code */}
                    <div className="relative my-1 flex items-center justify-center">
                      <div
                        className="relative rounded-2xl p-2"
                        style={{
                          backgroundColor: palette.softTint,
                          border: `1.5px solid ${palette.border}`,
                        }}
                      >
                        {/* Corner Brackets OUTSIDE Quiet Zone */}
                        <span
                          className="pointer-events-none absolute -top-1 -start-1 h-3.5 w-3.5 rounded-ss-lg border-s-[2.5px] border-t-[2.5px]"
                          style={{ borderColor: palette.accent }}
                        />
                        <span
                          className="pointer-events-none absolute -top-1 -end-1 h-3.5 w-3.5 rounded-se-lg border-e-[2.5px] border-t-[2.5px]"
                          style={{ borderColor: palette.accent }}
                        />
                        <span
                          className="pointer-events-none absolute -bottom-1 -start-1 h-3.5 w-3.5 rounded-es-lg border-b-[2.5px] border-s-[2.5px]"
                          style={{ borderColor: palette.accent }}
                        />
                        <span
                          className="pointer-events-none absolute -bottom-1 -end-1 h-3.5 w-3.5 rounded-ee-lg border-b-[2.5px] border-e-[2.5px]"
                          style={{ borderColor: palette.accent }}
                        />

                        {/* Pure White Background + High-Contrast Black SVG QR */}
                        <div className="h-[138px] w-[138px] sm:h-[152px] sm:w-[152px] overflow-hidden rounded-xl bg-white p-1">
                          {qrSvg && (
                            <svg
                              viewBox={`0 0 ${qrSvg.viewBoxSize} ${qrSvg.viewBoxSize}`}
                              className="h-full w-full"
                              shapeRendering="crispEdges"
                              role="img"
                              aria-label={`QR Code for ${store.name}`}
                            >
                              <rect width={qrSvg.viewBoxSize} height={qrSvg.viewBoxSize} fill="#FFFFFF" />
                              <path d={qrSvg.pathData} fill="#000000" />
                            </svg>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Scan CTA Pill with Phone Icon */}
                    <div className="flex w-full flex-col items-center gap-1.5">
                      <div
                        className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[10.5px] sm:text-xs font-black"
                        style={
                          styleMode === 'bw'
                            ? { backgroundColor: '#FFFFFF', color: '#000000', border: '1.5px solid #000000' }
                            : { backgroundColor: palette.accent, color: '#FFFFFF' }
                        }
                      >
                        <Smartphone className="h-3.5 w-3.5 shrink-0" />
                        <span>{defaults.scanCta}</span>
                      </div>

                      {/* Clean Store URL */}
                      <div
                        dir="ltr"
                        className="max-w-full truncate rounded-lg px-2.5 py-1 font-mono text-[9px] sm:text-[10px] font-bold"
                        style={{
                          backgroundColor: palette.urlBg,
                          color: palette.urlText,
                          border: `1px solid ${palette.border}`,
                        }}
                      >
                        {displayUrl}
                      </div>
                    </div>

                    {/* Footer Branding */}
                    <div
                      className="mt-1 w-full pt-1.5 text-[8.5px] sm:text-[9px] font-bold"
                      style={{
                        borderTop: `1px solid ${palette.border}`,
                        color: palette.secondaryText,
                      }}
                    >
                      {defaults.footerText}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Bottom Action Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-200 bg-white px-4 py-3.5 sm:px-6">
          <button
            type="button"
            disabled={downloading || printing}
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            {text('إغلاق المعاينة', 'Close')}
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={downloading || printing || !cleanUrl}
              onClick={() => void handleDirectPrint()}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs sm:text-sm font-black text-slate-900 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
            >
              {printing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}
              <span>{printing ? text('جارٍ التجهيز للطباعة…', 'Preparing print…') : text('طباعة مباشرة', 'Direct Print')}</span>
            </button>

            <button
              type="button"
              disabled={downloading || printing || !cleanUrl}
              onClick={() => void handleDownloadPdf()}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#0084d6] px-5 py-2 text-xs sm:text-sm font-black text-white shadow-sm hover:bg-[#0070b8] disabled:opacity-50 cursor-pointer"
            >
              {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              <span>{downloading ? text('جارٍ تجهيز ملف PDF…', 'Generating PDF…') : text('تحميل PDF (A4)', 'Download PDF (A4)')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
