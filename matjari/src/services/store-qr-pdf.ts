import QRCode from 'qrcode';
import { getStoreThemeMeta, resolveStoreThemeId } from '../../../shared/store-themes';
import type { Store } from '../types';

export type QrPosterStyle = 'colored' | 'bw';

export interface StoreQrPosterConfig {
  store: Store;
  publicUrl: string;
  isArabic: boolean;
  style: QrPosterStyle;
  showLogo: boolean;
  headline: string;
  description: string;
  scanCta: string;
  footerText: string;
}

export interface QrPosterPalette {
  paperBg: string;
  headerBg: string;
  headerText: string;
  softTint: string;
  accent: string;
  accentSoft: string;
  primaryText: string;
  secondaryText: string;
  border: string;
  urlBg: string;
  urlText: string;
  isDarkHeader: boolean;
}

export interface QrMatrix {
  size: number;
  data: Uint8Array;
}

export const DEFAULT_QR_COPY = {
  ar: {
    headline: 'متجرنا الإلكتروني\nبقى أسهل توصل له!',
    description: 'امسح الـ QR Code بكاميرا موبايلك، واتصفح منتجاتنا وتسوق في أي وقت ومن أي مكان.',
    scanCta: 'امسح الكود وابدأ التسوق الآن',
    footerText: 'منصة متجري | إحدى منتجات دعيدر للحلول البرمجية',
  },
  en: {
    headline: 'Our Online Store\nIs Easier to Reach!',
    description: 'Scan the QR Code with your phone camera to browse products and shop anytime, anywhere.',
    scanCta: 'Scan the code & start shopping now',
    footerText: 'Matjari Platform | A Daidar Solutions Product',
  },
} as const;

export function sanitizePublicStoreUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    // Never include auth/session/dashboard parameters inside a printed QR code
    const clean = new URL(parsed.origin + parsed.pathname);
    return clean.toString();
  } catch {
    return rawUrl.trim();
  }
}

export function buildQrMatrix(url: string): QrMatrix {
  const safeUrl = sanitizePublicStoreUrl(url);
  const qr = QRCode.create(safeUrl, { errorCorrectionLevel: 'Q' });
  return {
    size: qr.modules.size,
    data: qr.modules.data,
  };
}

export function buildQrSvgPath(matrix: QrMatrix, quietZone = 4): { viewBoxSize: number; pathData: string } {
  const { size, data } = matrix;
  const viewBoxSize = size + quietZone * 2;
  const parts: string[] = [];
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (data[row * size + col]) {
        parts.push(`M${col + quietZone},${row + quietZone}h1v1h-1z`);
      }
    }
  }
  return { viewBoxSize, pathData: parts.join('') };
}

