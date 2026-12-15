import { projects as originals } from '../../src/data/projects'
import type { Env } from './store'
import { json } from './store'
import type { Project, ProjectCategory, ProjectExtraLink, ProjectGalleryItem, ProjectShowcaseType } from '../../src/types'

export { originals }

const ALLOWED_CATEGORIES: readonly ProjectCategory[] = [
  'website',
  'system',
  'ecommerce',
  'saas',
  'desktop',
  'booking',
  'education',
  'product',
]

const ALLOWED_SHOWCASE: readonly ProjectShowcaseType[] = [
  'web_mock',
  'desktop_mock',
  'dashboard_mock',
  'saas_mock',
]

const ALLOWED_STATUS = ['published', 'draft', 'archived'] as const
const ALLOWED_DELIVERY = ['completed', 'in_progress', 'draft_content'] as const
const ALLOWED_SERVICES = ['websites', 'ecommerce-stores', 'erp-crm-systems', 'booking-systems'] as const
const MAX_BODY_BYTES = 6_500_000

export async function allProjects(env: Env): Promise<Project[]> {
  if (!env.DB) return [...originals].sort((a, b) => a.order - b.order)
  const rows = await env.DB.prepare('SELECT data FROM managed_projects ORDER BY created_at DESC').all<{ data: string }>()
  const overrides = (rows.results || []).map((row) => JSON.parse(row.data) as Project)
  const overrideIds = new Set(overrides.map((o) => o.id))
  const overrideSlugs = new Set(overrides.map((o) => o.slug))
  const merged = [
    ...overrides,
    ...originals.filter((p) => !overrideIds.has(p.id) && !overrideSlugs.has(p.slug)),
  ]
  return merged.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
}

function validUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2000) return false
  if (value.startsWith('/portfolio/') || value.startsWith('/assets/')) return true
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch {
    return false
  }
}

function validImage(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim() || value.length > 2_500_000) return false
  if (validUrl(value)) return true
  return /^data:image\/(png|jpeg|jpg|webp|avif);base64,[A-Za-z0-9+/=]+$/i.test(value)
}

function cleanStringList(value: unknown, maxItems = 25, maxLen = 200): string[] | undefined {
  if (value === undefined) return undefined
  if (!Array.isArray(value)) return []
  return value
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems)
}

function cleanSlug(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string' || !raw.trim()) return fallback
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
  return cleaned || fallback
}

function cleanGallery(value: unknown): ProjectGalleryItem[] | undefined | null {
  if (value === undefined) return undefined
  if (!Array.isArray(value)) return null
  if (value.length > 16) return null
  const out: ProjectGalleryItem[] = []
  for (let i = 0; i < value.length; i++) {
    const item = value[i] as Record<string, unknown>
    if (!item || typeof item !== 'object' || !validImage(item.url)) return null
    const kind = ['desktop', 'mobile', 'dashboard', 'windows', 'screen'].includes(String(item.kind))
      ? (item.kind as ProjectGalleryItem['kind'])
      : 'screen'
    out.push({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 64) : `img-${i + 1}`,
      url: item.url,
      captionAr: typeof item.captionAr === 'string' ? item.captionAr.trim().slice(0, 200) : '',
      captionEn: typeof item.captionEn === 'string' ? item.captionEn.trim().slice(0, 200) : '',
      kind,
    })
  }
  return out
}

function cleanExtraLinks(value: unknown): ProjectExtraLink[] | undefined | null {
  if (value === undefined) return undefined
  if (!Array.isArray(value)) return null
  if (value.length > 6) return null
  const out: ProjectExtraLink[] = []
  for (const raw of value) {
    const item = raw as Record<string, unknown>
    if (!item || typeof item !== 'object' || !validUrl(item.url) || typeof item.labelAr !== 'string' || !item.labelAr.trim()) {
      return null
    }
    out.push({
      labelAr: item.labelAr.trim().slice(0, 80),
      labelEn: typeof item.labelEn === 'string' ? item.labelEn.trim().slice(0, 80) : item.labelAr.trim().slice(0, 80),
      url: item.url,
    })
  }
  return out
}

