import { managePublicAssessments } from '../../lib/public-assessments';
import { growthContextFromCookies } from '../../../shared/growth-context';
import { partnerReferralCode } from '../../../shared/partner-referral';
import { activeInviter, friendSummary, validFriendCode } from '../../lib/partner-friends';
import { partnerInbox, readPartnerNotice, unreadPartnerCount, visitNotice } from '../../lib/partner-notifications';
import { partnerCustomerStores } from '../../lib/partner-customer-stores';
import { adminEmployeeInviteTotals, ensureEmployeeInvites, validEmployeeInvite } from '../../lib/employee-partner-invites';
import { academyLibrary } from '../../lib/academy-library';
import { croPreviewEnv } from '../../../shared/cro-preview';
import { ecoUser } from '../../../shared/ecosystem';
import { authenticated, hash, json, sameOrigin, type Env } from '../../lib/store';
import {
  adminOverridePartnerLevel,
  adminReviewPartnerApproval,
  ensurePartnersLevelsSchema,
  getAdminPartnerDetail,
  getAdminPartnerLevelsReport,
  getOrCreatePartnerProfile,
  getPartnerJourneyPayload,
  partnerVisitDay,
  handleCommissionRefundOrCancel,
  previewPartnerRulesImpact,
  qualifyPartnerCustomer,
  recordPartnerCommission,
  savePartnerLevelsVersioned,
  submitPartnerVerification,
} from '../../lib/partners-levels';
import {
  adminUpsertAcademyArticle,
  ensurePartnersAcademySchema,
  getAcademyOverviewForPartner,
  getAdminAcademyOverview,
  getAcademyLearnerProgress,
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

function decodeBase64ToBytes(raw: string): Uint8Array {
  const cleaned = raw.includes(',') ? raw.slice(raw.indexOf(',') + 1) : raw;
  const bin = atob(cleaned.replace(/\s+/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

const ALLOWED_KYC_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

async function serveVerificationFile(db: any, env: Env, fileId: string, requiredPartnerId?: string): Promise<Response> {
  await ensurePartnersLevelsSchema(db);
  const row = (await db
    .prepare('SELECT id, partner_id, mime_type, storage_type, object_key, data_base64 FROM partner_verification_files WHERE id = ? LIMIT 1')
    .bind(fileId)
    .first()) as Record<string, any> | null;
  if (!row) return json({ error: 'الملف غير موجود' }, 404);
  if (requiredPartnerId && String(row.partner_id) !== requiredPartnerId) {
    return json({ error: 'غير مصرح بالوصول لهذا الملف' }, 403);
  }
  const mime = ALLOWED_KYC_MIMES.has(String(row.mime_type)) ? String(row.mime_type) : 'image/jpeg';
  const headers = {
    'Content-Type': mime,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  };
  if (row.storage_type === 'r2' && row.object_key && env.HUB_FILES) {
    const obj = await env.HUB_FILES.get(String(row.object_key));
    if (obj) return new Response(obj.body, { status: 200, headers });
  }
  if (row.data_base64) {
    const bytes = decodeBase64ToBytes(String(row.data_base64));
    return new Response(bytes.buffer as ArrayBuffer, { status: 200, headers });
  }
  return json({ error: 'تعذر قراءة الملف' }, 404);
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

    // Public landing: never provision a profile, qualify a customer or create a commission.
    if (path === 'referral-visit') {
      if (method !== 'POST') return json({ error: 'Method unavailable' }, 405);
      const headers = new Headers({ 'Cache-Control': 'private, no-store' });
      const done = () => new Response(null, { status: 204, headers });
      const code = partnerReferralCode(url.searchParams.get('ref'));
      if (!code || request.headers.get('Sec-Fetch-Site') === 'cross-site' ||
          /bot|crawler|spider|facebookexternalhit|preview|headless/i.test(request.headers.get('User-Agent') || '')) return done();

      // Bound requests independently of the visitor-controlled analytics session.
      const ip = request.headers.get('CF-Connecting-IP');
      if (ip) {
        const now = Date.now();
        const key = 'partner-visit:' + await hash([url.origin, ip, Math.floor(now / 60000)].join(':'));
        const bucket = await db.prepare(`INSERT INTO login_attempts(key, attempts, expires_at) VALUES (?, 1, ?)
          ON CONFLICT(key) DO UPDATE SET attempts = attempts + 1 RETURNING attempts`)
          .bind(key, now + 120000).first<{ attempts: number }>();
        if ((bucket?.attempts ?? 0) > 60) return json({ error: 'Too many requests' }, 429);
        if (bucket?.attempts === 1) await db.prepare("DELETE FROM login_attempts WHERE expires_at <= ? AND key LIKE 'partner-visit:%'").bind(now).run();
      }

      const owner = await db.prepare(`SELECT id, global_user_id, email FROM partners
        WHERE referral_code = ? AND status = 'active' AND approval_status = 'approved'`)
        .bind(code).first<{ id: string; global_user_id: string; email: string }>();
      if (!owner) return done();
      const visitor = await resolvePartnerIdentity(request, env);
      if (visitor && (visitor.globalUserId === owner.global_user_id ||
          visitor.email.trim().toLowerCase() === owner.email.trim().toLowerCase())) return done();

      // Preserve a validated invitation across login separately from store-reward codes.
      headers.set('Set-Cookie', `daidar_partner_ref=${code}; Path=/api; Max-Age=2592000; HttpOnly; SameSite=Lax${url.protocol === 'https:' ? '; Secure' : ''}`);
      const context = growthContextFromCookies(request.headers.get('Cookie') || '');
      if (!context) return done();
      await ensurePartnersLevelsSchema(db);
      const session = await hash([url.origin, owner.id, context.session].join(':'));
      await db.batch([
        visitNotice(db, owner.id, code, url.origin, session),
        db.prepare(`INSERT OR IGNORE INTO partner_referral_visits(scope, partner_id, session_hash, day)
          SELECT ?, id, ?, ? FROM partners WHERE id = ? AND referral_code = ?
          AND status = 'active' AND approval_status = 'approved'`)
          .bind(url.origin, session, partnerVisitDay(), owner.id, code),
      ]);
      return done();
    }

    // ── SUPER ADMIN ROUTES (Strictly gated on server-side Super Admin authorization) ──
    if (path.startsWith('admin/')) {
      const admin = await resolveSuperAdmin(request, env);
      if (!admin) {
        return json({ error: 'هذه الصلاحية مخصصة للإدارة العليا (Super Admin) فقط.' }, 403);
      }

      if (path === 'admin/report' && method === 'GET') {
        const report = await getAdminPartnerLevelsReport(db);
        return json({ success: true, ...report, employee_referrals: await adminEmployeeInviteTotals(db) });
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

      const detailMatch = path.match(/^admin\/partners\/([^/]+)$/);
      if (detailMatch && method === 'GET') {
        const detail = await getAdminPartnerDetail(db, decodeURIComponent(detailMatch[1]), url.origin, locale);
        if (!detail) return json({ error: 'حساب الشريك غير موجود' }, 404);
        return json({ success: true, detail });
      }

      const approvalMatch = path.match(/^admin\/partners\/([^/]+)\/approval$/);
      if (approvalMatch && method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as any;
        const decision = String(body.decision || '').trim();
        if (!['approve', 'reject', 'suspend', 'reactivate'].includes(decision)) {
          return json({ error: 'قرار غير صالح' }, 400);
        }
        const res = await adminReviewPartnerApproval(db, {
          partnerId: decodeURIComponent(approvalMatch[1]),
          decision: decision as 'approve' | 'reject' | 'suspend' | 'reactivate',
          reason: String(body.reason || ''),
          adminId: admin.id,
        });
        if (!res.ok) return json({ error: res.error }, res.status);
        return json({ success: true });
      }

      const adminFileMatch = path.match(/^admin\/verification-file\/([^/]+)$/);
      if (adminFileMatch && method === 'GET') {
        return serveVerificationFile(db, env, decodeURIComponent(adminFileMatch[1]));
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
        const paymentId = String(body.payment_id || '').trim();
        const grossAmount = Number(body.gross_amount || 0);
        if (!paymentId || !customerGlobalUserId || !Number.isFinite(grossAmount) || grossAmount <= 0) {
          return json({ error: 'بيانات العميل أو المبلغ غير صالحة' }, 400);
        }
        // The previous route wrote a confirmed commission before checking tests and pending sales.
        if (body.payment_confirmed !== true || body.refund_window_elapsed !== true || body.is_test_account) {
          return json({ error: 'يلزم تأكيد دفعة حقيقية وانتهاء فترة المراجعة قبل اعتماد العمولة.' }, 400);
        }
        const owner = await db.prepare('SELECT global_user_id,email FROM partners WHERE id=?')
          .bind(partnerId).first<{global_user_id:string; email:string}>();
        if (!owner || owner.global_user_id === customerGlobalUserId ||
            owner.email.trim().toLowerCase() === String(body.customer_email || '').trim().toLowerCase()) {
          return json({ error: 'بيانات الشريك أو العميل غير مؤهلة.' }, 400);
        }
        const commRes = await recordPartnerCommission(db, {
          eligibleForFriendReward: true,
          partnerId,
          customerGlobalUserId,
          serviceKey: String(body.service_key || 'matjari'),
          paymentId,
          paymentType: body.payment_type === 'renewal' ? 'renewal' : 'initial',
          grossAmount,
          currency: String(body.currency || 'EGP'),
          entitlementEndAt: body.entitlement_end_at || null,
        });
        if (!commRes.recorded) return json({ success: false, commission: commRes }, commRes.reason === 'payment_conflict' ? 409 : 400);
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

      if (path === 'admin/academy/progress' && method === 'GET') return json(await getAcademyLearnerProgress(db), 200, { 'Cache-Control': 'private, no-store' });
      if (path === 'admin/assessments') return await managePublicAssessments(request, db);
      if (path === 'admin/academy/library' || path.startsWith('admin/academy/library/')) {
        await ensurePartnersAcademySchema(db);
        return await academyLibrary(request, db, path.slice('admin/academy/'.length));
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

    if (method === 'GET' && path.startsWith('friend/')) {
      const code = path.slice('friend/'.length);
      if (!validFriendCode(code)) return json({ error: 'رابط الدعوة غير صالح.' }, 404);
      await ensurePartnersLevelsSchema(db);
      if (!await activeInviter(db, code)) return json({ error: 'الدعوة غير متاحة.' }, 404);
      const existing = readCookie(request, 'daidar_friend_invite');
      const destination = '/' + locale + '/hub/partners';
      const identity = await resolvePartnerIdentity(request, env);
      const location = identity ? destination : '/' + locale + '/hub/login?' + new URLSearchParams({ mode: 'signup', return_to: destination });
      const headers = new Headers({ Location: location, 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' });
      if (!validFriendCode(existing) || !await activeInviter(db, existing)) {
        headers.set('Set-Cookie', `daidar_friend_invite=${code}; Path=/api/partners; HttpOnly; SameSite=Lax; Max-Age=2592000${url.protocol === 'https:' ? '; Secure' : ''}`);
      }
      return new Response(null, { status: 302, headers });
    }

    if (method === 'GET' && path.startsWith('invite/')) {
      const code = path.slice('invite/'.length);
      if (!validEmployeeInvite(code)) return json({ error: 'رابط الإحالة غير صالح.' }, 404);
      await ensureEmployeeInvites(db);
      const active = await db.prepare('SELECT i.code FROM employee_partner_invites i JOIN employees e ON e.id=i.employee_id AND e.active=1 WHERE i.code=?').bind(code).first();
      if (!active) return json({ error: 'رابط الإحالة غير متاح.' }, 404);
      const location = '/'+locale+'/hub/login?' + new URLSearchParams({ mode: 'signup', return_to: '/'+locale+'/hub/partners' });
      return new Response(null, { status: 302, headers: { Location: location, 'Cache-Control': 'no-store', 'Set-Cookie': 'daidar_employee_invite=' + code + '; Path=/api/partners; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000' } });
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
        isPlatformAdmin: identity.isPlatformAdmin,
      },
      url.origin,
      locale,
      readCookie(request, 'daidar_employee_invite'),
      readCookie(request, 'daidar_friend_invite')
    );

    if (path === 'customer-stores') return await partnerCustomerStores(request, env, partner, locale);

    // Explicitly block any partner-side tampering with level/commission rate (LEVEL-018)
    if (path === 'level' || path === 'commission-rate') {
      return json({ error: 'لا يُسمح بتعديل المستوى أو نسبة العمولة من حساب المسوّق.' }, 403);
    }

    if (path === 'verification/upload' && method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as any;
      const docSide = body.doc_side === 'id_back' ? 'id_back' : 'id_front';
      const mimeType = String(body.mime_type || '').toLowerCase();
      const rawData = String(body.data_base64 || '');
      if (!ALLOWED_KYC_MIMES.has(mimeType)) {
        return json({ error: 'يرجى رفع صورة بصيغة JPG أو PNG أو WebP فقط.' }, 400);
      }
      const pureBase64 = rawData.includes(',') ? rawData.slice(rawData.indexOf(',') + 1) : rawData;
      if (!pureBase64 || pureBase64.length > 900_000) {
        return json({ error: 'حجم الصورة كبير جدًا — يرجى اختيار صورة أصغر من 600 كيلوبايت.' }, 400);
      }
      let bytes: Uint8Array;
      try {
        bytes = decodeBase64ToBytes(pureBase64);
      } catch {
        return json({ error: 'ملف الصورة غير صالح.' }, 400);
      }
      if (bytes.byteLength < 500 || bytes.byteLength > 650_000) {
        return json({ error: 'حجم الصورة غير مسموح به (الحد الأقصى 600 كيلوبايت).' }, 400);
      }

      const fileId = `pvf-${crypto.randomUUID().slice(0, 14)}`;
      const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
      let storageType: 'r2' | 'inline' = 'inline';
      let objectKey: string | null = null;
      let storedBase64: string | null = pureBase64;

      if (env.HUB_FILES) {
        try {
          objectKey = `partners/kyc/${partner.id}/${fileId}.${ext}`;
          await env.HUB_FILES.put(objectKey, bytes.buffer as ArrayBuffer, {
            httpMetadata: { contentType: mimeType },
          });
          storageType = 'r2';
          storedBase64 = null;
        } catch {
          storageType = 'inline';
          objectKey = null;
          storedBase64 = pureBase64;
        }
      }

      await db
        .prepare(`
          INSERT INTO partner_verification_files (
            id, partner_id, doc_side, mime_type, size_bytes, storage_type, object_key, data_base64
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .bind(fileId, partner.id, docSide, mimeType, bytes.byteLength, storageType, objectKey, storedBase64)
        .run();

      return json({ success: true, file_id: fileId, doc_side: docSide });
    }

    if (path === 'verification/submit' && method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as any;
      const res = await submitPartnerVerification(db, partner.id, body, url.origin, locale);
      if (!res.ok) return json({ error: res.error }, res.status);
      return json({ success: true, partner: res.partner });
    }

    const ownFileMatch = path.match(/^verification-file\/([^/]+)$/);
    if (ownFileMatch && method === 'GET') {
      return serveVerificationFile(db, env, decodeURIComponent(ownFileMatch[1]), partner.id);
    }

    if (path === 'journey' && method === 'GET') {
      const journey = await getPartnerJourneyPayload(db, partner, url.origin);
      const friend_invite = partner.status === 'active' && partner.approval_status === 'approved'
        ? await friendSummary(db, partner.id, url.origin, locale) : null;
      const clearInvite = readCookie(request, 'daidar_friend_invite');
      return json({ success: true, is_platform_admin: identity.isPlatformAdmin, ...journey, friend_invite }, 200,
        clearInvite ? { 'Set-Cookie': 'daidar_friend_invite=; Path=/api/partners; HttpOnly; SameSite=Lax; Max-Age=0' } : {});
    }

    if (path === 'notifications/count' && method === 'GET') {
      return json({ unread_count: await unreadPartnerCount(db, partner.id, url.origin) },
        200, { 'Cache-Control': 'private, no-store' });
    }

    if (path === 'notifications' && method === 'GET') {
      const offset = Number(url.searchParams.get('offset') || 0);
      if (!Number.isSafeInteger(offset) || offset < 0) return json({ error: 'Invalid offset' }, 400);
      return json(await partnerInbox(db, partner.id, url.origin, url.searchParams.get('read') === '1', offset),
        200, { 'Cache-Control': 'private, no-store' });
    }

    if (path === 'notifications/read' && method === 'POST') {
      const body = await request.json().catch(() => null) as { id?: unknown } | null;
      if (typeof body?.id !== 'string' || !body.id.trim() || body.id.length > 150) {
        return json({ error: 'Notification ID required' }, 400);
      }
      const saved = await readPartnerNotice(db, partner.id, url.origin, body.id);
      return saved ? json({ success: true }) : json({ error: 'Notification not found' }, 404);
    }

    if (path === 'welcome/dismiss' && method === 'POST') {
      await db
        .prepare("UPDATE partners SET academy_welcome_dismissed = 1, updated_at = datetime('now') WHERE id = ?")
        .bind(partner.id)
        .run();
      return json({ success: true });
    }

    if ((path === 'academy' || path.startsWith('academy/')) && partner.approval_status !== 'approved' && !identity.isPlatformAdmin) {
      return json({ error: 'الأكاديمية متاحة للحسابات المعتمدة فقط.' }, 403, { 'Cache-Control': 'private, no-store' });
    }
    if (path === 'academy/library' || path.startsWith('academy/library/')) {
      return await academyLibrary(request, db, path.slice('academy/'.length), { kind: 'partner', id: partner.id });
    }
    if (path === 'academy' && method === 'GET') {
      await ensurePartnersAcademySchema(db);
      const academy = await getAcademyOverviewForPartner(db, partner.id, partner.referral_url);
      return json({ success: true, partner, ...academy }, 200, { 'Cache-Control': 'private, no-store' });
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
      if (!progress) return json({ error: 'المقال غير متاح' }, 404);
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
