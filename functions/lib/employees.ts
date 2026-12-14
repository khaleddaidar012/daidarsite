import {crmRights,ensureCrm} from './crm'
import {ensureStorePermissions,STORE_PERMISSION_KEYS,storeRights} from './store-permissions'
import { hash, json, type Env } from './store'
export type WorkWindow = { start: string; end: string }
export type WeeklyWorkWindows = Record<string, WorkWindow[]>
export type Employee = { crm_add?:number;crm_delete?:number;crm_view?:number; crm_edit?:number; store_view?:number; store_create?:number; store_renew?:number; store_toggle?:number; store_trial?:number; store_domains?:number; store_cancel?:number; store_delete?:number; payroll_hourly_rate_piasters?: number; id: string; name: string; job_title: string; email: string; active: number; password_hash: string; created_at: number; manage_projects: number; manage_articles?: number; manage_hub_subscriptions: number; manage_store_subscriptions: number; create_store: number; view_ecosystem_stats: number; track_projects: number; view_d1_usage: number; add_passwords: number; view_passwords: number; monthly_salary_piasters: number; weekly_days_off: string; view_absences: number; view_due: number; max_daily_hours: number; max_monthly_hours: number; weekly_work_windows: string; work_schedule_locked: number; work_schedule_effective_day: string }
export async function withHourlyRates(env: Env, employees: Employee[], month: string): Promise<Employee[]> {
  const rates = await env.DB!.prepare('SELECT employee_id,rate_piasters FROM employee_hourly_rates r WHERE month=(SELECT MAX(month) FROM employee_hourly_rates WHERE employee_id=r.employee_id AND month<=?)').bind(month).all<{employee_id:string;rate_piasters:number}>()
  const byId = new Map(rates.results.map(r => [r.employee_id,r.rate_piasters]))
  return employees.map(e => ({...e,payroll_hourly_rate_piasters:byId.get(e.id)}))
}
export type Attendance = { id: string; employee_id: string; day: string; check_in: number; check_out: number | null; accomplishments?: string }
export type PayrollAdjustment = { due_piasters: number; adjustment_piasters: number | null }
export function adjustedPayrollDue(base: number, adjustment?: PayrollAdjustment | null) {
  if (!adjustment) return base
  return adjustment.adjustment_piasters === null ? adjustment.due_piasters : Math.max(0, base + adjustment.adjustment_piasters)
}
export type PayrollRow = { employee_id: string; name: string; job_title: string; active: number; monthly_salary_piasters: number; weekly_days_off: number[]; scheduled_days: number; elapsed_workdays: number; attended_days: number; approved_leave_days: number; absent_days: number; absent_dates: string[]; daily_rate_piasters: number; hourly_rate_piasters: number; max_daily_hours: number; max_monthly_hours: number; actual_hours: number; paid_hours: number; deduction_piasters: number; due_piasters: number }
export function cairoDay(now = Date.now()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(now))
  const part = (type: string) => parts.find(p => p.type === type)!.value
  return `${part('year')}-${part('month')}-${part('day')}`
}
export function cairoTime(now = Date.now()) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(now))
  return `${parts.find(part => part.type === 'hour')?.value || '00'}:${parts.find(part => part.type === 'minute')?.value || '00'}`
}
export function validCalendarDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = Date.parse(`${value}T00:00:00Z`)
  return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === value
}
export async function passwordHash(password: string) {
  const salt = Array.from(crypto.getRandomValues(new Uint8Array(24)), n => n.toString(16).padStart(2, '0')).join('')
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 100000, hash: 'SHA-256' }, key, 256)
  return salt + ':' + Array.from(new Uint8Array(bits), n => n.toString(16).padStart(2, '0')).join('')
}
export async function employeeSession(request: Request, env: Env) {
  const token = request.headers.get('Cookie')?.split(';').map(x => x.trim()).find(x => x.startsWith('daidar_employee='))?.slice('daidar_employee='.length)
  if (!token || !env.DB) return null
  const employee=await env.DB.prepare('SELECT e.* FROM employees e JOIN employee_sessions s ON s.employee_id = e.id WHERE s.token = ? AND s.expires_at > ? AND s.credential = e.password_hash AND e.active = 1').bind(await hash(token), Date.now()).first<Employee>()
  return employee?{...employee,...await crmRights(env,employee.id),...await storeRights(env,employee)}:null
}
export function safeEmployee(employee: Employee) { return { crm_add:employee.crm_add||0,crm_delete:employee.crm_delete||0,crm_view:employee.crm_view||0,crm_edit:employee.crm_edit||0,store_view:employee.store_view??(employee.manage_store_subscriptions||0),store_create:employee.store_create??(employee.create_store||0),store_renew:employee.store_renew??(employee.manage_store_subscriptions||0),store_toggle:employee.store_toggle||0,store_trial:employee.store_trial||0,store_domains:employee.store_domains||0,store_cancel:employee.store_cancel||0,store_delete:employee.store_delete||0,id: employee.id, name: employee.name, job_title: employee.job_title, email: employee.email, active: employee.active, manage_projects: employee.manage_projects, manage_articles: employee.manage_articles || 0, manage_hub_subscriptions: employee.manage_hub_subscriptions, manage_store_subscriptions: employee.manage_store_subscriptions || 0, create_store: employee.create_store || 0, view_ecosystem_stats: employee.view_ecosystem_stats || 0, view_d1_usage: employee.view_d1_usage, add_passwords: employee.add_passwords || 0, view_passwords: employee.view_passwords || 0, track_projects: employee.track_projects, view_absences: employee.view_absences, view_due: employee.view_due, weekly_days_off: parseDaysOff(employee.weekly_days_off), max_daily_hours: employee.max_daily_hours || 4, max_monthly_hours: employee.max_monthly_hours || 104, weekly_work_windows: parseWorkWindows(employee.weekly_work_windows), work_schedule_locked: employee.work_schedule_locked === 1, work_schedule_effective_day: employee.work_schedule_effective_day || '' } }

