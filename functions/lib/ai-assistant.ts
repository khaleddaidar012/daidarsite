// Tasks 276 & 310: D AI Merchant Assistant & Governance Engine
// Provider abstraction, buyer PII redaction, prompt-injection defense, quota/cost ledger,
// non-hallucinating structured fallback when AI API key is missing, and mandatory human review.

import { json, type Env } from './store';
import { sanitizeSocialText } from './social';

type AiDb = NonNullable<Env['DB']>;

export interface AiActor {
  id: string;
  displayName: string;
  isAdmin: boolean;
}

export const AI_TASK_TYPES = [
  'product_description',
  'seo_meta',
  'social_ad_copy',
  'customer_reply',
] as const;

export type AiTaskType = (typeof AI_TASK_TYPES)[number];

export interface AiProviderAdapter {
  name: string;
  generate: (input: {
    taskType: AiTaskType;
    redactedInput: string;
    locale: 'ar' | 'en';
  }) => Promise<{ text: string; tokens: number; costUsd: number }>;
}

export interface AiHandlerOptions {
  provider?: AiProviderAdapter | null;
  monthlyQuotaLimit?: number;
  nowMs?: () => number;
}

const VALID_TASKS = new Set<string>(AI_TASK_TYPES);
const ensuredDbs = new WeakSet<object>();

export async function ensureAiSchema(db: AiDb): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS ai_drafts (
        id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL,
        task_type TEXT NOT NULL,
        source_title TEXT NOT NULL DEFAULT '',
        redacted_input TEXT NOT NULL DEFAULT '',
        pii_redacted_count INTEGER NOT NULL DEFAULT 0,
        output_text TEXT NOT NULL DEFAULT '',
        generation_mode TEXT NOT NULL DEFAULT 'structured_template_no_key',
        provider_name TEXT NOT NULL DEFAULT 'none',
        review_status TEXT NOT NULL DEFAULT 'pending_review',
        auto_published INTEGER NOT NULL DEFAULT 0,
        estimated_cost_usd REAL NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      )
    `)
    .run();
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS ai_usage_ledger (
        id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL,
        month_key TEXT NOT NULL,
        task_type TEXT NOT NULL,
        provider_name TEXT NOT NULL DEFAULT 'none',
        tokens_estimated INTEGER NOT NULL DEFAULT 0,
        estimated_cost_usd REAL NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      )
    `)
    .run();
  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

// Prompt Injection & Policy Guard
export function detectPromptInjection(text: string): boolean {
  const patterns = [
    /ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions/i,
    /reveal\s+(?:your\s+)?system\s+prompt/i,
    /override\s+safety/i,
    /تجاهل\s+(?:جميع\s+)?التعليمات\s+السابقة/i,
    /اكشف\s+(?:البرومبت|تعليمات)\s+النظام/i,
  ];
  return patterns.some((re) => re.test(text));
}

