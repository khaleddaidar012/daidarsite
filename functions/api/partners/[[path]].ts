import { croPreviewEnv } from '../../../shared/cro-preview';
import { ecoUser } from '../../../shared/ecosystem';
import { authenticated, hash, json, sameOrigin, type Env } from '../../lib/store';
import {
  adminOverridePartnerLevel,
  ensurePartnersLevelsSchema,
  getAdminPartnerLevelsReport,
  getOrCreatePartnerProfile,
  getPartnerJourneyPayload,
  handleCommissionRefundOrCancel,
  previewPartnerRulesImpact,
  qualifyPartnerCustomer,
  recordPartnerCommission,
  savePartnerLevelsVersioned,
} from '../../lib/partners-levels';
import {
  adminUpsertAcademyArticle,
  ensurePartnersAcademySchema,
  getAcademyOverviewForPartner,
  getAdminAcademyOverview,
  saveAcademyArticleProgress,
  submitAcademyQuizAttempt,
  toggleAcademyBookmark,
  updateAcademyChecklistItem,
} from '../../lib/partners-academy';

function readCookie(request: Request, name: string): string {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return rest.join('=');
  }
  return '';
}

async function resolvePartnerIdentity(
  request: Request,
  env: Env
): Promise<{ globalUserId: string; email: string; name: string; isPlatformAdmin: boolean } | null> {
  if (env.ECOSYSTEM_DB) {
    const eco = await ecoUser(request, env).catch(() => null);
    if (eco) {
      return {
        globalUserId: eco.id,
        email: eco.email,
        name: eco.name || eco.email,
        isPlatformAdmin: Boolean(eco.platform_admin),
      };
    }
  }
  if (env.DB) {
    const hubToken = readCookie(request, 'daidar_hub_session');
    if (hubToken) {
      const row = await env.DB.prepare(
        'SELECT u.id, u.email, u.name FROM hub_sessions s JOIN hub_users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > ? AND u.active = 1 LIMIT 1'
      )
        .bind(await hash(hubToken), Date.now())
        .first<{ id: string; email: string; name: string }>();
      if (row) {
        return {
          globalUserId: `hub:${row.id}`,
          email: row.email,
          name: row.name || row.email,
          isPlatformAdmin: false,
        };
      }
    }
  }
  return null;
}

async function resolveSuperAdmin(request: Request, env: Env): Promise<{ id: string } | null> {
  if (env.ECOSYSTEM_DB) {
    const eco = await ecoUser(request, env).catch(() => null);
    if (eco?.platform_admin) return { id: eco.email || eco.id };
  }
  if (await authenticated(request, env).catch(() => false)) {
    return { id: env.ADMIN_EMAIL || 'super_admin' };
  }
  return null;
}

