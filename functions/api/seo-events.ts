import { json, sameOrigin, type Env } from '../lib/store'
import { recordSeoConversionEvent } from '../lib/seo-conversion-events'

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  try {
    if (!sameOrigin(request)) return json({ error: 'Forbidden origin' }, 403)
    const raw = await request.text()
    if (!raw || raw.length > 2048) return json({ error: 'Invalid payload size' }, 413)

    let body: Record<string, unknown>
    try {
      body = JSON.parse(raw)
    } catch {
      return json({ error: 'Invalid JSON' }, 400)
    }

    const cfCountry = (request as Request & { cf?: { country?: string } }).cf?.country
    const result = await recordSeoConversionEvent(
      env,
      {
        event_name: typeof body.event_name === 'string' ? body.event_name : '',
        dedupe_key: typeof body.dedupe_key === 'string' ? body.dedupe_key : '',
        path: typeof body.path === 'string' ? body.path : '',
        locale: typeof body.locale === 'string' ? body.locale : 'ar',
        source_type: typeof body.source_type === 'string' ? body.source_type : undefined,
        referrer_host: typeof body.referrer_host === 'string' ? body.referrer_host : undefined,
        has_utm_campaign: body.has_utm_campaign === true,
        service_or_product: typeof body.service_or_product === 'string' ? body.service_or_product : undefined,
        country: typeof cfCountry === 'string' && cfCountry.length === 2 ? cfCountry : 'EG',
      },
      { origin: 'client' }
    )

    if (!result.ok) {
      return json({ error: result.error }, result.status)
    }
    return json({ ok: true, recorded: result.recorded, deduplicated: result.deduplicated }, 200)
  } catch {
    return json({ error: 'SEO conversion tracking unavailable' }, 503)
  }
}
