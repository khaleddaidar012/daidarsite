import { collectToolEvent } from '../lib/free-tool-analytics'
import { json, type Env } from '../lib/store'

export async function onRequest({ request, env }: { request: Request; env: Env }) {
  try {
    return await collectToolEvent(request, env)
  } catch {
    return json({ error: 'Analytics unavailable' }, 503)
  }
}