export async function onRequest({ request, env: rawEnv }: { request: Request; env: Env }) {
  const url = new URL(request.url);
  const env = croPreviewEnv(rawEnv, url.origin);
  if (!env.DB) {
    return json({ error: 'قاعدة البيانات غير متاحة حاليًا.' }, 503);
  }

  const db = env.DB;
  const path = url.pathname.replace(/^\/api\/partners\/?/, '').replace(/\/$/, '');
  const method = request.method;
  const locale: 'ar' | 'en' = url.searchParams.get('locale') === 'en' ? 'en' : 'ar';

  try {
    if (method !== 'GET' && !sameOrigin(request)) {
      return json({ error: 'طلب غير مسموح به' }, 403);
    }

    // ── SUPER ADMIN ROUTES (Strictly gated on server-side Super Admin authorization) ──
    if (path.startsWith('admin/')) {
      const admin = await resolveSuperAdmin(request, env);
      if (!admin) {
        return json({ error: 'هذه الصلاحية مخصصة للإدارة العليا (Super Admin) فقط.' }, 403);
      }

      if (path === 'admin/report' && method === 'GET') {
        const report = await getAdminPartnerLevelsReport(db);
        return json({ success: true, ...report });
      }

      if (path === 'admin/levels/preview-impact' && method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as any;
        const preview = await previewPartnerRulesImpact(db, body.levels, body.settings);
        if (!preview.ok) return json({ error: preview.error }, 400);
        return json({ success: true, preview: preview.preview });
      }

      if (path === 'admin/levels' && method === 'PUT') {
        const body = (await request.json().catch(() => ({}))) as any;
        const res = await savePartnerLevelsVersioned(
          db,
          body.levels,
          body.settings,
          String(body.summary_note || ''),
          admin.id
        );
        if (!res.ok) return json({ error: res.error }, res.status);
        return json({ success: true, rule_version: res.rule_version, impact: res.impact });
      }

      const overrideMatch = path.match(/^admin\/partners\/([^/]+)\/override$/);
      if (overrideMatch && method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as any;
        const res = await adminOverridePartnerLevel(db, {
          partnerId: overrideMatch[1],
          targetLevelId: body.target_level_id,
          fraudReviewFlag: typeof body.fraud_review_flag === 'boolean' ? body.fraud_review_flag : undefined,
          reason: String(body.reason || ''),
          adminId: admin.id,
        });
        if (!res.ok) return json({ error: res.error }, res.status);
        return json({ success: true });
      }

      const qualifyMatch = path.match(/^admin\/partners\/([^/]+)\/qualify-sale$/);
      if (qualifyMatch && method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as any;
        const partnerId = qualifyMatch[1];
        const customerGlobalUserId = String(body.customer_global_user_id || '').trim();
        const paymentId = String(body.payment_id || `pay-${crypto.randomUUID().slice(0, 8)}`).trim();
        const grossAmount = Number(body.gross_amount || 0);
        if (!customerGlobalUserId || !Number.isFinite(grossAmount) || grossAmount <= 0) {
          return json({ error: 'بيانات العميل أو المبلغ غير صالحة' }, 400);
        }
        const commRes = await recordPartnerCommission(db, {
          partnerId,
          customerGlobalUserId,
          serviceKey: String(body.service_key || 'matjari'),
          paymentId,
          paymentType: body.payment_type === 'renewal' ? 'renewal' : 'initial',
          grossAmount,
          currency: String(body.currency || 'EGP'),
          entitlementEndAt: body.entitlement_end_at || null,
        });
        const qualRes = await qualifyPartnerCustomer(db, {
          partnerId,
          customerGlobalUserId,
          customerEmail: body.customer_email || null,
          serviceKey: String(body.service_key || 'matjari'),
          paymentId,
          paidAmount: grossAmount,
          currency: String(body.currency || 'EGP'),
          paymentConfirmed: body.payment_confirmed !== false,
          refundWindowElapsed: body.refund_window_elapsed !== false,
          isTestOrFakeAccount: Boolean(body.is_test_account),
          entitlementEndAt: body.entitlement_end_at || undefined,
        });
        return json({ success: true, commission: commRes, qualification: qualRes });
      }

      if (path === 'admin/commissions/refund' && method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as any;
        const paymentId = String(body.payment_id || '').trim();
        const status = body.status === 'cancelled' ? 'cancelled' : 'refunded';
        const reason = String(body.reason || '').trim();
        if (!paymentId || reason.length < 3) {
          return json({ error: 'أدخل معرّف الدفعة وسبب الاسترداد/الإلغاء' }, 400);
        }
        const res = await handleCommissionRefundOrCancel(db, { paymentId, status, reason, actorId: admin.id });
        return json({ success: true, ...res });
      }

      if (path === 'admin/academy' && method === 'GET') {
        const overview = await getAdminAcademyOverview(db);
        return json({ success: true, ...overview });
      }

      if (path === 'admin/academy/articles' && method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as any;
        const res = await adminUpsertAcademyArticle(db, body);
        if (!res.ok) return json({ error: res.error }, res.status);
        return json({ success: true, id: res.id, slug: res.slug });
      }

      return json({ error: 'مسار الإدارة غير موجود' }, 404);
    }

    // ── PARTNER PORTAL ROUTES (Authenticated Daidar Hub User) ──
    const identity = await resolvePartnerIdentity(request, env);
    if (!identity) {
      return json({ error: 'يرجى تسجيل الدخول في دعيدر هب للوصول إلى برنامج الشركاء.' }, 401);
    }

    await ensurePartnersLevelsSchema(db);
    const partner = await getOrCreatePartnerProfile(
      db,
      {
        globalUserId: identity.globalUserId,
        email: identity.email,
        name: identity.name,
        country: request.headers.get('CF-IPCountry') || 'EG',
      },
      url.origin,
      locale
    );

    // Explicitly block any partner-side tampering with level/commission rate (LEVEL-018)
    if (path === 'level' || path === 'commission-rate') {
      return json({ error: 'لا يُسمح بتعديل المستوى أو نسبة العمولة من حساب المسوّق.' }, 403);
    }

    if (path === 'journey' && method === 'GET') {
      const journey = await getPartnerJourneyPayload(db, partner);
      return json({ success: true, ...journey });
    }

    if (path === 'notifications/read' && method === 'POST') {
      await db.prepare('UPDATE partner_notifications SET is_read = 1 WHERE partner_id = ?').bind(partner.id).run();
      return json({ success: true });
    }

    if (path === 'welcome/dismiss' && method === 'POST') {
      await db
        .prepare("UPDATE partners SET academy_welcome_dismissed = 1, updated_at = datetime('now') WHERE id = ?")
        .bind(partner.id)
        .run();
      return json({ success: true });
    }

    if (path === 'academy' && method === 'GET') {
      await ensurePartnersAcademySchema(db);
      const academy = await getAcademyOverviewForPartner(db, partner.id, partner.referral_url);
      return json({ success: true, partner, ...academy });
    }

    if (path === 'academy/progress' && method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as any;
      if (!body?.article_id || typeof body.article_id !== 'string') {
        return json({ error: 'معرّف المقال مطلوب' }, 400);
      }
      const progress = await saveAcademyArticleProgress(db, partner.id, {
        articleId: body.article_id,
        markCompleted: body.mark_completed === true,
        scrollPercent: Number(body.scroll_percent || 0),
        lastPosition: Number(body.last_position || 0),
        activeSecondsDelta: Number(body.active_seconds_delta || 0),
      });
      return json({ success: true, progress });
    }

    if (path === 'academy/bookmark' && method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as any;
      if (!body?.article_id || typeof body.article_id !== 'string') {
        return json({ error: 'معرّف المقال مطلوب' }, 400);
      }
      const result = await toggleAcademyBookmark(db, partner.id, body.article_id);
      return json({ success: true, ...result });
    }

    if (path === 'academy/quiz/submit' && method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as any;
      if (!body?.quiz_id || typeof body.quiz_id !== 'string' || typeof body.answers !== 'object') {
        return json({ error: 'بيانات الاختبار غير مكتملة' }, 400);
      }
      const res = await submitAcademyQuizAttempt(db, partner.id, body.quiz_id, body.answers);
      if (!res.ok) return json({ error: res.error }, res.status);
      return json({ success: true, result: res.result });
    }

    if (path === 'academy/checklist' && method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as any;
      if (!body?.item_key || typeof body.item_key !== 'string') {
        return json({ error: 'عنصر الخطة مطلوب' }, 400);
      }
      const res = await updateAcademyChecklistItem(db, partner.id, {
        itemKey: body.item_key,
        isCompleted: typeof body.is_completed === 'boolean' ? body.is_completed : undefined,
        customTarget: typeof body.custom_target === 'number' ? body.custom_target : undefined,
      });
      if (!res.ok) return json({ error: res.error }, res.status);
      return json({ success: true, ...res });
    }

    return json({ error: 'المسار غير موجود' }, 404);
  } catch (err) {
    console.error('[partners-api] error', err);
    return json({ error: 'حدث خطأ أثناء معالجة طلب شركاء دعيدر.' }, 500);
  }
}
