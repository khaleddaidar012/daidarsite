import { json, type Env } from '../lib/store'
import { listPublicReviews, submitPublicReview } from '../lib/reviews'

export async function onRequestGet({ env }: { env: Env }) {
  try {
    return await listPublicReviews(env)
  } catch (error) {
    console.error('[reviews-get]', error)
    return json({ error: 'تعذر تحميل آراء العملاء' }, 503)
  }
}

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  try {
    return await submitPublicReview(request, env)
  } catch (error) {
    console.error('[reviews-post]', error)
    return json({ error: 'تعذر حفظ التقييم الآن، حاول مرة أخرى.' }, 500)
  }
}
