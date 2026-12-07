/**
 * Kashier Payment Sessions v3 server-side client (Web Crypto + fetch).
 * - Runs natively on Cloudflare Pages Functions / Workers and Node.js 20+.
 * - Never exposes API keys or secret keys to browsers.
 * - Defaults to Test / Sandbox unless KASHIER_MODE === 'live'.
 */

export interface KashierEnv {
  KASHIER_MODE?: string;
  KASHIER_MERCHANT_ID?: string;
  KASHIER_API_KEY?: string;
  KASHIER_SECRET_KEY?: string;
  KASHIER_ALLOWED_METHODS?: string;
}

export interface KashierConfig {
  configured: boolean;
  mode: 'test' | 'live';
  baseUrl: string;
  merchantId: string;
  apiKey: string;
  secretKey: string;
  allowedMethods: string;
}

export function getKashierConfig(env: KashierEnv): KashierConfig {
  const mode: 'test' | 'live' = String(env.KASHIER_MODE || 'test').trim().toLowerCase() === 'live' ? 'live' : 'test';
  const baseUrl = mode === 'live' ? 'https://api.kashier.io' : 'https://test-api.kashier.io';
  const merchantId = String(env.KASHIER_MERCHANT_ID || '').trim();
  const apiKey = String(env.KASHIER_API_KEY || '').trim();
  const secretKey = String(env.KASHIER_SECRET_KEY || '').trim();
  const allowedMethods = String(env.KASHIER_ALLOWED_METHODS || 'card,wallet').trim() || 'card,wallet';
  return {
    configured: Boolean(merchantId && apiKey && secretKey),
    mode,
    baseUrl,
    merchantId,
    apiKey,
    secretKey,
    allowedMethods,
  };
}

export function isTrustedKashierUrl(rawUrl: unknown): rawUrl is string {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' && (parsed.hostname === 'kashier.io' || parsed.hostname.endsWith('.kashier.io'));
  } catch {
    return false;
  }
}