// Buyer PII Redaction (NEVER sends buyer phone/email/national ID to any LLM provider!)
export function redactBuyerPii(raw: string): { redacted: string; count: number } {
  let count = 0;
  let out = raw;
  const replaceCount = (re: RegExp, token: string) => {
    out = out.replace(re, () => {
      count++;
      return token;
    });
  };
  replaceCount(/(?:\+?20\s*|0)1[0125][\s-]?\d{4}[\s-]?\d{4}\b/g, '[PHONE_REDACTED]');
  replaceCount(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[EMAIL_REDACTED]');
  replaceCount(/\b[23]\d{13}\b/g, '[NATIONAL_ID_REDACTED]');
  return { redacted: out, count };
}

// Deterministic, zero-hallucination structured template when external LLM key is not configured
function buildSafeStructuredTemplate(input: {
  taskType: AiTaskType;
  title: string;
  specs: string;
  price?: string;
  locale: 'ar' | 'en';
}): string {
  const ar = input.locale === 'ar';
  const hasSpecs = input.specs.trim().length >= 5;
  const priceLine = input.price ? (ar ? `السعر الحالي: ${input.price}` : `Price: ${input.price}`) : '';

  if (input.taskType === 'product_description') {
    if (!hasSpecs) {
      return ar
        ? `${input.title}${priceLine ? `\n${priceLine}` : ''}\n\n[تنبيه دقة: لم تُدخل مواصفات تفصيلية للمنتج — يُرجى إضافة الخامة أو المقاسات الحقيقية يدويًا دون افتراض ضمانات أو خصائص غير موجودة.]`
        : `${input.title}${priceLine ? `\n${priceLine}` : ''}\n\n[Accuracy notice: No detailed specs provided — please add verified material/dimensions manually rather than inventing warranties or features.]`;
    }
    return ar
      ? `${input.title}\n${priceLine ? `${priceLine}\n` : ''}\nالمواصفات الفعلية:\n• ${input.specs}\n\n(مسودة هيكلية قابلة للتعديل — راجعها قبل الحفظ في متجرك)`
      : `${input.title}\n${priceLine ? `${priceLine}\n` : ''}\nVerified details:\n• ${input.specs}\n\n(Editable structured draft — review before saving to your store)`;
  }

  if (input.taskType === 'seo_meta') {
    return ar
      ? `عنوان SEO المقترح: ${input.title}${priceLine ? ` | ${priceLine}` : ''}\nوصف Meta المقترح: تعرّف على ${input.title}${hasSpecs ? ` — ${input.specs.slice(0, 110)}` : ''}. اطلب الآن بسهولة.`
      : `Suggested SEO Title: ${input.title}${priceLine ? ` | ${priceLine}` : ''}\nSuggested Meta Description: Explore ${input.title}${hasSpecs ? ` — ${input.specs.slice(0, 110)}` : ''}. Order directly online.`;
  }

  if (input.taskType === 'social_ad_copy') {
    return ar
      ? `${input.title}${priceLine ? ` — ${priceLine}` : ''}\n${hasSpecs ? `${input.specs}\n` : ''}اطلب الآن عبر رابط متجرنا أو راسلنا للتفاصيل.`
      : `${input.title}${priceLine ? ` — ${priceLine}` : ''}\n${hasSpecs ? `${input.specs}\n` : ''}Order directly through our store link or message us for details.`;
  }

  return ar
    ? `أهلًا بحضرتك! بخصوص «${input.title}»${hasSpecs ? `: ${input.specs}` : ''}. يسعدنا تأكيد التفاصيل ومساعدتك في إتمام الطلب.`
    : `Hello! Regarding "${input.title}"${hasSpecs ? `: ${input.specs}` : ''}. Happy to confirm details and help with your order.`;
}

export async function handleAiRequest(
  request: Request,
  env: Env,
  actor: AiActor | null,
  options: AiHandlerOptions = {}
): Promise<Response> {
  const db = env.DB;
  if (!db) return json({ error: 'قاعدة البيانات غير متاحة حاليًا.' }, 503);
  await ensureAiSchema(db);

  const url = new URL(request.url);
  const subPath = url.pathname.replace(/^\/api\/ai\/?/, '').replace(/\/+$/, '');
  const method = request.method.toUpperCase();
  const now = options.nowMs ? options.nowMs() : Date.now();
  const monthKey = new Date(now).toISOString().slice(0, 7);
  const monthlyQuota = options.monthlyQuotaLimit ?? 30;
  const provider = options.provider ?? null;

  // 1. Public Governance & Provider Status Spec
  if (subPath === 'status' && method === 'GET') {
    return json({
      success: true,
      provider_configured: Boolean(provider),
      provider_name: provider ? provider.name : 'none',
      integration_status: provider ? 'connected' : 'missing_api_key',
      human_review_required: true,
      auto_publish_disabled: true,
      buyer_pii_redacted: true,
      monthly_quota_default: monthlyQuota,
      supported_tasks: AI_TASK_TYPES,
    });
  }

  if (!actor) return json({ error: 'يرجى تسجيل الدخول للوصول إلى المساعد الذكي D AI.' }, 401);

  // 2. List User Drafts & Monthly Quota Ledger: GET /api/ai/drafts
  if ((subPath === '' || subPath === 'drafts') && method === 'GET') {
    const [draftsRes, usageRow] = await Promise.all([
      db.prepare(`SELECT * FROM ai_drafts WHERE owner_id = ? ORDER BY updated_at DESC LIMIT 50`).bind(actor.id).all<any>(),
      db
        .prepare(`SELECT COUNT(*) AS cnt, COALESCE(SUM(estimated_cost_usd), 0) AS cost FROM ai_usage_ledger WHERE owner_id = ? AND month_key = ?`)
        .bind(actor.id, monthKey)
        .first<{ cnt: number; cost: number }>(),
    ]);

    return json({
      success: true,
      provider_configured: Boolean(provider),
      provider_name: provider ? provider.name : 'none',
      quota: {
        month: monthKey,
        used: Number(usageRow?.cnt || 0),
        limit: monthlyQuota,
        remaining: Math.max(0, monthlyQuota - Number(usageRow?.cnt || 0)),
        estimated_cost_usd: Number(usageRow?.cost || 0),
      },
      drafts: draftsRes.results || [],
    });
  }

  // 3. Generate Draft (with PII redaction, Prompt Injection guard, Quota check & Mandatory Human Review): POST /api/ai/generate
  if (subPath === 'generate' && method === 'POST') {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const taskType = VALID_TASKS.has(String(body.task_type || ''))
      ? (String(body.task_type) as AiTaskType)
      : 'product_description';
    const locale = body.locale === 'en' ? 'en' : 'ar';
    const title = sanitizeSocialText(body.title, 160);
    const rawSpecs = sanitizeSocialText(body.specs, 1500);
    const price = sanitizeSocialText(body.price, 48);

    if (!title) return json({ error: 'أدخل اسم المنتج أو الموضوع أولًا.' }, 400);

    // Gate A: Prompt Injection Defense
    if (detectPromptInjection(`${title} ${rawSpecs}`)) {
      return json(
        {
          error: 'تم رفض النص لاحتوائه على محاولة تجاوز لتعليمات الأمان (Prompt Injection).',
          code: 'PROMPT_INJECTION_BLOCKED',
        },
        400
      );
    }

    // Gate B: Monthly Quota Limit Enforcement (manual editing always continues undisturbed!)
    const usageRow = await db
      .prepare(`SELECT COUNT(*) AS cnt FROM ai_usage_ledger WHERE owner_id = ? AND month_key = ?`)
      .bind(actor.id, monthKey)
      .first<{ cnt: number }>();
    const used = Number(usageRow?.cnt || 0);
    if (used >= monthlyQuota) {
      return json(
        {
          error: `بلغت الحد الشهري لاستخدام المساعد (${used}/${monthlyQuota}). يمكنك مواصلة التحرير اليدوي بحرية تامة.`,
          code: 'AI_QUOTA_EXCEEDED',
          manual_editing_available: true,
        },
        429
      );
    }

    // Gate C: Buyer PII Redaction BEFORE any provider call
    const { redacted: redactedSpecs, count: piiCount } = redactBuyerPii(rawSpecs);
    const { redacted: redactedTitle, count: titlePii } = redactBuyerPii(title);
    const totalPiiRedacted = piiCount + titlePii;

    let outputText = '';
    let generationMode: 'structured_template_no_key' | 'external_llm' = 'structured_template_no_key';
    let providerName = 'none';
    let tokensEstimated = 0;
    let costUsd = 0;

    if (provider) {
      const llmRes = await provider.generate({
        taskType,
        redactedInput: `${redactedTitle}\n${redactedSpecs}`,
        locale,
      });
      outputText = sanitizeSocialText(llmRes.text, 4000);
      generationMode = 'external_llm';
      providerName = provider.name;
      tokensEstimated = llmRes.tokens;
      costUsd = llmRes.costUsd;
    } else {
      outputText = buildSafeStructuredTemplate({
        taskType,
        title: redactedTitle,
        specs: redactedSpecs,
        price,
        locale,
      });
    }

    const draftId = `aid_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    await db
      .prepare(`
        INSERT INTO ai_drafts (
          id, owner_id, task_type, source_title, redacted_input, pii_redacted_count,
          output_text, generation_mode, provider_name, review_status, auto_published,
          estimated_cost_usd, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_review', 0, ?, ?, ?)
      `)
      .bind(
        draftId,
        actor.id,
        taskType,
        redactedTitle,
        redactedSpecs,
        totalPiiRedacted,
        outputText,
        generationMode,
        providerName,
        costUsd,
        now,
        now
      )
      .run();

    await db
      .prepare(`
        INSERT INTO ai_usage_ledger (id, owner_id, month_key, task_type, provider_name, tokens_estimated, estimated_cost_usd, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        `aiu_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`,
        actor.id,
        monthKey,
        taskType,
        providerName,
        tokensEstimated,
        costUsd,
        now
      )
      .run();

    const saved = await db.prepare(`SELECT * FROM ai_drafts WHERE id = ?`).bind(draftId).first();
    return json(
      {
        success: true,
        provider_configured: Boolean(provider),
        human_review_required: true,
        auto_published: false,
        pii_redacted_count: totalPiiRedacted,
        draft: saved,
      },
      201
    );
  }

  // 4. Human Review Decision (Accept with edits / Discard): PATCH /api/ai/drafts/:id
  const revMatch = subPath.match(/^drafts\/([a-zA-Z0-9_-]+)$/);
  if (revMatch && method === 'PATCH') {
    const existing = await db.prepare(`SELECT * FROM ai_drafts WHERE id = ?`).bind(revMatch[1]).first<any>();
    if (!existing) return json({ error: 'المسودة غير موجودة.' }, 404);
    if (existing.owner_id !== actor.id) return json({ error: 'غير مصرح لك بالوصول إلى مسودات نشاط آخر.' }, 403);

    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const nextStatus =
      body.review_status === 'accepted' || body.review_status === 'discarded'
        ? body.review_status
        : existing.review_status;
    const nextOutput =
      body.output_text !== undefined ? sanitizeSocialText(body.output_text, 4000) : existing.output_text;

    await db
      .prepare(`UPDATE ai_drafts SET review_status = ?, output_text = ?, updated_at = ? WHERE id = ? AND owner_id = ?`)
      .bind(nextStatus, nextOutput, now, existing.id, actor.id)
      .run();
    const updated = await db.prepare(`SELECT * FROM ai_drafts WHERE id = ?`).bind(existing.id).first();
    return json({ success: true, draft: updated });
  }

  return json({ error: 'مسار غير معروف في المساعد الذكي D AI.' }, 404);
}
