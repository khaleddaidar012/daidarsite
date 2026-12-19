
import { type Database } from './store'

const ready = new WeakMap<Database, Promise<unknown>>()
export const validEmployeeInvite = (code: string) => /^DE-[A-F0-9]{24}$/.test(code)

export function ensureEmployeeInvites(db: Database) {
  if (!ready.has(db)) {
    ready.set(db, db.batch([
      db.prepare('CREATE TABLE IF NOT EXISTS employee_partner_invites (employee_id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE)'),
      db.prepare(`CREATE TABLE IF NOT EXISTS employee_partner_attributions (
        partner_id TEXT PRIMARY KEY, employee_id TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`),
      db.prepare('CREATE INDEX IF NOT EXISTS employee_partner_attributions_employee ON employee_partner_attributions(employee_id)'),
    ]).catch(error => { ready.delete(db); throw error }))
  }
  return ready.get(db)!
}

export async function employeeInviteSummary(db: Database, employeeId: string, origin: string) {
  await ensureEmployeeInvites(db)
  const code = 'DE-' + crypto.randomUUID().replace(/-/g, '').slice(0,24).toUpperCase()
  await db.prepare('INSERT OR IGNORE INTO employee_partner_invites(employee_id,code) VALUES (?,?)').bind(employeeId, code).run()
  const [invite, totals] = await Promise.all([
    db.prepare('SELECT code FROM employee_partner_invites WHERE employee_id=?').bind(employeeId).first<{code:string}>(),
    db.prepare(`SELECT COUNT(DISTINCT r.partner_id) AS referred,
      COUNT(DISTINCT CASE WHEN p.approval_status='approved' THEN r.partner_id END) AS approved,
      COALESCE(SUM(CASE WHEN c.status IN ('confirmed','paid') AND c.currency='EGP' AND c.commission_amount>0
        THEN ROUND(c.commission_amount * 5) ELSE 0 END),0) AS bonus_piasters
      FROM employee_partner_attributions r
      LEFT JOIN partners p ON p.id=r.partner_id
      LEFT JOIN partner_commissions c ON c.partner_id=r.partner_id
      WHERE r.employee_id=?`).bind(employeeId).first<{referred:number;approved:number;bonus_piasters:number}>(),
  ])
  if (!invite) throw new Error('Could not allocate employee invite')
  return { url: origin+'/api/partners/invite/'+invite.code, ...totals }
}

export function employeeInviteAttribution(db: Database, partnerId: string, code: string) {
  return db.prepare(`INSERT OR IGNORE INTO employee_partner_attributions(partner_id,employee_id)
    SELECT p.id,i.employee_id FROM employee_partner_invites i
    JOIN employees e ON e.id=i.employee_id AND e.active=1
    JOIN partners p ON p.id=? AND p.approval_status='pending_verification'
    WHERE i.code=? AND lower(trim(e.email))<>lower(trim(p.email))`).bind(partnerId,code)
}


export async function adminEmployeeInviteTotals(db: Database) {
  await ensureEmployeeInvites(db)
  const rows = await db.prepare(`SELECT e.id,e.name,COUNT(DISTINCT r.partner_id) AS referred,
    COUNT(DISTINCT CASE WHEN p.approval_status='approved' THEN r.partner_id END) AS approved,
    COALESCE(SUM(CASE WHEN c.status IN ('confirmed','paid') AND c.currency='EGP' AND c.commission_amount>0 THEN ROUND(c.commission_amount*5) ELSE 0 END),0) AS bonus_piasters
    FROM employee_partner_invites i JOIN employees e ON e.id=i.employee_id
    LEFT JOIN employee_partner_attributions r ON r.employee_id=e.id LEFT JOIN partners p ON p.id=r.partner_id
    LEFT JOIN partner_commissions c ON c.partner_id=p.id GROUP BY e.id ORDER BY bonus_piasters DESC,e.name`).all()
  return rows.results
}