export async function createKashierPaymentSession(
  config: KashierConfig,
  params: {
    orderId: string;
    amount: number;
    currency?: string;
    merchantRedirect: string;
    serverWebhook: string;
    customerEmail: string;
    customerReference: string;
    display?: 'ar' | 'en';
    metaData?: Record<string, string>;
  },
  fetchImpl: typeof fetch = fetch
): Promise<{ kashierSessionId: string; sessionUrl: string; status: string }> {
  const expireAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const body = {
    expireAt,
    maxFailureAttempts: 3,
    amount: Number(params.amount).toFixed(2),
    currency: params.currency || 'EGP',
    order: params.orderId,
    merchantId: config.merchantId,
    merchantRedirect: params.merchantRedirect,
    type: 'one-time',
    allowedMethods: config.allowedMethods,
    display: params.display || 'ar',
    serverWebhook: params.serverWebhook,
    customer: {
      email: params.customerEmail,
      reference: params.customerReference,
    },
    ...(params.metaData ? { metaData: params.metaData } : {}),
  };

  const res = await fetchImpl(`${config.baseUrl}/v3/payment/sessions`, {
    method: 'POST',
    headers: {
      Authorization: config.secretKey,
      'api-key': config.apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  const data = (await res.json().catch(() => ({}))) as any;
  if (!res.ok) {
    const msg = data?.message || data?.error || `Kashier HTTP ${res.status}`;
    throw new Error(`تعذر إنشاء جلسة الدفع عبر Kashier: ${msg}`);
  }

  const sessionUrl = data?.sessionUrl || data?.data?.sessionUrl || '';
  const kashierSessionId = String(data?._id || data?.id || data?.data?._id || data?.data?.id || '');
  const status = String(data?.status || data?.data?.status || 'CREATED');

  if (!isTrustedKashierUrl(sessionUrl) || !kashierSessionId) {
    throw new Error('استجابة بوابة الدفع غير مكتملة؛ حاول مرة أخرى أو استخدم التحويل اليدوي.');
  }

  return { kashierSessionId, sessionUrl, status };
}

export interface KashierVerifiedStatus {
  paid: boolean;
  rawStatus: string;
  amount: number | null;
  currency: string | null;
  transactionId: string | null;
  paymentMethod: string | null;
}

function isPaidStatusString(raw: unknown): boolean {
  const s = String(raw || '').trim().toUpperCase();
  return s === 'PAID' || s === 'SUCCESS' || s === 'CAPTURED';
}

export async function fetchKashierSessionStatus(
  config: KashierConfig,
  kashierSessionId: string,
  fetchImpl: typeof fetch = fetch
): Promise<KashierVerifiedStatus> {
  const endpoints = [
    `${config.baseUrl}/v3/payment/sessions/${encodeURIComponent(kashierSessionId)}/payment`,
    `${config.baseUrl}/v3/payment/sessions/${encodeURIComponent(kashierSessionId)}`,
  ];

  let lastStatus = 0;
  for (const url of endpoints) {
    const res = await fetchImpl(url, {
      method: 'GET',
      headers: {
        Authorization: config.secretKey,
        'api-key': config.apiKey,
      },
    });
    lastStatus = res.status;
    if (!res.ok) continue;
    const json = (await res.json().catch(() => null)) as any;
    if (!json) continue;
    const data = json?.data || json;
    const rawStatus = String(
      data?.status ||
        data?.paymentStatus ||
        data?.orderStatus ||
        json?.status ||
        ''
    );
    const amountRaw = data?.amount ?? data?.totalAmount ?? data?.orderAmount;
    const amount = amountRaw !== undefined && amountRaw !== null && Number.isFinite(Number(amountRaw)) ? Number(amountRaw) : null;
    const currency = typeof data?.currency === 'string' ? data.currency.toUpperCase() : null;
    const transactionId =
      typeof data?.transactionId === 'string'
        ? data.transactionId
        : typeof data?.kashierOrderId === 'string'
          ? data.kashierOrderId
          : null;
    const paymentMethod =
      typeof data?.method === 'string'
        ? data.method
        : typeof data?.paymentMethod === 'string'
          ? data.paymentMethod
          : null;
    return {
      paid: isPaidStatusString(rawStatus),
      rawStatus: rawStatus || 'UNKNOWN',
      amount,
      currency,
      transactionId,
      paymentMethod,
    };
  }

  throw new Error(`تعذر التحقق من حالة الدفع من Kashier (HTTP ${lastStatus || 502}).`);
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const cleanA = a.trim().toLowerCase();
  const cleanB = b.trim().toLowerCase();
  if (!cleanA || cleanA.length !== cleanB.length) return false;
  let diff = 0;
  for (let i = 0; i < cleanA.length; i++) {
    diff |= cleanA.charCodeAt(i) ^ cleanB.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Verifies Kashier's `x-kashier-signature` webhook header using HMAC-SHA256 with the Payment API Key.
 * Supports Kashier's documented `data.signatureKeys` query-string serialization (`k=v&...`)
 * in both sorted and declared order.
 */
export async function verifyKashierWebhookSignature(
  apiKey: string,
  signatureHeader: string | null | undefined,
  payload: any
): Promise<boolean> {
  if (!apiKey || !signatureHeader || typeof signatureHeader !== 'string') return false;
  const data = payload?.data;
  const keys = data?.signatureKeys;
  if (!data || typeof data !== 'object' || !Array.isArray(keys) || keys.length === 0) {
    return false;
  }

  const buildQueryString = (orderedKeys: string[]) =>
    orderedKeys
      .map((k) => {
        const val = data[k];
        return `${k}=${val === undefined || val === null ? '' : String(val)}`;
      })
      .join('&');

  const sortedKeys = [...keys].map(String).sort();
  const declaredKeys = keys.map(String);

  const candidates = new Set<string>([
    buildQueryString(sortedKeys),
    encodeURI(buildQueryString(sortedKeys)),
    buildQueryString(declaredKeys),
    encodeURI(buildQueryString(declaredKeys)),
  ]);

  for (const candidate of candidates) {
    const expected = await hmacSha256Hex(apiKey, candidate);
    if (timingSafeHexEqual(signatureHeader, expected)) {
      return true;
    }
  }
  return false;
}

export function parseKashierWebhookEvent(payload: any): {
  event: string;
  orderId: string;
  kashierSessionId: string | null;
  paid: boolean;
  rawStatus: string;
  amount: number | null;
  currency: string | null;
  transactionId: string | null;
  paymentMethod: string | null;
} {
  const data = payload?.data || {};
  const event = String(payload?.event || '');
  const orderId = String(data?.merchantOrderId || data?.order || data?.metaData?.orderId || '').trim();
  const kashierSessionId = typeof data?.sessionId === 'string' ? data.sessionId : typeof data?._id === 'string' ? data._id : null;
  const rawStatus = String(data?.status || data?.paymentStatus || '');
  const amountRaw = data?.amount;
  const amount = amountRaw !== undefined && amountRaw !== null && Number.isFinite(Number(amountRaw)) ? Number(amountRaw) : null;
  const currency = typeof data?.currency === 'string' ? data.currency.toUpperCase() : null;
  const transactionId = typeof data?.transactionId === 'string' ? data.transactionId : typeof data?.kashierOrderId === 'string' ? data.kashierOrderId : null;
  const paymentMethod = typeof data?.method === 'string' ? data.method : typeof data?.channel === 'string' ? data.channel : null;
  const paid = isPaidStatusString(rawStatus);
  return { event, orderId, kashierSessionId, paid, rawStatus, amount, currency, transactionId, paymentMethod };
}