export function getStoreQrPalette(themeId: unknown, style: QrPosterStyle): QrPosterPalette {
  if (style === 'bw') {
    return {
      paperBg: '#FFFFFF',
      headerBg: '#FFFFFF',
      headerText: '#000000',
      softTint: '#F8FAFC',
      accent: '#111827',
      accentSoft: '#F3F4F6',
      primaryText: '#000000',
      secondaryText: '#374151',
      border: '#CBD5E1',
      urlBg: '#F9FAFB',
      urlText: '#000000',
      isDarkHeader: false,
    };
  }

  const resolved = resolveStoreThemeId(themeId);
  const meta = getStoreThemeMeta(resolved);
  const [, primary, ink] = meta.swatches;

  switch (resolved) {
    case 'minimal':
      return {
        paperBg: '#FFFFFF',
        headerBg: '#FAFAF9',
        headerText: '#18181B',
        softTint: '#F4F4F5',
        accent: '#18181B',
        accentSoft: '#F4F4F5',
        primaryText: '#09090B',
        secondaryText: '#52525B',
        border: '#E4E4E7',
        urlBg: '#F4F4F5',
        urlText: '#18181B',
        isDarkHeader: false,
      };
    case 'boutique':
      return {
        paperBg: '#FFFDF9',
        headerBg: '#FDF4EC',
        headerText: '#292524',
        softTint: '#FEF7EE',
        accent: '#9A3412',
        accentSoft: '#FFEDD5',
        primaryText: '#292524',
        secondaryText: '#57534E',
        border: '#FED7AA',
        urlBg: '#FFF7ED',
        urlText: '#7C2D12',
        isDarkHeader: false,
      };
    case 'tech':
      return {
        paperBg: '#FFFFFF',
        headerBg: '#090D16',
        headerText: '#F8FAFC',
        softTint: '#ECFEFF',
        accent: '#0891B2',
        accentSoft: '#CFFAFE',
        primaryText: '#090D16',
        secondaryText: '#334155',
        border: '#A5F3FC',
        urlBg: '#F0FDFA',
        urlText: '#0E7490',
        isDarkHeader: true,
      };
    case 'catalog':
      return {
        paperBg: '#FFFFFF',
        headerBg: '#ECFDF5',
        headerText: '#0F172A',
        softTint: '#F0FDF4',
        accent: '#059669',
        accentSoft: '#D1FAE5',
        primaryText: '#0F172A',
        secondaryText: '#475569',
        border: '#A7F3D0',
        urlBg: '#ECFDF5',
        urlText: '#047857',
        isDarkHeader: false,
      };
    case 'classic':
    default:
      return {
        paperBg: '#FFFFFF',
        headerBg: '#F0F8FF',
        headerText: ink || '#0E1F38',
        softTint: '#F0F9FF',
        accent: primary || '#0084D6',
        accentSoft: '#E0F2FE',
        primaryText: ink || '#0E1F38',
        secondaryText: '#475569',
        border: '#BAE6FD',
        urlBg: '#F0F9FF',
        urlText: '#0369A1',
        isDarkHeader: false,
      };
  }
}

export function getStoreMonogram(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/^[^A-Za-z0-9\u0621-\u064A]+|[^A-Za-z0-9\u0621-\u064A]+$/g, ''))
    .filter(Boolean);
  if (words.length === 0) return 'M';
  const first = words[0];
  // For Arabic store names, a single bold typographic emblem letter is much cleaner than unconnected pairs
  if (/[\u0621-\u064A]/.test(first[0])) {
    return first[0];
  }
  if (words.length === 1) return first.slice(0, 2).toUpperCase();
  return `${first[0]}${words[1][0]}`.toUpperCase();
}

export function sanitizePdfFilename(storeName: string): string {
  const cleaned = storeName
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  return `${cleaned || 'Matjari-Store'}-QR-A4.pdf`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.replace(/\r/g, '').split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = words[0] || '';
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawPhoneScanIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(3, size * 0.08);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const w = size * 0.62;
  const h = size * 0.94;
  const x = cx - w / 2;
  const y = cy - h / 2;

  // Phone body
  drawRoundedRect(ctx, x, y, w, h, size * 0.14);
  ctx.stroke();

  // Top speaker bar
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.18, y + h * 0.13);
  ctx.lineTo(cx + w * 0.18, y + h * 0.13);
  ctx.stroke();

  // Bottom home dot
  ctx.beginPath();
  ctx.arc(cx, y + h * 0.86, Math.max(2, size * 0.045), 0, Math.PI * 2);
  ctx.fill();

  // Mini QR viewfinder brackets inside screen
  const qSize = w * 0.44;
  const qx = cx - qSize / 2;
  const qy = cy - qSize / 2;
  const b = qSize * 0.3;
  ctx.lineWidth = Math.max(2.5, size * 0.065);

  // Top-left
  ctx.beginPath();
  ctx.moveTo(qx, qy + b);
  ctx.lineTo(qx, qy);
  ctx.lineTo(qx + b, qy);
  // Top-right
  ctx.moveTo(qx + qSize - b, qy);
  ctx.lineTo(qx + qSize, qy);
  ctx.lineTo(qx + qSize, qy + b);
  // Bottom-left
  ctx.moveTo(qx, qy + qSize - b);
  ctx.lineTo(qx, qy + qSize);
  ctx.lineTo(qx + b, qy + qSize);
  // Bottom-right
  ctx.moveTo(qx + qSize - b, qy + qSize);
  ctx.lineTo(qx + qSize, qy + qSize);
  ctx.lineTo(qx + qSize, qy + qSize - b);
  ctx.stroke();

  ctx.restore();
}

