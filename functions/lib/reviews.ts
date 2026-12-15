import { hash, json, sameOrigin, type Env } from './store'
import { recordAdminNotification } from './notifications'

export const REVIEW_INVITE_CODE = 'dr9x4k-7m2p'

export interface ClientReviewRow {
  id: string
  client_name: string
  client_company: string
  client_role: string
  company_logo: string
  rating: number
  comment: string
  comment_en: string
  project_id: string
  project_slug: string
  featured: number
  sort_order: number
  status: 'published' | 'hidden' | 'archived'
  visible: number
  source_url: string
  created_at: number
}

const isUuid = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9-]{36}$/i.test(value)

function validLogo(value: unknown): boolean {
  if (typeof value !== 'string' || !value.trim()) return true
  if (value.length > 600_000) return false
  if (value.startsWith('/portfolio/') || value.startsWith('/assets/')) return true
  if (/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(value)) return true
  try {
    const u = new URL(value)
    return u.protocol === 'https:' && !u.username && !u.password
  } catch {
    return false
  }
}

export async function ensureReviews(env: Env) {
  await env.DB!.batch([
    env.DB!.prepare(
      'CREATE TABLE IF NOT EXISTS client_reviews(id TEXT PRIMARY KEY,client_name TEXT NOT NULL,client_role TEXT NOT NULL,rating INTEGER NOT NULL CHECK(rating>=1 AND rating<=5),comment TEXT NOT NULL,visible INTEGER NOT NULL DEFAULT 1 CHECK(visible IN(0,1)),created_at INTEGER NOT NULL)'
    ),
    env.DB!.prepare(
      'CREATE INDEX IF NOT EXISTS client_reviews_visible_created ON client_reviews(visible,created_at DESC)'
    ),
  ])

  const info = await env.DB!.prepare('PRAGMA table_info(client_reviews)').all<{ name: string }>()
  const existing = new Set((info.results || []).map((c) => c.name))
  const additions: Array<[string, string]> = [
    ['client_company', "TEXT NOT NULL DEFAULT ''"],
    ['company_logo', "TEXT NOT NULL DEFAULT ''"],
    ['comment_en', "TEXT NOT NULL DEFAULT ''"],
    ['project_id', "TEXT NOT NULL DEFAULT ''"],
    ['project_slug', "TEXT NOT NULL DEFAULT ''"],
    ['featured', 'INTEGER NOT NULL DEFAULT 0 CHECK(featured IN (0,1))'],
    ['sort_order', 'INTEGER NOT NULL DEFAULT 0'],
    ['status', "TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published','hidden','archived'))"],
    ['source_url', "TEXT NOT NULL DEFAULT ''"],
  ]
  for (const [col, def] of additions) {
    if (!existing.has(col)) {
      try {
        await env.DB!.prepare(`ALTER TABLE client_reviews ADD COLUMN ${col} ${def}`).run()
      } catch (err) {
        if (!(err instanceof Error && /duplicate column name/i.test(err.message))) throw err
      }
    }
  }
}

export async function listPublicReviews(env: Env) {
  if (!env.DB) return json({ reviews: [], stats: { count: 0, average: 0 } })
  await ensureReviews(env)
  const rows = await env.DB.prepare(
    `SELECT id,client_name,client_company,client_role,company_logo,rating,comment,comment_en,project_id,project_slug,featured,sort_order,status,source_url,created_at
     FROM client_reviews
     WHERE visible=1 AND status='published'
     ORDER BY featured DESC, sort_order ASC, created_at DESC
     LIMIT 60`
  ).all<ClientReviewRow>()
  const reviews = rows.results || []
  const count = reviews.length
  const average = count
    ? Math.round((reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / count) * 10) / 10
    : 0
  return json({ reviews, stats: { count, average } })
}

