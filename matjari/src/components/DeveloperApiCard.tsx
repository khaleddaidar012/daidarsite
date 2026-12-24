import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Copy, Check, RefreshCw, Trash2, ExternalLink, Plus, Loader2 } from 'lucide-react';
import { api } from '../services/api';
import type { MerchantApiKeyItem, MerchantWebhookItem } from '../types';

interface Props {
  storeId: string;
  isArabic: boolean;
}

const SCOPES = [
  'products:read',
  'products:write',
  'orders:read',
  'customers:read',
  'inventory:read',
] as const;

const WEBHOOK_EVENTS = [
  'order.created',
  'order.updated',
  'product.created',
  'product.updated',
] as const;

export const DeveloperApiCard: React.FC<Props> = ({ storeId, isArabic }) => {
  const [keys, setKeys] = useState<MerchantApiKeyItem[]>([]);
  const [webhooks, setWebhooks] = useState<MerchantWebhookItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create key form
  const [keyName, setKeyName] = useState('');
  const [selectedScopes, setSelectedScopes] = useState<string[]>(['products:read', 'orders:read']);
  const [oneTimeSecret, setOneTimeSecret] = useState<string | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);

  // Create webhook form
  const [webhookUrl, setWebhookUrl] = useState('');
  const [selectedEvents, setSelectedEvents] = useState<string[]>(['order.created']);
  const [oneTimeWebhookSecret, setOneTimeWebhookSecret] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [k, w] = await Promise.all([
        api.getDeveloperKeys(storeId),
        api.getDeveloperWebhooks(storeId),
      ]);
      setKeys(k);
      setWebhooks(w);
    } catch (err) {
      setError(err instanceof Error ? err.message : isArabic ? 'تعذر تحميل إعدادات API' : 'Failed to load API settings');
    } finally {
      setLoading(false);
    }
  }, [storeId, isArabic]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const toggleScope = (scope: string) => {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]
    );
  };

  const toggleEvent = (ev: string) => {
    setSelectedEvents((prev) =>
      prev.includes(ev) ? prev.filter((e) => e !== ev) : [...prev, ev]
    );
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOneTimeSecret(null);
    try {
      const res = await api.createDeveloperKey(storeId, {
        name: keyName.trim() || (isArabic ? 'مفتاح ربط المتجر' : 'Store integration key'),
        scopes: selectedScopes,
      });
      setOneTimeSecret(res.api_key);
      setKeyName('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const handleRotate = async (keyId: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await api.rotateDeveloperKey(storeId, keyId);
      setOneTimeSecret(res.api_key);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const handleRevoke = async (keyId: string) => {
    setBusy(true);
    setError(null);
    try {
      await api.revokeDeveloperKey(storeId, keyId);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOneTimeWebhookSecret(null);
    try {
      const res = await api.createDeveloperWebhook(storeId, {
        target_url: webhookUrl.trim(),
        events: selectedEvents,
      });
      setOneTimeWebhookSecret(res.signing_secret);
      setWebhookUrl('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteWebhook = async (webhookId: string) => {
    setBusy(true);
    setError(null);
    try {
      await api.deleteDeveloperWebhook(storeId, webhookId);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#067A8E]" />
            <h3 className="text-base font-black text-[#081525]">
              {isArabic ? 'واجهة المطورين (REST API & Webhooks)' : 'Developer REST API & Signed Webhooks'}
            </h3>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            {isArabic
              ? 'اربط متجرك بأنظمة خارجية عبر مفاتيح API مشفّرة بصلاحيات محددة (Scopes) وWebhooks موقّعة بـ HMAC-SHA256.'
              : 'Connect external tools using scoped, SHA-256 hashed API keys and HMAC-SHA256 signed webhooks.'}
          </p>
        </div>

        <a
          href="/api/store/v1/openapi.json"
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[36px] px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5"
        >
          <span>OpenAPI v1</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 text-rose-700 px-3 py-2 text-xs font-bold">
          {error}
        </div>
      )}

      {/* One-time API Key Reveal Banner */}
      {oneTimeSecret && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-3.5 space-y-2">
          <div className="text-xs font-black text-emerald-900">
            {isArabic
              ? 'احفظ مفتاح API الآن — يظهر مرة واحدة فقط ولن نتمكن من عرضه مجددًا:'
              : 'Save this API key now — it is displayed once and never stored in plain text:'}
          </div>
          <div className="flex items-center gap-2">
            <code dir="ltr" className="flex-1 bg-white border border-emerald-200 rounded-lg px-2.5 py-2 text-xs font-mono break-all">
              {oneTimeSecret}
            </code>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(oneTimeSecret).catch(() => {});
                setCopiedSecret(true);
                setTimeout(() => setCopiedSecret(false), 1500);
              }}
              className="min-h-[38px] px-3 rounded-lg bg-[#081525] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              {copiedSecret ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSecret ? (isArabic ? 'تم النسخ' : 'Copied') : (isArabic ? 'نسخ' : 'Copy')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Create API Key Form */}
      <form onSubmit={handleCreateKey} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
        <div className="text-xs font-black text-[#081525]">
          {isArabic ? 'إنشاء مفتاح API جديد' : 'Create new API key'}
        </div>
        <input
          type="text"
          value={keyName}
          onChange={(e) => setKeyName(e.target.value)}
          placeholder={isArabic ? 'اسم المفتاح (مثال: ربط نظام الحسابات)' : 'Key label (e.g., ERP sync)'}
          className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white text-xs"
        />
        <div className="flex flex-wrap gap-2">
          {SCOPES.map((sc) => (
            <label
              key={sc}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-mono font-bold cursor-pointer"
            >
              <input
                type="checkbox"
                checked={selectedScopes.includes(sc)}
                onChange={() => toggleScope(sc)}
                className="accent-[#08BCD4]"
              />
              <span>{sc}</span>
            </label>
          ))}
        </div>
        <button
          type="submit"
          disabled={busy || selectedScopes.length === 0}
          className="min-h-[40px] px-4 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] text-[#081525] font-extrabold text-xs inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
        >
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{isArabic ? 'إصدار مفتاح API' : 'Generate API key'}</span>
        </button>
      </form>

      {/* Existing Keys */}
      {loading ? (
        <div className="py-4 text-center text-xs text-slate-500">
          {isArabic ? 'جارٍ التحميل...' : 'Loading...'}
        </div>
      ) : (
        keys.length > 0 && (
          <div className="space-y-2">
            {keys.map((k) => (
              <div
                key={k.id}
                className="rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <strong className="text-[#081525]">{k.name}</strong>
                    <code dir="ltr" className="bg-slate-100 px-2 py-0.5 rounded font-mono text-[11px]">
                      {k.key_prefix}••••
                    </code>
                    {k.revoked_at && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                        {isArabic ? 'ملغى' : 'Revoked'}
                      </span>
                    )}
                  </div>
                  <div dir="ltr" className="text-[11px] text-slate-500 font-mono">
                    {k.scopes.join(', ')}
                  </div>
                </div>
                {!k.revoked_at && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRotate(k.id)}
                      className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{isArabic ? 'تدوير' : 'Rotate'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRevoke(k.id)}
                      className="min-h-[34px] px-2.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>{isArabic ? 'إلغاء' : 'Revoke'}</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      )}

      {/* Webhooks Section */}
      <form onSubmit={handleCreateWebhook} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
        <div className="text-xs font-black text-[#081525]">
          {isArabic ? 'إضافة Webhook موقّع (HTTPS فقط)' : 'Add signed Webhook (HTTPS only)'}
        </div>
        <input
          type="url"
          required
          dir="ltr"
          value={webhookUrl}
          onChange={(e) => setWebhookUrl(e.target.value)}
          placeholder="https://hooks.your-domain.com/daidar"
          className="w-full min-h-[40px] px-3 rounded-xl border border-slate-300 bg-white text-xs font-mono"
        />
        <div className="flex flex-wrap gap-2">
          {WEBHOOK_EVENTS.map((ev) => (
            <label
              key={ev}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-mono font-bold cursor-pointer"
            >
              <input
                type="checkbox"
                checked={selectedEvents.includes(ev)}
                onChange={() => toggleEvent(ev)}
                className="accent-[#08BCD4]"
              />
              <span>{ev}</span>
            </label>
          ))}
        </div>
        <button
          type="submit"
          disabled={busy || selectedEvents.length === 0}
          className="min-h-[40px] px-4 rounded-xl bg-[#081525] text-white font-extrabold text-xs inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isArabic ? 'إضافة Webhook' : 'Add Webhook'}</span>
        </button>

        {oneTimeWebhookSecret && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs space-y-1">
            <div className="font-bold text-emerald-900">
              {isArabic ? 'سر التوقيع (HMAC-SHA256 — يُعرض مرة واحدة):' : 'Signing secret (shown once):'}
            </div>
            <code dir="ltr" className="block font-mono break-all text-emerald-800">
              {oneTimeWebhookSecret}
            </code>
          </div>
        )}
      </form>

      {webhooks.length > 0 && (
        <div className="space-y-2">
          {webhooks.map((w) => (
            <div key={w.id} className="rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div dir="ltr" className="font-mono font-bold text-[#081525] break-all">{w.target_url}</div>
                <div dir="ltr" className="text-[11px] text-slate-500 font-mono">{w.events.join(', ')}</div>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteWebhook(w.id)}
                className="min-h-[34px] px-2.5 rounded-lg border border-rose-200 text-rose-600 font-bold cursor-pointer"
              >
                {isArabic ? 'حذف' : 'Delete'}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Safe curl example (no real secrets!) */}
      <div className="rounded-2xl bg-[#081525] text-slate-200 p-3.5 space-y-1.5">
        <div className="text-[11px] font-bold text-cyan-300">
          {isArabic ? 'مثال سريع (curl — بدون أسرار)' : 'Quick curl example (placeholder key)'}
        </div>
        <pre dir="ltr" className="text-[11px] font-mono overflow-x-auto leading-relaxed">
{`curl -H "Authorization: Bearer <YOUR_API_KEY>" \\
  "https://daidarsoluations.com/api/store/v1/products?limit=20&offset=0"`}
        </pre>
      </div>
    </section>
  );
};