export async function manageProjects(request: Request, env: Env) {
  const method = request.method
  if (method === 'GET') return json({ projects: await allProjects(env) })

  if (method === 'POST') {
    if (Number(request.headers.get('Content-Length') || 0) > MAX_BODY_BYTES) {
      return json({ error: 'حجم البيانات أو الصور كبير جدًا (الحد الأقصى 6 ميجابايت)' }, 413)
    }
    const raw = await request.text()
    if (raw.length > MAX_BODY_BYTES) {
      return json({ error: 'حجم البيانات أو الصور كبير جدًا (الحد الأقصى 6 ميجابايت)' }, 413)
    }
    let body: Record<string, unknown>
    try {
      body = JSON.parse(raw) as Record<string, unknown>
    } catch {
      return json({ error: 'بيانات المشروع غير صالحة' }, 400)
    }

    // Batch reorder action (accepts either items: [{id, order}] or ordered ids: string[])
    if (body.action === 'reorder') {
      const normalizedItems: Array<{ id?: unknown; order?: unknown }> | null = Array.isArray(body.items)
        ? (body.items as Array<{ id?: unknown; order?: unknown }>)
        : Array.isArray(body.ids)
          ? (body.ids as unknown[]).map((id, idx) => ({ id, order: idx + 1 }))
          : null
      if (!normalizedItems || normalizedItems.length === 0 || normalizedItems.length > 100) {
        return json({ error: 'قائمة الترتيب غير صالحة' }, 422)
      }
      const list = await allProjects(env)
      const byId = new Map(list.map((p) => [p.id, p]))
      const now = Date.now()
      const statements = []
      for (const entry of normalizedItems) {
        if (typeof entry?.id !== 'string' || typeof entry?.order !== 'number' || !Number.isFinite(entry.order)) {
          return json({ error: 'عنصر ترتيب غير صالح' }, 422)
        }
        const existing = byId.get(entry.id)
        if (!existing) continue
        const updated: Project = { ...existing, order: Math.round(entry.order) }
        statements.push(
          env.DB!.prepare('INSERT INTO managed_projects VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data').bind(
            updated.id,
            JSON.stringify(updated),
            now
          )
        )
      }
      if (statements.length) await env.DB!.batch(statements)
      return json({ success: true, projects: await allProjects(env) })
    }

    const all = await allProjects(env)
    const existing = body.id ? all.find((project) => project.id === body.id) : undefined
    if (body.id && !existing) return json({ error: 'المشروع غير موجود' }, 404)

    // Validate core fields
    const titleRaw = typeof body.title === 'string' ? body.title : typeof body.titleAr === 'string' ? body.titleAr : ''
    const descRaw =
      typeof body.description === 'string'
        ? body.description
        : typeof body.descriptionAr === 'string'
          ? body.descriptionAr
          : ''
    const resolvedCategory = (body.category !== undefined ? String(body.category) : existing?.category || '') as ProjectCategory

    if (
      (body.titleEn !== undefined && typeof body.titleEn !== 'string') ||
      (body.descriptionEn !== undefined && typeof body.descriptionEn !== 'string')
    ) {
      return json({ error: 'بيانات غير صحيحة' }, 422)
    }
    if (
      !titleRaw.trim() ||
      titleRaw.length > 200 ||
      !descRaw.trim() ||
      descRaw.length > 5000 ||
      !ALLOWED_CATEGORIES.includes(resolvedCategory)
    ) {
      return json({ error: 'راجع عنوان المشروع والوصف والتصنيف' }, 422)
    }
    if (body.link && !validUrl(body.link)) {
      return json({ error: 'استخدم روابط HTTPS صالحة للموقع' }, 422)
    }
    if (body.demoLink && !validUrl(body.demoLink)) {
      return json({ error: 'استخدم رابط HTTPS صالح للنسخة التجريبية' }, 422)
    }
    if (body.image && !validImage(body.image)) {
      return json({ error: 'استخدم روابط HTTPS وصورة PNG أو JPEG أو WebP' }, 422)
    }
    if (body.logo && !validImage(body.logo)) {
      return json({ error: 'شعار المشروع يجب أن يكون صورة PNG أو JPEG أو WebP أو رابط HTTPS' }, 422)
    }

    const gallery = cleanGallery(body.gallery)
    if (gallery === null) return json({ error: 'معرض الصور يحتوي على صورة غير صالحة أو يتجاوز 16 صورة' }, 422)

    const extraLinks = cleanExtraLinks(body.extraLinks)
    if (extraLinks === null) return json({ error: 'الروابط الإضافية غير صالحة' }, 422)

    if (body.status !== undefined && !ALLOWED_STATUS.includes(String(body.status) as Project['status'])) {
      return json({ error: 'حالة غير صحيحة' }, 422)
    }
    if (body.showcaseType !== undefined && !ALLOWED_SHOWCASE.includes(String(body.showcaseType) as ProjectShowcaseType)) {
      return json({ error: 'نمط العرض غير صحيح' }, 422)
    }
    if (body.deliveryStatus !== undefined && !ALLOWED_DELIVERY.includes(String(body.deliveryStatus) as NonNullable<Project['deliveryStatus']>)) {
      return json({ error: 'حالة التنفيذ غير صحيحة' }, 422)
    }

    const id = existing?.id || crypto.randomUUID()
    const original = originals.find((project) => project.id === id)
    const slug = original ? original.slug : cleanSlug(body.slug, existing?.slug || id)
    if (all.some((p) => p.slug === slug && p.id !== id)) {
      return json({ error: 'الرابط المختصر (Slug) مستخدم لمشروع آخر بالفعل' }, 409)
    }

    const now = Date.now()
    const longDescAr =
      typeof body.longDescriptionAr === 'string' && body.longDescriptionAr.trim()
        ? body.longDescriptionAr.trim().slice(0, 8000)
        : descRaw.trim()
    const titleEn = (body.titleEn as string | undefined)?.trim().slice(0, 200) || existing?.titleEn || titleRaw.trim()
    const descEn = (body.descriptionEn as string | undefined)?.trim().slice(0, 5000) || existing?.descriptionEn || descRaw.trim()
    const longDescEn =
      typeof body.longDescriptionEn === 'string' && body.longDescriptionEn.trim()
        ? body.longDescriptionEn.trim().slice(0, 8000)
        : existing?.longDescriptionEn || descEn

    const resolvedGallery = gallery !== undefined ? gallery : existing?.gallery || []
    const resolvedImage =
      body.image === '' || body.image === null
        ? null
        : typeof body.image === 'string'
          ? body.image
          : existing?.image || resolvedGallery[0]?.url || null

    const project: Project = {
      ...existing,
      id,
      slug,
      category: resolvedCategory,
      status: (body.status as Project['status']) || existing?.status || 'published',
      titleAr: titleRaw.trim(),
      titleEn,
      clientNameAr:
        body.clientNameAr !== undefined
          ? String(body.clientNameAr || '').trim().slice(0, 140)
          : existing?.clientNameAr || '',
      clientNameEn:
        body.clientNameEn !== undefined
          ? String(body.clientNameEn || '').trim().slice(0, 140)
          : existing?.clientNameEn || '',
      logo: body.logo === '' || body.logo === null ? null : typeof body.logo === 'string' ? body.logo : existing?.logo ?? null,
      descriptionAr: descRaw.trim(),
      descriptionEn: descEn,
      longDescriptionAr: longDescAr,
      longDescriptionEn: longDescEn,
      challengeAr:
        body.challengeAr !== undefined ? String(body.challengeAr || '').trim().slice(0, 2000) : existing?.challengeAr || '',
      challengeEn:
        body.challengeEn !== undefined ? String(body.challengeEn || '').trim().slice(0, 2000) : existing?.challengeEn || '',
      solutionAr:
        body.solutionAr !== undefined ? String(body.solutionAr || '').trim().slice(0, 2000) : existing?.solutionAr || '',
      solutionEn:
        body.solutionEn !== undefined ? String(body.solutionEn || '').trim().slice(0, 2000) : existing?.solutionEn || '',
      businessValueAr:
        body.businessValueAr !== undefined
          ? String(body.businessValueAr || '').trim().slice(0, 2000)
          : existing?.businessValueAr || '',
      businessValueEn:
        body.businessValueEn !== undefined
          ? String(body.businessValueEn || '').trim().slice(0, 2000)
          : existing?.businessValueEn || '',
      technologiesAr: cleanStringList(body.technologiesAr) ?? existing?.technologiesAr ?? [],
      technologiesEn: cleanStringList(body.technologiesEn) ?? existing?.technologiesEn ?? [],
      featuresAr: cleanStringList(body.featuresAr) ?? existing?.featuresAr ?? [],
      featuresEn: cleanStringList(body.featuresEn) ?? existing?.featuresEn ?? [],
      image: resolvedImage,
      gallery: resolvedGallery,
      link: body.link === '' || body.link === null ? null : typeof body.link === 'string' ? body.link : existing?.link ?? null,
      demoLink:
        body.demoLink === '' || body.demoLink === null
          ? null
          : typeof body.demoLink === 'string'
            ? body.demoLink
            : existing?.demoLink ?? null,
      extraLinks: extraLinks !== undefined ? extraLinks : existing?.extraLinks || [],
      relatedIds: cleanStringList(body.relatedIds, 8, 80) ?? existing?.relatedIds ?? [],
      showcaseType: (body.showcaseType as ProjectShowcaseType | undefined) || existing?.showcaseType || 'web_mock',
      deliveryStatus: (body.deliveryStatus as Project['deliveryStatus']) || existing?.deliveryStatus || 'completed',
      isOwnProduct: body.isOwnProduct !== undefined ? Boolean(body.isOwnProduct) : Boolean(existing?.isOwnProduct),
      featured: body.featured !== undefined ? Boolean(body.featured) : Boolean(existing?.featured),
      order:
        typeof body.order === 'number' && Number.isFinite(body.order)
          ? Math.round(body.order)
          : existing?.order ?? -now,
      seoTitleAr:
        body.seoTitleAr !== undefined ? String(body.seoTitleAr || '').trim().slice(0, 140) : existing?.seoTitleAr || '',
      seoTitleEn:
        body.seoTitleEn !== undefined ? String(body.seoTitleEn || '').trim().slice(0, 140) : existing?.seoTitleEn || '',
      seoDescriptionAr:
        body.seoDescriptionAr !== undefined
          ? String(body.seoDescriptionAr || '').trim().slice(0, 260)
          : existing?.seoDescriptionAr || '',
      seoDescriptionEn:
        body.seoDescriptionEn !== undefined
          ? String(body.seoDescriptionEn || '').trim().slice(0, 260)
          : existing?.seoDescriptionEn || '',
      relatedServiceSlug: ALLOWED_SERVICES.includes(String(body.relatedServiceSlug) as NonNullable<Project['relatedServiceSlug']>)
        ? (body.relatedServiceSlug as Project['relatedServiceSlug'])
        : existing?.relatedServiceSlug,
      hasRealScreenshots:
        body.hasRealScreenshots !== undefined
          ? Boolean(body.hasRealScreenshots)
          : Boolean(resolvedImage || resolvedGallery.length > 0),
      managed: !original,
    }

    await env.DB!.prepare('INSERT INTO managed_projects VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data')
      .bind(id, JSON.stringify(project), now)
      .run()
    return json({ project })
  }

  if (method === 'DELETE') {
    let body: { id?: unknown }
    try {
      body = (await request.json()) as { id?: unknown }
    } catch {
      return json({ error: 'بيانات المشروع غير صالحة' }, 400)
    }
    if (typeof body.id !== 'string' || !body.id) return json({ error: 'حدد المشروع المطلوب حذفه' }, 422)
    if (originals.some((project) => project.id === body.id)) {
      return json({ error: 'لإخفاء مشروع أصلي، غيّر حالته إلى مخفي أو مؤرشف من التعديل' }, 409)
    }
    await env.DB!.prepare('DELETE FROM managed_projects WHERE id = ?').bind(body.id).run()
    return json({ success: true })
  }

  return json({ error: 'طريقة الطلب غير مسموحة' }, 405)
}