export function parseWorkWindows(value: unknown): WeeklyWorkWindows {
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const result: WeeklyWorkWindows = {}
    for (const [day, rawWindows] of Object.entries(parsed)) {
      if (!/^[0-6]$/.test(day) || !Array.isArray(rawWindows)) continue
      const windows = rawWindows.filter((window): window is WorkWindow => !!window && typeof window === 'object' && typeof (window as WorkWindow).start === 'string' && typeof (window as WorkWindow).end === 'string' && validTime((window as WorkWindow).start) && validWindowEnd((window as WorkWindow).end) && (window as WorkWindow).start < (window as WorkWindow).end)
      if (windows.length) result[day] = windows
    }
    return result
  } catch { return {} }
}
function validTime(value: string) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(value) }
// 24:00 is the exclusive end of this calendar day, never a valid start time.
function validWindowEnd(value: string) { return value === '24:00' || validTime(value) }
export function validWorkWindows(value: unknown): value is WeeklyWorkWindows {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  for (const [day, windows] of Object.entries(value)) {
    if (!/^[0-6]$/.test(day) || !Array.isArray(windows) || windows.length > 4) return false
    let previousEnd = -1
    for (const window of windows) {
      if (!window || typeof window !== 'object' || !validTime(String((window as WorkWindow).start)) || !validWindowEnd(String((window as WorkWindow).end))) return false
      const start = (window as WorkWindow).start, end = (window as WorkWindow).end
      if (start >= end) return false
      const startMinutes = Number(start.slice(0, 2)) * 60 + Number(start.slice(3))
      const endMinutes = Number(end.slice(0, 2)) * 60 + Number(end.slice(3))
      if (startMinutes < previousEnd) return false
      previousEnd = endMinutes
    }
  }
  return true
}
export function checkInSchedule(employee: Pick<Employee, 'work_schedule_locked' | 'weekly_work_windows'>, now = Date.now()) {
  if (employee.work_schedule_locked !== 1) return { allowed: true, windows: [] as WorkWindow[] }
  const day = String(new Date(`${cairoDay(now)}T00:00:00Z`).getUTCDay())
  const windows = parseWorkWindows(employee.weekly_work_windows)[day] || []
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(now))
  const current = `${parts.find(part => part.type === 'hour')?.value || '00'}:${parts.find(part => part.type === 'minute')?.value || '00'}`
  return { allowed: windows.some(window => current >= window.start && current < window.end), windows }
}
export async function monthlyAttendance(env: Env, month: string, employeeId?: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return null
  const rows = await env.DB!.prepare(`SELECT * FROM attendance_shifts WHERE day >= ? AND day <= ?${employeeId ? ' AND employee_id = ?' : ''} ORDER BY day, check_in`)
    .bind(`${month}-01`, `${month}-31`, ...(employeeId ? [employeeId] : [])).all<Attendance>()
  const now = Date.now()
  const today = cairoDay(now)
  const reports = new Map<string,string>()
  try {
    const notes=await env.DB!.prepare(`SELECT r.shift_id,r.accomplishments FROM attendance_shift_reports r JOIN attendance_shifts a ON a.id=r.shift_id WHERE a.day>=? AND a.day<=?${employeeId?' AND a.employee_id=?':''}`).bind(month+'-01',month+'-31',...(employeeId?[employeeId]:[])).all<{shift_id:string;accomplishments:string}>()
    for(const note of notes.results)reports.set(note.shift_id,note.accomplishments)
  }catch(error){if(!(error instanceof Error && /no such table:\s*attendance_shift_reports/i.test(error.message)))throw error}
  return rows.results.map(row => {
    const open = row.check_out === null
    const end = row.check_out ?? (row.day === today ? now : null)
    return { ...row, accomplishments:reports.get(row.id)||'', open, hours: end === null ? null : Math.max(0, (end - row.check_in) / 3600000) }
  })
}
export function calculatePayroll(employees: Employee[], attendance: Attendance[], requests: Array<{ employee_id: string; day: string; type: string; status: string }>, month: string, now = Date.now()): PayrollRow[] | null {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return null
  const [year, monthNumber] = month.split('-').map(Number)
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
  const monthStart = `${month}-01`
  const monthEnd = `${month}-${String(daysInMonth).padStart(2, '0')}`
  const today = cairoDay(now)
  const cutoff = today < monthStart ? `${month}-00` : today > monthEnd ? monthEnd : today
  const attendanceByEmployee = new Map<string, Set<string>>()
  for (const record of attendance) {
    const days = attendanceByEmployee.get(record.employee_id) || new Set<string>()
    days.add(record.day); attendanceByEmployee.set(record.employee_id, days)
  }
  const paidLeave = new Set(requests.filter(r => r.type === 'leave' && r.status === 'approved').map(r => `${r.employee_id}:${r.day}`))
  return employees.map(employee => {
    let weeklyDaysOff: number[] = []
    try { weeklyDaysOff = JSON.parse(employee.weekly_days_off || '[5]') } catch { weeklyDaysOff = [5] }
    const daysOff = new Set(weeklyDaysOff)
    const createdDay = cairoDay(employee.created_at)
    const effectiveDay = employee.work_schedule_effective_day || ''
    const hourlyMode = employee.payroll_hourly_rate_piasters !== undefined
    const scheduleDayAccrual = !hourlyMode && employee.work_schedule_locked === 1 && /^\d{4}-\d{2}-\d{2}$/.test(effectiveDay) && effectiveDay <= monthEnd
    const accrualStartDay = scheduleDayAccrual && effectiveDay > createdDay ? effectiveDay : createdDay
    let scheduledDays = 0, eligibleScheduledDays = 0, elapsedWorkdays = 0, absentDays = 0
    const absentDates: string[] = []
    for (let day = 1; day <= daysInMonth; day++) {
      const date = `${month}-${String(day).padStart(2, '0')}`
      const weekDay = new Date(`${date}T00:00:00Z`).getUTCDay()
      if (daysOff.has(weekDay)) continue
      scheduledDays++
      if (date < accrualStartDay) continue
      eligibleScheduledDays++
      if (date < cutoff || (!scheduleDayAccrual && date === cutoff && attendanceByEmployee.get(employee.id)?.has(date))) {
        elapsedWorkdays++
        if (!attendanceByEmployee.get(employee.id)?.has(date) && !paidLeave.has(`${employee.id}:${date}`)) { absentDays++; absentDates.push(date) }
      }
    }
    const monthly = employee.monthly_salary_piasters || 0
    const maxDaily = Number.isFinite(employee.max_daily_hours) && employee.max_daily_hours > 0 ? employee.max_daily_hours : 4
    const maxMonthly = Number.isFinite(employee.max_monthly_hours) && employee.max_monthly_hours > 0 ? employee.max_monthly_hours : 104
    const hourlyRate = employee.payroll_hourly_rate_piasters ?? monthly / maxMonthly
    const byDay = new Map<string, number>()
    for (const record of attendance.filter(r => r.employee_id === employee.id && r.day >= monthStart && r.day <= cutoff)) {
      const end = record.check_out ?? ((hourlyMode || record.day === today) ? now : record.check_in)
      const hours = Math.max(0, (end - record.check_in) / 3600000)
      byDay.set(record.day, (byDay.get(record.day) || 0) + hours)
    }
    const actualHours = Array.from(byDay.values()).reduce((sum, hours) => sum + (hourlyMode ? hours : Math.min(hours, maxDaily)), 0)
    const leaveHours = requests.filter(r => r.employee_id === employee.id && r.type === 'leave' && r.status === 'approved' && r.day >= monthStart && r.day <= cutoff && r.day >= createdDay && !daysOff.has(new Date(`${r.day}T00:00:00Z`).getUTCDay())).length * maxDaily
    const paidHours = hourlyMode ? actualHours : scheduleDayAccrual ? eligibleScheduledDays ? Math.min(maxMonthly, elapsedWorkdays / eligibleScheduledDays * maxMonthly) : 0 : Math.min(maxMonthly, actualHours + leaveHours)
    const earned = hourlyMode ? hourlyRate * actualHours : scheduleDayAccrual ? (eligibleScheduledDays ? monthly * elapsedWorkdays / eligibleScheduledDays : 0) : Math.min(monthly, hourlyRate * paidHours)
    const dailyRate = scheduleDayAccrual ? (eligibleScheduledDays ? monthly / eligibleScheduledDays : 0) : hourlyRate * maxDaily
    const deduction = hourlyMode || scheduleDayAccrual ? 0 : Math.max(0, Math.min(monthly, (maxMonthly - paidHours) * hourlyRate))
    return { employee_id: employee.id, name: employee.name, job_title: employee.job_title, active: employee.active, monthly_salary_piasters: monthly, weekly_days_off: Array.from(daysOff), scheduled_days: scheduledDays, elapsed_workdays: elapsedWorkdays, attended_days: attendanceByEmployee.get(employee.id)?.size || 0, approved_leave_days: requests.filter(r => r.employee_id === employee.id && r.type === 'leave' && r.status === 'approved' && r.day >= monthStart && r.day <= cutoff).length, absent_days: absentDays, absent_dates: absentDates, daily_rate_piasters: Math.round(dailyRate), hourly_rate_piasters: Math.round(hourlyRate), max_daily_hours: maxDaily, max_monthly_hours: maxMonthly, actual_hours: hourlyMode ? actualHours : Math.min(maxMonthly, actualHours), paid_hours: paidHours, deduction_piasters: Math.round(deduction / 100) * 100, due_piasters: Math.max(0, hourlyMode ? Math.round(earned) : Math.round(earned / 100) * 100) }
  })
}
export async function adminEmployees(request: Request, env: Env, path: string) {
  if (path === 'employee-requests' && request.method === 'GET') {
    const month = new URL(request.url).searchParams.get('month') || cairoDay().slice(0, 7)
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return json({ error: 'شهر غير صحيح' }, 400)
    const [rows, shiftChanges] = await Promise.all([
      env.DB!.prepare('SELECT r.*, e.name, e.job_title FROM employee_requests r JOIN employees e ON e.id = r.employee_id WHERE r.day >= ? AND r.day <= ? ORDER BY r.created_at DESC').bind(month + '-01', month + '-31').all(),
      env.DB!.prepare("SELECT r.id,r.employee_id,'shift_change' AS type,r.day,r.start_time AS requested_time,r.end_time AS requested_end,r.reason,r.status,r.admin_note,r.created_at,r.decided_at,r.used_at,e.name,e.job_title FROM employee_shift_change_requests r JOIN employees e ON e.id=r.employee_id WHERE r.day>=? AND r.day<=? ORDER BY r.created_at DESC").bind(month + '-01', month + '-31').all(),
    ])
    return json({ requests: [...rows.results, ...shiftChanges.results].sort((a:any,b:any)=>Number(b.created_at)-Number(a.created_at)) })
  }
  if (path === 'employee-requests' && request.method === 'POST') {
    const raw = await request.text()
    if (raw.length > 4096) return json({ error: 'طلب كبير جدًا' }, 413)
    const body = JSON.parse(raw)
    if (typeof body.id !== 'string' || !['approved', 'rejected'].includes(body.status) || (body.admin_note !== undefined && (typeof body.admin_note !== 'string' || body.admin_note.length > 1000))) return json({ error: 'بيانات القرار غير صحيحة' }, 422)
    const row = await env.DB!.prepare('SELECT id FROM employee_requests WHERE id = ?').bind(body.id).first()
    if (row) {
      if (body.status === 'approved') {
        const duplicate = await env.DB!.prepare("SELECT r.id FROM employee_requests r JOIN employee_requests current ON current.employee_id = r.employee_id AND current.day = r.day AND current.type = r.type WHERE current.id = ? AND r.id != current.id AND r.status IN ('pending','approved')").bind(body.id).first()
        if (duplicate) return json({ error: 'يوجد طلب آخر لنفس النوع واليوم؛ راجعه أولًا' }, 409)
      }
      await env.DB!.prepare('UPDATE employee_requests SET status = ?, admin_note = ?, decided_at = ? WHERE id = ?').bind(body.status, body.admin_note?.trim() || '', Date.now(), body.id).run()
    } else {
      const shift = await env.DB!.prepare('SELECT id,employee_id,day,end_time FROM employee_shift_change_requests WHERE id=?').bind(body.id).first<{id:string;employee_id:string;day:string;end_time:string}>()
      if (!shift) return json({ error: 'الطلب غير موجود' }, 404)
      const now = Date.now(), today = cairoDay(now)
      if (body.status === 'approved') {
        if (shift.day < today || (shift.day === today && shift.end_time <= cairoTime(now))) return json({ error: 'انتهى موعد الشفت المطلوب، لذلك لا يمكن اعتماده.' }, 409)
        const duplicate = await env.DB!.prepare("SELECT id FROM employee_shift_change_requests WHERE employee_id=? AND day=? AND status='approved' AND id!=?").bind(shift.employee_id, shift.day, shift.id).first()
        if (duplicate) return json({ error: 'يوجد إذن تغيير شفت معتمد لهذا الموظف في اليوم نفسه.' }, 409)
      }
      await env.DB!.prepare('UPDATE employee_shift_change_requests SET status=?,admin_note=?,decided_at=?,used_at=CASE WHEN ?=\'approved\' THEN used_at ELSE NULL END WHERE id=?').bind(body.status, body.admin_note?.trim() || '', now, body.status, body.id).run()
    }
    return json({ success: true })
  }
  if (path === 'attendance' && request.method === 'GET') {
    const url = new URL(request.url)
    const rows = await monthlyAttendance(env, url.searchParams.get('month') || cairoDay().slice(0, 7), url.searchParams.get('employee') || undefined)
    return rows ? json({ records: rows }) : json({ error: 'شهر غير صحيح' }, 400)
  }
  if (path === 'payroll' && request.method === 'GET') {
    const month = new URL(request.url).searchParams.get('month') || cairoDay().slice(0, 7)
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return json({ error: 'شهر غير صحيح' }, 400)
    const employees = await env.DB!.prepare('SELECT id,name,job_title,active,created_at,monthly_salary_piasters,weekly_days_off,view_absences,view_due,max_daily_hours,max_monthly_hours,weekly_work_windows,work_schedule_locked,work_schedule_effective_day FROM employees ORDER BY created_at').all<Employee>()
    const [attendance, requests] = await Promise.all([
      env.DB!.prepare('SELECT id,employee_id,day,check_in,check_out FROM attendance_shifts WHERE day>=? AND day<=?').bind(month + '-01', month + '-31').all<Attendance>(),
      env.DB!.prepare("SELECT employee_id,day,type,status FROM employee_requests WHERE type='leave' AND status='approved' AND day>=? AND day<=?").bind(month + '-01', month + '-31').all<{ employee_id: string; day: string; type: string; status: string }>(),
    ])
    const payroll = calculatePayroll(await withHourlyRates(env,employees.results,month), attendance.results, requests.results, month)
    if (!payroll) return json({ error: 'شهر غير صحيح' }, 400)
    const adjustments = await env.DB!.prepare('SELECT employee_id,due_piasters,adjustment_piasters,note,updated_by,updated_at FROM employee_payroll_adjustments WHERE month=?').bind(month).all<PayrollAdjustment & { employee_id: string; note: string; updated_by: string; updated_at: number }>()
    const byEmployee = new Map(adjustments.results.map(row => [row.employee_id, row]))
    return json({ payroll: payroll.map(row => { const adjustment = byEmployee.get(row.employee_id); return { ...row, calculated_due_piasters: row.due_piasters, due_piasters: adjustedPayrollDue(row.due_piasters,adjustment), adjustment_piasters: adjustment?.adjustment_piasters ?? null, manual_due_piasters: adjustment?.adjustment_piasters === null ? adjustment.due_piasters : null, adjustment_note: adjustment?.note || '', adjusted_by: adjustment?.updated_by || null, adjusted_at: adjustment?.updated_at || null } }), month })
  }
  if (path === 'payroll' && request.method === 'POST') {
    const raw = await request.text()
    if (raw.length > 4096) return json({ error: 'طلب كبير جدًا' }, 413)
    const body = JSON.parse(raw) as { employee_id?: unknown; month?: unknown; due_piasters?: unknown; adjustment_piasters?: unknown; note?: unknown; clear?: unknown }
    if (typeof body.employee_id !== 'string' || body.employee_id.length > 64 || typeof body.month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(body.month)) return json({ error: 'الموظف أو الشهر غير صحيح' }, 422)
    const employee = await env.DB!.prepare('SELECT id,name,job_title,active,created_at,monthly_salary_piasters,weekly_days_off,max_daily_hours,max_monthly_hours,weekly_work_windows,work_schedule_locked,work_schedule_effective_day FROM employees WHERE id=?').bind(body.employee_id).first<Employee>()
    if (!employee) return json({ error: 'الموظف غير موجود' }, 404)
    if (body.clear === true) {
      await env.DB!.prepare('DELETE FROM employee_payroll_adjustments WHERE employee_id=? AND month=?').bind(body.employee_id, body.month).run()
      return json({ success: true, cleared: true })
    }
    const relative = body.adjustment_piasters !== undefined
    const amount = relative ? body.adjustment_piasters : body.due_piasters
    if ((relative && body.due_piasters !== undefined) || !Number.isSafeInteger(amount) || Math.abs(amount as number) > 10000000000 || (!relative && (amount as number) < 0)  || (body.note !== undefined && (typeof body.note !== 'string' || body.note.length > 500))) return json({ error: 'أدخل زيادة أو خصمًا بالجنيه والقروش، مع ملاحظة اختيارية.' }, 422)
    const [attendance, requests] = await Promise.all([
      env.DB!.prepare('SELECT id,employee_id,day,check_in,check_out FROM attendance_shifts WHERE employee_id=? AND day>=? AND day<=?').bind(employee.id, body.month+'-01', body.month+'-31').all<Attendance>(),
      env.DB!.prepare("SELECT employee_id,day,type,status FROM employee_requests WHERE employee_id=? AND type='leave' AND status='approved' AND day>=? AND day<=?").bind(employee.id,body.month+'-01',body.month+'-31').all<{employee_id:string;day:string;type:string;status:string}>(),
    ])
    const base = calculatePayroll(await withHourlyRates(env,[employee],body.month),attendance.results,requests.results,body.month)![0].due_piasters
    // Older clients submit a target total. Preserve its difference, never freeze future accrual.
    const delta = relative ? amount as number : (amount as number)-base
    const snapshot = Math.max(0,base+delta)
    if(snapshot>10000000000)return json({error:'القيمة تتجاوز الحد المسموح'},422)
    await env.DB!.prepare('INSERT INTO employee_payroll_adjustments(employee_id,month,due_piasters,adjustment_piasters,note,updated_by,updated_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(employee_id,month) DO UPDATE SET due_piasters=excluded.due_piasters,adjustment_piasters=excluded.adjustment_piasters,note=excluded.note,updated_by=excluded.updated_by,updated_at=excluded.updated_at').bind(body.employee_id, body.month, snapshot, delta, typeof body.note === 'string' ? body.note.trim() : '', env.ADMIN_EMAIL?.trim() || 'admin', Date.now()).run()
    return json({ success: true })
  }
  if (path !== 'employees') return json({ error: 'غير مسموح' }, 405)
  if (request.method === 'GET') {
    const rows = await env.DB!.prepare('SELECT id, name, job_title, email, active, manage_projects, manage_articles, manage_hub_subscriptions, manage_store_subscriptions, create_store, view_ecosystem_stats, track_projects, view_d1_usage, add_passwords, view_passwords, monthly_salary_piasters, weekly_days_off, view_absences, view_due,max_daily_hours,max_monthly_hours,weekly_work_windows,work_schedule_locked,work_schedule_effective_day FROM employees ORDER BY created_at').all<Employee>()
    for(const row of rows.results)Object.assign(row,await crmRights(env,row.id),await storeRights(env,row))
    return json({ employees: (await withHourlyRates(env,rows.results,cairoDay().slice(0,7))).map(row => ({ ...row, manage_articles: row.manage_articles || 0, weekly_days_off: parseDaysOff(row.weekly_days_off), weekly_work_windows: parseWorkWindows(row.weekly_work_windows), work_schedule_locked: row.work_schedule_locked === 1 })) })
  }
  if (request.method === 'DELETE') {
    const raw = await request.text()
    if (raw.length > 1024) return json({ error: 'طلب كبير جدًا' }, 413)
    const body = JSON.parse(raw) as { id?: unknown }
    if (typeof body.id !== 'string' || body.id.length > 64) return json({ error: 'حساب الموظف غير صحيح' }, 422)
    const employee = await env.DB!.prepare('SELECT id FROM employees WHERE id = ?').bind(body.id).first()
    if (!employee) return json({ error: 'الموظف غير موجود' }, 404)
    // Keep attendance, requests, and payroll history; revoke login access immediately.
    await env.DB!.prepare('UPDATE employees SET active = 0 WHERE id = ?').bind(body.id).run()
    await env.DB!.prepare('DELETE FROM employee_sessions WHERE employee_id = ?').bind(body.id).run()
    return json({ success: true, deactivated: true })
  }
  if (request.method === 'POST') {
    const raw = await request.text()
    if (raw.length > 4096) return json({ error: 'طلب كبير جدًا' }, 413)
    const body = JSON.parse(raw)
    if (typeof body.name !== 'string' || !body.name.trim() || body.name.length > 150 || typeof body.job_title !== 'string' || !body.job_title.trim() || body.job_title.length > 150 || typeof body.email !== 'string' || body.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) return json({ error: 'راجع اسم الموظف والوظيفة والإيميل' }, 422)
    const existing = body.id ? await env.DB!.prepare('SELECT * FROM employees WHERE id = ?').bind(body.id).first<Employee>() : null
    if (body.id && !existing) return json({ error: 'الموظف غير موجود' }, 404)
    if ((!existing || body.password) && (typeof body.password !== 'string' || body.password.length < 12 || body.password.length > 256)) return json({ error: 'كلمة المرور يجب أن تكون بين ١٢ و٢٥٦ حرفًا' }, 422)
    if (body.active !== undefined && ![0, 1].includes(body.active)) return json({ error: 'حالة غير صحيحة' }, 422)
    for (const key of ['add_passwords', 'view_passwords', 'track_projects', 'manage_projects', 'manage_articles', 'manage_hub_subscriptions', 'manage_store_subscriptions', 'create_store', ...STORE_PERMISSION_KEYS, 'view_ecosystem_stats', 'view_d1_usage', 'view_absences', 'view_due']) if (body[key] !== undefined && ![0, 1].includes(body[key])) return json({ error: 'صلاحية موظف غير صحيحة' }, 422)
    if (body.monthly_salary_piasters !== undefined && (!Number.isSafeInteger(body.monthly_salary_piasters) || body.monthly_salary_piasters < 0 || body.monthly_salary_piasters > 10000000000)) return json({ error: 'المرتب الشهري غير صحيح' }, 422)
    for (const key of ['max_daily_hours', 'max_monthly_hours']) if (body[key] !== undefined && (typeof body[key] !== 'number' || !Number.isFinite(body[key]) || body[key] <= 0 || body[key] > (key === 'max_daily_hours' ? 24 : 744))) return json({ error: 'حد ساعات العمل غير صحيح' }, 422)
    if (body.weekly_days_off !== undefined && (!Array.isArray(body.weekly_days_off) || body.weekly_days_off.length > 6 || body.weekly_days_off.some((day: unknown) => !Number.isInteger(day) || (day as number) < 0 || (day as number) > 6) || new Set(body.weekly_days_off).size !== body.weekly_days_off.length)) return json({ error: 'اختار أيام راحة أسبوعية صحيحة (بحد أقصى ٦ أيام)' }, 422)
    if (body.weekly_work_windows !== undefined && !validWorkWindows(body.weekly_work_windows)) return json({ error: 'راجع أوقات الورديات؛ يجب أن تكون مرتبة وغير متداخلة داخل اليوم.' }, 422)
    if (body.work_schedule_locked !== undefined && ![0, 1, true, false].includes(body.work_schedule_locked)) return json({ error: 'حالة تثبيت ساعات العمل غير صحيحة.' }, 422)
    if(body.work_schedule_effective_day===''&&!body.weekly_work_windows&&body.work_schedule_locked===undefined)delete body.work_schedule_effective_day
    if (body.work_schedule_effective_day !== undefined && !validCalendarDay(body.work_schedule_effective_day)) return json({ error: 'تاريخ بداية الجدول غير صحيح.' }, 422)
    const email = body.email.trim().toLowerCase()
    const duplicate = await env.DB!.prepare('SELECT id FROM employees WHERE email = ? AND id != ?').bind(email, existing?.id || '').first()
    if (duplicate) return json({ error: 'الإيميل مستخدم لموظف آخر' }, 409)
    const id = existing?.id || crypto.randomUUID()
    const credential = body.password ? await passwordHash(body.password) : existing!.password_hash
    const active = body.active ?? existing?.active ?? 1
    const manageProjects = body.manage_projects ?? existing?.manage_projects ?? 0
    const manageArticles = body.manage_articles ?? existing?.manage_articles ?? 0
    const manageHubSubscriptions = body.manage_hub_subscriptions ?? existing?.manage_hub_subscriptions ?? 0
    const manageStoreSubscriptions = body.store_renew ?? body.manage_store_subscriptions ?? existing?.manage_store_subscriptions ?? 0
    const createStore = body.store_create ?? body.create_store ?? existing?.create_store ?? 0
    const viewEcosystemStats = body.view_ecosystem_stats ?? existing?.view_ecosystem_stats ?? 0
    const trackProjects = body.track_projects ?? existing?.track_projects ?? 0
    const viewD1Usage = body.view_d1_usage ?? existing?.view_d1_usage ?? 0
    const viewAbsences = body.view_absences ?? existing?.view_absences ?? 1
    const viewDue = body.view_due ?? existing?.view_due ?? 0
    if (body.hourly_rate_piasters !== undefined && (!Number.isSafeInteger(body.hourly_rate_piasters) || body.hourly_rate_piasters < 0 || body.hourly_rate_piasters > 100000000)) return json({error:'سعر الساعة غير صحيح'},422)
    const salary = body.monthly_salary_piasters ?? existing?.monthly_salary_piasters ?? 0
    const maxDaily = body.max_daily_hours ?? existing?.max_daily_hours ?? 4
    const maxMonthly = body.max_monthly_hours ?? existing?.max_monthly_hours ?? 104
    const daysOff = JSON.stringify(body.weekly_days_off ?? parseDaysOff(existing?.weekly_days_off || '[5]'))
    const workWindows = JSON.stringify(body.weekly_work_windows ?? parseWorkWindows(existing?.weekly_work_windows || '{}'))
    const scheduleLocked = body.work_schedule_locked === undefined ? (existing?.work_schedule_locked || 0) : Number(body.work_schedule_locked === true || body.work_schedule_locked === 1)
    const scheduleEffectiveDay = body.work_schedule_effective_day ?? existing?.work_schedule_effective_day ?? ''
    const saveEmployee = env.DB!.prepare('INSERT INTO employees(id,name,job_title,email,password_hash,active,created_at,manage_projects,manage_articles,manage_hub_subscriptions,manage_store_subscriptions,create_store,view_ecosystem_stats,track_projects,view_d1_usage,monthly_salary_piasters,weekly_days_off,view_absences,view_due,max_daily_hours,max_monthly_hours,add_passwords,view_passwords,weekly_work_windows,work_schedule_locked,work_schedule_effective_day) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,job_title=excluded.job_title,email=excluded.email,password_hash=excluded.password_hash,active=excluded.active,manage_projects=excluded.manage_projects,manage_articles=excluded.manage_articles,manage_hub_subscriptions=excluded.manage_hub_subscriptions,manage_store_subscriptions=excluded.manage_store_subscriptions,create_store=excluded.create_store,view_ecosystem_stats=excluded.view_ecosystem_stats,track_projects=excluded.track_projects,view_d1_usage=excluded.view_d1_usage,monthly_salary_piasters=excluded.monthly_salary_piasters,weekly_days_off=excluded.weekly_days_off,view_absences=excluded.view_absences,view_due=excluded.view_due,max_daily_hours=excluded.max_daily_hours,max_monthly_hours=excluded.max_monthly_hours,add_passwords=excluded.add_passwords,view_passwords=excluded.view_passwords,weekly_work_windows=excluded.weekly_work_windows,work_schedule_locked=excluded.work_schedule_locked,work_schedule_effective_day=excluded.work_schedule_effective_day')
      .bind(id, body.name.trim(), body.job_title.trim(), email, credential, active, existing?.created_at || Date.now(), manageProjects, manageArticles, manageHubSubscriptions, manageStoreSubscriptions, createStore, viewEcosystemStats, trackProjects, viewD1Usage, salary, daysOff, viewAbsences, viewDue, maxDaily, maxMonthly, body.add_passwords ?? existing?.add_passwords ?? 0, body.view_passwords ?? existing?.view_passwords ?? 0, workWindows, scheduleLocked, scheduleEffectiveDay)
    const statements = [saveEmployee]
    if(['crm_view','crm_add','crm_edit','crm_delete'].some(k=>body[k]!==undefined)){
      await ensureCrm(env);const old=await crmRights(env,String(id));
      const view=body.crm_view??old.crm_view,add=body.crm_add??old.crm_add,edit=body.crm_edit??old.crm_edit,remove=body.crm_delete??old.crm_delete;
      if([view,add,edit,remove].some(v=>![0,1].includes(v))||((add||edit||remove)&&!view))return json({error:'صلاحيات CRM تستلزم المشاهدة أولًا'},422)
      statements.push(env.DB!.prepare('INSERT INTO crm_permissions(employee_id,can_view,can_add,can_edit,can_delete) VALUES(?,?,?,?,?) ON CONFLICT(employee_id) DO UPDATE SET can_view=excluded.can_view,can_add=excluded.can_add,can_edit=excluded.can_edit,can_delete=excluded.can_delete').bind(id,view,add,edit,remove))
    }
    if([...STORE_PERMISSION_KEYS,'create_store','manage_store_subscriptions'].some(k=>body[k]!==undefined)){
      await ensureStorePermissions(env);
      const old=await storeRights(env,{id:String(id),create_store:existing?.create_store,manage_store_subscriptions:existing?.manage_store_subscriptions});
      const sv=body.store_view??(body.manage_store_subscriptions===1?1:old.store_view);
      const sc=body.store_create??body.create_store??old.store_create;
      const sr=body.store_renew??body.manage_store_subscriptions??old.store_renew;
      const st=body.store_toggle??old.store_toggle;
      const str=body.store_trial??old.store_trial;
      const sd=body.store_domains??old.store_domains;
      const sx=body.store_cancel??old.store_cancel;
      const sdel=body.store_delete??old.store_delete;
      if([sv,sc,sr,st,str,sd,sx,sdel].some(v=>![0,1].includes(v))||((sr||st||str||sd||sx||sdel)&&!sv))return json({error:'صلاحيات إدارة المتاجر تستلزم صلاحية المشاهدة أولًا'},422)
      statements.push(env.DB!.prepare('INSERT INTO employee_store_permissions(employee_id,can_view,can_create,can_renew,can_toggle,can_trial,can_domains,can_cancel,can_delete) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(employee_id) DO UPDATE SET can_view=excluded.can_view,can_create=excluded.can_create,can_renew=excluded.can_renew,can_toggle=excluded.can_toggle,can_trial=excluded.can_trial,can_domains=excluded.can_domains,can_cancel=excluded.can_cancel,can_delete=excluded.can_delete').bind(id,sv,sc,sr,st,str,sd,sx,sdel))
    }
    if (body.hourly_rate_piasters !== undefined || !existing) statements.push(env.DB!.prepare('INSERT INTO employee_hourly_rates(employee_id,month,rate_piasters,updated_at) VALUES(?,?,?,?) ON CONFLICT(employee_id,month) DO UPDATE SET rate_piasters=excluded.rate_piasters,updated_at=excluded.updated_at').bind(id,cairoDay().slice(0,7),body.hourly_rate_piasters ?? Math.round(salary/maxMonthly),Date.now()))
    await env.DB!.batch(statements)
    if (!active || body.password || email !== existing?.email) await env.DB!.prepare('DELETE FROM employee_sessions WHERE employee_id = ?').bind(id).run()
    return json({ success: true })
  }
  return json({ error: 'غير مسموح' }, 405)
}
function parseDaysOff(value: string) { try { const days = JSON.parse(value || '[5]'); return Array.isArray(days) && days.every(day => Number.isInteger(day) && day >= 0 && day <= 6) ? days : [5] } catch { return [5] } }
