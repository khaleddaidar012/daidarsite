import type { EcoDB } from './ecosystem'

export type Permission = 'publish' | 'comments' | 'messages' | 'ads'
export const channels = [
  {
    id: 'facebook_page',
    name: 'Facebook',
    permissions: ['publish', 'comments', 'messages', 'ads'],
  },
  {
    id: 'instagram_business',
    name: 'Instagram',
    permissions: ['publish', 'comments', 'messages', 'ads'],
  },
  {
    id: 'whatsapp_business',
    name: 'WhatsApp Business',
    permissions: ['messages'],
  },
  { id: 'linkedin', name: 'LinkedIn', permissions: ['publish'] },
  { id: 'x', name: 'X', permissions: ['publish'] },
  { id: 'tiktok_business', name: 'TikTok Business', permissions: ['publish'] },
] as const satisfies readonly {
  id: string
  name: string
  permissions: readonly Permission[]
}[]
export type ChannelId = (typeof channels)[number]['id']
export const servicePermission = {
  social: 'publish',
  inbox: 'messages',
  ads: 'ads',
} as const
export type Source = keyof typeof servicePermission
export type Connection = {
  id: string
  provider: ChannelId
  label: string
  expiresAt: number
  permissions: Permission[]
  status: 'expired' | 'verified' | 'incomplete'
}
export function supports(provider: ChannelId, permission: Permission) {
  return channels.some(
    (c) => c.id === provider && c.permissions.some((p) => p === permission),
  )
}

// Only a future reviewed connector can enable dispatch. A row alone is never authorization.
export async function connections(
  db: EcoDB,
  owner: string,
  now = Date.now(),
): Promise<Connection[]> {
  const rows = await db
    .prepare(
      `SELECT a.id,a.provider,a.label,a.expires_at AS expiresAt,
    g.permission FROM ec_connected_accounts a LEFT JOIN ec_channel_grants g
    ON g.account_id=a.id AND g.expires_at>?
    WHERE a.owner_id=? AND a.revoked_at IS NULL AND a.verified_at>0 AND a.verified_at<=?
    ORDER BY a.provider,a.label,a.id`,
    )
    .bind(now, owner, now)
    .all()
  const result = new Map<string, Connection>()
  for (const row of rows.results) {
    if (!channels.some((c) => c.id === row.provider)) continue
    const account: Connection = result.get(row.id) ?? {
      id: row.id,
      provider: row.provider,
      label: row.label,
      expiresAt: row.expiresAt,
      permissions: [],
      status: row.expiresAt > now ? 'incomplete' : 'expired',
    }
    if (
      account.status !== 'expired' &&
      supports(row.provider, row.permission)
    ) {
      account.permissions.push(row.permission)
      account.status = 'verified'
    }
    result.set(row.id, account)
  }
  return [...result.values()]
}
export async function disconnect(db: EcoDB, owner: string, id: string) {
  const result = await db
    .prepare(
      'UPDATE ec_connected_accounts SET revoked_at=? WHERE owner_id=? AND id=? AND revoked_at IS NULL',
    )
    .bind(Date.now(), owner, id)
    .run()
  return result.meta.changes === 1
}