/**
 * Renders an exact A4 (210x297mm) print-ready poster at 200 DPI (1654 x 2339 px)
 * using native browser Cairo/Arabic shaping and exact integer-pixel QR modules.
 */
export async function renderStoreQrA4Canvas(config: StoreQrPosterConfig): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {}
  }

  // Exact A4 ratio: 210mm x 297mm at 200 DPI = 1654 x 2339 px
  const W = 1654;
  const H = 2339;
  const SAFE_MARGIN = 110; // ~14mm safe home-printer margin on all 4 sides

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const palette = getStoreQrPalette(config.store.theme_id, config.style);
  const safeUrl = sanitizePublicStoreUrl(config.publicUrl);
  const qr = buildQrMatrix(safeUrl);
  const fontFamily = "'Cairo', 'Segoe UI', Tahoma, Arial, sans-serif";
  const dir = config.isArabic ? 'rtl' : 'ltr';

  // 1. Clean Paper Background
  ctx.fillStyle = palette.paperBg;
  ctx.fillRect(0, 0, W, H);

  // 2. Outer Framed Card inside Safe Printer Margins
  const cardX = SAFE_MARGIN;
  const cardY = SAFE_MARGIN;
  const cardW = W - SAFE_MARGIN * 2;
  const cardH = H - SAFE_MARGIN * 2;

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 46);
  ctx.fillStyle = palette.paperBg;
  ctx.fill();
  ctx.lineWidth = config.style === 'bw' ? 4 : 5;
  ctx.strokeStyle = palette.border;
  ctx.stroke();
  ctx.clip();

  // 3. Top Brand Header Band
  const headerH = 470;
  ctx.fillStyle = palette.headerBg;
  ctx.fillRect(cardX, cardY, cardW, headerH);

  // Top accent bar (colored or monochrome)
  ctx.fillStyle = palette.accent;
  ctx.fillRect(cardX, cardY, cardW, config.style === 'bw' ? 12 : 22);

  // Subtle divider below header
  ctx.fillStyle = palette.border;
  ctx.fillRect(cardX, cardY + headerH - 2, cardW, 2);

  // Logo OR Typographic Monogram Emblem
  const logoSize = 188;
  const logoX = W / 2 - logoSize / 2;
  const logoY = cardY + 62;

  const loadedLogo =
    config.showLogo && config.store.logo_data ? await loadImage(config.store.logo_data) : null;

  if (loadedLogo) {
    ctx.save();
    drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 38);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = palette.border;
    ctx.stroke();
    ctx.clip();

    // Cover/contain fit with clean padding
    const pad = 12;
    const inner = logoSize - pad * 2;
    const scale = Math.min(inner / loadedLogo.width, inner / loadedLogo.height);
    const dw = loadedLogo.width * scale;
    const dh = loadedLogo.height * scale;
    if (config.style === 'bw') {
      ctx.filter = 'grayscale(100%) contrast(115%)';
    }
    ctx.drawImage(loadedLogo, logoX + (logoSize - dw) / 2, logoY + (logoSize - dh) / 2, dw, dh);
    ctx.restore();
  } else {
    // Typographic Brand Emblem (no logo or logo hidden)
    ctx.save();
    drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 38);
    if (config.style === 'bw') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#000000';
      ctx.stroke();
    } else {
      ctx.fillStyle = palette.accent;
      ctx.fill();
    }
    ctx.fillStyle = config.style === 'bw' ? '#000000' : '#FFFFFF';
    ctx.font = `900 72px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = dir;
    ctx.fillText(getStoreMonogram(config.store.name), W / 2, logoY + logoSize / 2 + 4);
    ctx.restore();
  }

  // Store Name (Large, prominent)
  ctx.save();
  ctx.direction = dir;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = palette.headerText;
  let storeFontSize = 68;
  ctx.font = `900 ${storeFontSize}px ${fontFamily}`;
  while (ctx.measureText(config.store.name).width > cardW - 140 && storeFontSize > 40) {
    storeFontSize -= 4;
    ctx.font = `900 ${storeFontSize}px ${fontFamily}`;
  }
  ctx.fillText(config.store.name, W / 2, logoY + logoSize + 78);

  // Activity badge pill
  if (config.store.activity_type?.trim()) {
    const actText = config.store.activity_type.trim();
    ctx.font = `700 30px ${fontFamily}`;
    const actW = Math.min(cardW - 220, ctx.measureText(actText).width + 64);
    const actH = 54;
    const actY = logoY + logoSize + 132;
    drawRoundedRect(ctx, W / 2 - actW / 2, actY, actW, actH, 27);
    ctx.fillStyle = palette.isDarkHeader ? 'rgba(255,255,255,0.14)' : palette.accentSoft;
    ctx.fill();
    ctx.fillStyle = palette.isDarkHeader ? '#E2E8F0' : palette.accent;
    ctx.fillText(actText, W / 2, actY + actH / 2 + 2);
  }
  ctx.restore();

  // 4. Marketing Headline & Description
  let cursorY = cardY + headerH + 88;
  ctx.save();
  ctx.direction = dir;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  ctx.fillStyle = palette.primaryText;
  ctx.font = `900 66px ${fontFamily}`;
  const headlineLines = wrapTextLines(ctx, config.headline, cardW - 180).slice(0, 3);
  for (const line of headlineLines) {
    ctx.fillText(line, W / 2, cursorY);
    cursorY += 86;
  }

  cursorY += 16;
  ctx.fillStyle = palette.secondaryText;
  ctx.font = `600 34px ${fontFamily}`;
  const descLines = wrapTextLines(ctx, config.description, cardW - 210).slice(0, 3);
  for (const line of descLines) {
    ctx.fillText(line, W / 2, cursorY);
    cursorY += 52;
  }
  ctx.restore();

  // 5. Center Hero QR Stage (Maximum Scannability — Pure White Quiet Zone + Pure Black Modules)
  const qrFrameSize = 840;
  const qrFrameX = W / 2 - qrFrameSize / 2;
  const qrFrameY = Math.max(cursorY + 34, 965);

  // Subtle outer soft halo box (outside the quiet zone)
  ctx.save();
  drawRoundedRect(ctx, qrFrameX - 24, qrFrameY - 24, qrFrameSize + 48, qrFrameSize + 48, 44);
  ctx.fillStyle = palette.softTint;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = palette.border;
  ctx.stroke();

  // Crisp pure white QR paper card
  drawRoundedRect(ctx, qrFrameX, qrFrameY, qrFrameSize, qrFrameSize, 32);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  // Decorative viewfinder corner brackets strictly OUTSIDE the QR quiet zone
  ctx.save();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  const cPad = 24;
  const cLen = 58;
  const bx1 = qrFrameX - cPad;
  const by1 = qrFrameY - cPad;
  const bx2 = qrFrameX + qrFrameSize + cPad;
  const by2 = qrFrameY + qrFrameSize + cPad;
  // Top-left
  ctx.beginPath();
  ctx.moveTo(bx1, by1 + cLen);
  ctx.lineTo(bx1, by1);
  ctx.lineTo(bx1 + cLen, by1);
  // Top-right
  ctx.moveTo(bx2 - cLen, by1);
  ctx.lineTo(bx2, by1);
  ctx.lineTo(bx2, by1 + cLen);
  // Bottom-left
  ctx.moveTo(bx1, by2 - cLen);
  ctx.lineTo(bx1, by2);
  ctx.lineTo(bx1 + cLen, by2);
  // Bottom-right
  ctx.moveTo(bx2 - cLen, by2);
  ctx.lineTo(bx2, by2);
  ctx.lineTo(bx2, by2 - cLen);
  ctx.stroke();
  ctx.restore();

  // Exact integer-pixel QR rendering with >= 4 module white quiet zone
  const quietModules = 4;
  const totalModules = qr.size + quietModules * 2;
  const cellPx = Math.floor((qrFrameSize - 40) / totalModules);
  const actualQrTotalPx = cellPx * totalModules;
  const qrOriginX = Math.round(W / 2 - actualQrTotalPx / 2);
  const qrOriginY = Math.round(qrFrameY + (qrFrameSize - actualQrTotalPx) / 2);

  // Guaranteed solid white quiet zone
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(qrOriginX, qrOriginY, actualQrTotalPx, actualQrTotalPx);

  // Pure #000000 crisp square modules (21:1 contrast)
  ctx.fillStyle = '#000000';
  for (let row = 0; row < qr.size; row++) {
    for (let col = 0; col < qr.size; col++) {
      if (qr.data[row * qr.size + col]) {
        ctx.fillRect(
          qrOriginX + (col + quietModules) * cellPx,
          qrOriginY + (row + quietModules) * cellPx,
          cellPx,
          cellPx
        );
      }
    }
  }

  // 6. Scan CTA Pill + Phone Icon
  const ctaY = qrFrameY + qrFrameSize + 72;
  ctx.save();
  ctx.font = `800 40px ${fontFamily}`;
  ctx.direction = dir;
  const ctaTextWidth = ctx.measureText(config.scanCta).width;
  const iconSize = 48;
  const pillW = Math.min(cardW - 140, ctaTextWidth + iconSize + 108);
  const pillH = 92;
  const pillX = W / 2 - pillW / 2;

  drawRoundedRect(ctx, pillX, ctaY, pillW, pillH, 46);
  if (config.style === 'bw') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#000000';
    ctx.stroke();
  } else {
    ctx.fillStyle = palette.accent;
    ctx.fill();
  }

  const ctaFg = config.style === 'bw' ? '#000000' : '#FFFFFF';
  const iconCx = config.isArabic ? pillX + pillW - 56 : pillX + 56;
  drawPhoneScanIcon(ctx, iconCx, ctaY + pillH / 2, iconSize, ctaFg);

  ctx.fillStyle = ctaFg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const textCenterX = config.isArabic ? W / 2 - 22 : W / 2 + 22;
  ctx.fillText(config.scanCta, textCenterX, ctaY + pillH / 2 + 3);
  ctx.restore();

  // 7. Store Public URL Pill below CTA
  const urlY = ctaY + pillH + 34;
  ctx.save();
  const displayUrl = safeUrl.replace(/^https?:\/\//i, '').replace(/\/$/, '');
  let urlFont = 30;
  ctx.font = `700 ${urlFont}px 'Consolas', 'Courier New', monospace`;
  while (ctx.measureText(displayUrl).width > cardW - 200 && urlFont > 18) {
    urlFont -= 2;
    ctx.font = `700 ${urlFont}px 'Consolas', 'Courier New', monospace`;
  }
  const urlW = Math.min(cardW - 140, ctx.measureText(displayUrl).width + 72);
  const urlH = 66;
  drawRoundedRect(ctx, W / 2 - urlW / 2, urlY, urlW, urlH, 18);
  ctx.fillStyle = palette.urlBg;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.border;
  ctx.stroke();

  ctx.fillStyle = palette.urlText;
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(displayUrl, W / 2, urlY + urlH / 2 + 2);
  ctx.restore();

  // 8. Footer Branding Line
  const footerY = cardY + cardH - 74;
  ctx.save();
  ctx.fillStyle = palette.border;
  ctx.fillRect(cardX + 120, footerY - 34, cardW - 240, 2);

  ctx.fillStyle = palette.secondaryText;
  ctx.font = `700 26px ${fontFamily}`;
  ctx.direction = dir;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(config.footerText, W / 2, footerY + 6);
  ctx.restore();

  ctx.restore(); // end card clip

  return canvas;
}

/**
 * Builds a standards-compliant 1-page A4 (210 x 297 mm = 595.28 x 841.89 pt)
 * PDF 1.4 binary embedding the high-DPI JPEG stream with exact xref offsets.
 * Zero external network calls and zero Arabic font-shaping corruption.
 */
export function buildSinglePageA4PdfFromJpeg(
  jpegBytes: Uint8Array,
  imgWidth: number,
  imgHeight: number
): Uint8Array {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let length = 0;

  const pushStr = (s: string) => {
    const bytes = encoder.encode(s);
    chunks.push(bytes);
    length += bytes.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    length += b.length;
  };

  // A4 Portrait in PDF points (72 pt/in): 210mm = 595.28pt, 297mm = 841.89pt
  const PAGE_W = '595.28';
  const PAGE_H = '841.89';

  const offsets: number[] = [0]; // object 0 is free

  // Header with binary marker comment
  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  // 1: Catalog
  offsets.push(length);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets.push(length);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3: Single A4 Page
  offsets.push(length);
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4: JPEG Image XObject
  offsets.push(length);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  // 5: Page Content Stream drawing image edge-to-edge on the A4 page
  const contentStream = `q\n${PAGE_W} 0 0 ${PAGE_H} 0 0 cm\n/Im0 Do\nQ\n`;
  offsets.push(length);
  pushStr(
    `5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`
  );

  // Cross-reference table
  const xrefOffset = length;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  // Trailer
  pushStr(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  );

  const output = new Uint8Array(length);
  let pos = 0;
  for (const c of chunks) {
    output.set(c, pos);
    pos += c.length;
  }
  return output;
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function generateStoreQrPdfBlob(config: StoreQrPosterConfig): Promise<{
  blob: Blob;
  filename: string;
}> {
  const canvas = await renderStoreQrA4Canvas(config);
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const jpegBytes = dataUrlToBytes(jpegDataUrl);
  const pdfBytes = buildSinglePageA4PdfFromJpeg(jpegBytes, canvas.width, canvas.height);
  const pdfBuffer = pdfBytes.buffer.slice(
    pdfBytes.byteOffset,
    pdfBytes.byteOffset + pdfBytes.byteLength
  ) as ArrayBuffer;
  return {
    blob: new Blob([pdfBuffer], { type: 'application/pdf' }),
    filename: sanitizePdfFilename(config.store.name),
  };
}

export async function downloadStoreQrPdf(config: StoreQrPosterConfig): Promise<string> {
  const { blob, filename } = await generateStoreQrPdfBlob(config);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
  return filename;
}

export async function printStoreQrPoster(config: StoreQrPosterConfig): Promise<void> {
  const canvas = await renderStoreQrA4Canvas(config);
  const dataUrl = canvas.toDataURL('image/png');

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    throw new Error('Print frame unavailable');
  }

  const title = sanitizePdfFilename(config.store.name).replace(/\.pdf$/i, '');
  doc.open();
  doc.write(`<!DOCTYPE html>
<html dir="${config.isArabic ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8" />
<title>${title}</title>
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 210mm; height: 297mm; overflow: hidden; background: #ffffff; }
  img { width: 210mm; height: 297mm; display: block; object-fit: contain; page-break-after: avoid; break-after: avoid; }
</style>
</head>
<body>
  <img id="qr-poster" src="${dataUrl}" alt="${title}" />
</body>
</html>`);
  doc.close();

  await new Promise<void>((resolve) => {
    const img = doc.getElementById('qr-poster') as HTMLImageElement | null;
    if (!img || img.complete) {
      resolve();
    } else {
      img.onload = () => resolve();
      img.onerror = () => resolve();
    }
  });

  iframe.contentWindow.focus();
  iframe.contentWindow.print();

  window.setTimeout(() => {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  }, 60000);
}