export async function submitPublicReview(request: Request, env: Env) {
  if (!sameOrigin(request)) return json({ error: 'طلب غير مسموح' }, 403)
  if (!env.DB) return json({ error: 'قاعدة البيانات غير مهيأة حاليًا' }, 503)

  const raw = await request.text()
  if (raw.length > 6000) return json({ error: 'الطلب كبير جدًا' }, 413)

  let body: Record<string, unknown>
  try {
    body = JSON.parse(raw)
  } catch {
    return json({ error: 'بيانات غير صحيحة' }, 400)
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return json({ error: 'بيانات غير صحيحة' }, 422)
  }

  // Honeypot anti-bot field
  if (typeof body.website_url === 'string' && body.website_url.trim().length > 0) {
    return json({ success: true })
  }

  if (body.invite_code !== REVIEW_INVITE_CODE) {
    return json({ error: 'رابط تسجيل الرأي غير صالح' }, 403)
  }

  const clientName = typeof body.client_name === 'string' ? body.client_name.trim() : ''
  const clientRole = typeof body.client_role === 'string' ? body.client_role.trim() : ''
  const clientCompany = typeof body.client_company === 'string' ? body.client_company.trim().slice(0, 120) : ''
  const comment = typeof body.comment === 'string' ? body.comment.trim() : ''
  const rating = Number(body.rating)
  const id = isUuid(body.id) ? body.id : crypto.randomUUID()

  if (clientName.length < 2 || clientName.length > 100) {
    return json({ error: 'يرجى كتابة اسمك بشكل صحيح (من حرفين إلى ١٠٠ حرف).' }, 422)
  }
  if (clientRole.length < 2 || clientRole.length > 120) {
    return json({ error: 'يرجى كتابة المنصب أو اسم النشاط (من حرفين إلى ١٢٠ حرفًا).' }, 422)
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return json({ error: 'يرجى اختيار تقييم من ١ إلى ٥ نجوم.' }, 422)
  }
  if (comment.length < 10 || comment.length > 1200) {
    return json({ error: 'يرجى كتابة رأيك بشكل واضح (من ١٠ إلى ١٢٠٠ حرف).' }, 422)
  }

  await ensureReviews(env)

  // Rate-limit per IP (max 5 submissions per 15 minutes)
  const now = Date.now()
  try {
    const ipHash = await hash(request.headers.get('CF-Connecting-IP') || 'local')
    const key = `review:${ipHash}:${Math.floor(now / 900000)}`
    await env.DB.prepare(
      'INSERT INTO login_attempts(key,attempts,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1'
    )
      .bind(key, now + 900000)
      .run()
    const attempt = await env.DB.prepare('SELECT attempts FROM login_attempts WHERE key=?')
      .bind(key)
      .first<{ attempts: number }>()
    if ((attempt?.attempts || 0) > 5) {
      return json({ error: 'تم إرسال عدة تقييمات مؤخرًا. حاول مرة أخرى بعد قليل.' }, 429)
    }
  } catch {
    // Non-fatal in minimal test DB
  }

  const insertRes = (await env.DB.prepare(
    "INSERT OR IGNORE INTO client_reviews(id,client_name,client_company,client_role,rating,comment,visible,status,created_at) VALUES(?,?,?,?,?,?,1,'published',?)"
  )
    .bind(id, clientName, clientCompany, clientRole, rating, comment, now)
    .run()) as { meta?: { changes?: number }; changes?: number }

  const saved = await env.DB.prepare(
    'SELECT id,client_name,client_company,client_role,rating,comment,created_at FROM client_reviews WHERE id=?'
  )
    .bind(id)
    .first<ClientReviewRow>()

  if (
    !saved ||
    saved.client_name !== clientName ||
    saved.client_role !== clientRole ||
    Number(saved.rating) !== rating ||
    saved.comment !== comment
  ) {
    return json({ error: 'تعذر حفظ التقييم، حدّث الصفحة وحاول مرة أخرى.' }, 409)
  }

  const inserted = (insertRes?.meta?.changes ?? insertRes?.changes ?? 0) === 1
  if (inserted) {
    try {
      await recordAdminNotification(env, {
        id: saved.id,
        actor: clientName,
        eventType: 'client_review',
        title: `تقييم جديد (${rating}/5 نجوم)`,
        detail: `${clientName} — ${clientRole}`,
        target: 'overview',
      })
    } catch {
      // Non-fatal notification failure
    }
  }

  return json({ success: true, review: saved }, 201)
}

export async function manageAdminReviews(request: Request, env: Env) {
  await ensureReviews(env)
  if (request.method === 'GET') {
    const rows = await env.DB!.prepare(
      `SELECT id,client_name,client_company,client_role,company_logo,rating,comment,comment_en,project_id,project_slug,featured,sort_order,status,visible,source_url,created_at
       FROM client_reviews
       ORDER BY sort_order ASC, created_at DESC
       LIMIT 200`
    ).all<ClientReviewRow>()
    return json({ reviews: rows.results || [] })
  }

  if (request.method === 'POST') {
    const raw = await request.text()
    if (raw.length > 800_000) return json({ error: 'الطلب أو شعار الشركة كبير جدًا' }, 413)
    let body: Record<string, unknown>
    try {
      body = JSON.parse(raw)
    } catch {
      return json({ error: 'بيانات غير صحيحة' }, 400)
    }

    const action = String(body.action || '')

    if (action === 'reorder') {
      const normalizedItems: Array<{ id?: unknown; sort_order?: unknown }> | null = Array.isArray(body.items)
        ? (body.items as Array<{ id?: unknown; sort_order?: unknown }>)
        : Array.isArray(body.ids)
          ? (body.ids as unknown[]).map((id, idx) => ({ id, sort_order: idx + 1 }))
          : null
      if (!normalizedItems || normalizedItems.length === 0 || normalizedItems.length > 200) {
        return json({ error: 'قائمة الترتيب غير صالحة' }, 422)
      }
      const stmts = []
      for (const item of normalizedItems) {
        if (typeof item?.id !== 'string' || typeof item?.sort_order !== 'number' || !Number.isFinite(item.sort_order)) {
          return json({ error: 'عنصر ترتيب غير صالح' }, 422)
        }
        stmts.push(
          env.DB!.prepare('UPDATE client_reviews SET sort_order=? WHERE id=?').bind(Math.round(item.sort_order), item.id)
        )
      }
      await env.DB!.batch(stmts)
      return json({ success: true })
    }

    if (action === 'create' || action === 'update') {
      const clientName = typeof body.client_name === 'string' ? body.client_name.trim() : ''
      const clientCompany = typeof body.client_company === 'string' ? body.client_company.trim().slice(0, 120) : ''
      const clientRole = typeof body.client_role === 'string' ? body.client_role.trim() : ''
      const companyLogo = typeof body.company_logo === 'string' ? body.company_logo.trim() : ''
      const comment = typeof body.comment === 'string' ? body.comment.trim() : ''
      const commentEn = typeof body.comment_en === 'string' ? body.comment_en.trim().slice(0, 1500) : ''
      const projectId = typeof body.project_id === 'string' ? body.project_id.trim().slice(0, 80) : ''
      const projectSlug = typeof body.project_slug === 'string' ? body.project_slug.trim().slice(0, 80) : ''
      const sourceUrl = typeof body.source_url === 'string' ? body.source_url.trim().slice(0, 500) : ''
      const rating = Number(body.rating ?? 5)
      const featured = body.featured === true || body.featured === 1 ? 1 : 0
      const sortOrder = typeof body.sort_order === 'number' && Number.isFinite(body.sort_order) ? Math.round(body.sort_order) : 0
      const status: ClientReviewRow['status'] = ['published', 'hidden', 'archived'].includes(String(body.status))
        ? (body.status as ClientReviewRow['status'])
        : body.visible === 0 || body.visible === false
          ? 'hidden'
          : 'published'
      const visible = status === 'published' ? 1 : 0

      if (clientName.length < 2 || clientName.length > 100) {
        return json({ error: 'اسم العميل يجب أن يكون بين حرفين و١٠٠ حرف' }, 422)
      }
      if (clientRole.length < 2 || clientRole.length > 120) {
        return json({ error: 'المنصب أو الصفة مطلوب (حرفان إلى ١٢٠ حرفًا)' }, 422)
      }
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return json({ error: 'التقييم يجب أن يكون رقمًا صحيحًا بين ١ و٥' }, 422)
      }
      if (comment.length < 5 || comment.length > 1500) {
        return json({ error: 'نص التقييم يجب أن يكون بين ٥ و١٥٠٠ حرف' }, 422)
      }
      if (!validLogo(companyLogo)) {
        return json({ error: 'شعار الشركة يجب أن يكون صورة صالحة أو رابط HTTPS' }, 422)
      }

      if (action === 'create') {
        const id = isUuid(body.id) ? body.id : crypto.randomUUID()
        const now = Date.now()
        await env.DB!.prepare(
          `INSERT INTO client_reviews(id,client_name,client_company,client_role,company_logo,rating,comment,comment_en,project_id,project_slug,featured,sort_order,status,visible,source_url,created_at)
           VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
        )
          .bind(
            id,
            clientName,
            clientCompany,
            clientRole,
            companyLogo,
            rating,
            comment,
            commentEn,
            projectId,
            projectSlug,
            featured,
            sortOrder,
            status,
            visible,
            sourceUrl,
            now
          )
          .run()
        const review = await env.DB!.prepare('SELECT * FROM client_reviews WHERE id=?').bind(id).first<ClientReviewRow>()
        return json({ success: true, review }, 201)
      }

      const id = typeof body.id === 'string' ? body.id.trim() : ''
      if (!id || id.length > 64) return json({ error: 'معرّف التقييم غير صحيح' }, 422)
      const exists = await env.DB!.prepare('SELECT id FROM client_reviews WHERE id=?').bind(id).first()
      if (!exists) return json({ error: 'التقييم غير موجود' }, 404)

      await env.DB!.prepare(
        `UPDATE client_reviews
         SET client_name=?, client_company=?, client_role=?, company_logo=?, rating=?, comment=?, comment_en=?, project_id=?, project_slug=?, featured=?, sort_order=?, status=?, visible=?, source_url=?
         WHERE id=?`
      )
        .bind(
          clientName,
          clientCompany,
          clientRole,
          companyLogo,
          rating,
          comment,
          commentEn,
          projectId,
          projectSlug,
          featured,
          sortOrder,
          status,
          visible,
          sourceUrl,
          id
        )
        .run()
      const review = await env.DB!.prepare('SELECT * FROM client_reviews WHERE id=?').bind(id).first<ClientReviewRow>()
      return json({ success: true, review })
    }

    const id = typeof body.id === 'string' ? body.id.trim() : ''
    if (!id || id.length > 64) return json({ error: 'معرّف الرأي غير صحيح' }, 422)

    if (action === 'delete') {
      await env.DB!.prepare('DELETE FROM client_reviews WHERE id=?').bind(id).run()
      return json({ success: true })
    }
    if (action === 'archive') {
      await env.DB!.prepare("UPDATE client_reviews SET status='archived', visible=0 WHERE id=?").bind(id).run()
      return json({ success: true, status: 'archived', visible: 0 })
    }
    if (action === 'toggle') {
      const visible = body.visible === 0 || body.visible === false ? 0 : 1
      const status = visible === 1 ? 'published' : 'hidden'
      await env.DB!.prepare('UPDATE client_reviews SET visible=?, status=? WHERE id=?').bind(visible, status, id).run()
      return json({ success: true, visible, status })
    }
    return json({ error: 'إجراء غير مدعوم' }, 422)
  }

  return json({ error: 'طريقة غير مسموحة' }, 405)
}
