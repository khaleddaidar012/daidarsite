const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')
const { DatabaseSync } = require('node:sqlite')
const { pbkdf2Sync, createECDH, createHmac, createDecipheriv, randomBytes } = require('node:crypto')
function load(file, dependencies = {}) {
  if (file === 'functions/api/hub/[[path]].ts') dependencies['../../../src/lib/hub-basic'] = load('src/lib/hub-basic.ts')
  if (['functions/api/admin/[[path]].ts', 'functions/api/employee/[[path]].ts'].includes(file)) dependencies['../../lib/password-vault'] = load('functions/lib/password-vault.ts', { './store': dependencies['../../lib/store'] })
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const module = { exports: {} }
  new Function('require', 'module', 'exports', code)(name => dependencies[name] || (name.startsWith('.') && fs.existsSync(require('node:path').resolve(require('node:path').dirname(file),name)+'.ts') ? load(require('node:path').resolve(require('node:path').dirname(file),name)+'.ts') : require(name)), module, module.exports)
  return module.exports
}
const sqlite = new DatabaseSync(':memory:')
sqlite.exec(fs.readFileSync('migrations/0001_admin.sql', 'utf8'))
sqlite.exec(fs.readFileSync('migrations/0006_admin_notifications.sql', 'utf8'))
sqlite.exec(fs.readFileSync('migrations/0031_free_tool_analytics.sql', 'utf8'))
const DB = {
  prepare(sql) {
    let args = []
    return { bind(...values) { args = values; return this }, async run() { return sqlite.prepare(sql).run(...args) }, async first() { return sqlite.prepare(sql).get(...args) || null }, async all() { return { results: sqlite.prepare(sql).all(...args) } } }
  },
  async batch(statements) { return Promise.all(statements.map(s => s.run())) },
}
const store = load('functions/lib/store.ts')
const d1Usage = load('functions/lib/d1-usage.ts', { './store': store })
const notifications = load('functions/lib/notifications.ts', { './store': store })
const vapid = load('functions/lib/vapid.ts')
const employeeLib = load('functions/lib/employees.ts', { './store': store })
const delegatedStoreCalls = []
const originalProjects = load('src/data/projects.ts')
const projectLib = load('functions/lib/projects.ts', { './store': store, '../../src/data/projects': originalProjects })
const hubApi = load('functions/api/hub/[[path]].ts', { '../../lib/store': store })
const hubAdmin = load('functions/lib/hub-admin.ts', { './store': store, '../api/hub/[[path]]': hubApi })
const visibility = load('functions/lib/project-client-visibility.ts')
const workProjectLib = load('functions/lib/work-projects.ts', { './store': store, './project-client-visibility': visibility })
const trackingApi = load('functions/api/tracking.ts', { '../lib/store': store, '../lib/project-client-visibility': visibility }).onRequest
const serviceConfig = load('src/lib/system-management.ts')
const serviceSubsLib = load('functions/lib/service-subscriptions.ts', {'./store':store,'./employees':employeeLib,'../../src/lib/system-management':serviceConfig})
const chatLib=load('functions/lib/staff-chat.ts',{'./store':store})
const articleContent=load('src/lib/article-content.ts')
const articlesLib=load('functions/lib/articles.ts',{'./store':store,'./notifications':notifications,'../../src/lib/article-content':articleContent})
const admin = load('functions/api/admin/[[path]].ts', { '../../lib/articles':articlesLib, '../../lib/staff-chat':chatLib, '../../lib/service-subscriptions':serviceSubsLib, '../../lib/work-projects': workProjectLib, '../../lib/store': store, '../../lib/employees': employeeLib, '../../lib/projects': projectLib, '../../lib/hub-admin': hubAdmin, '../../lib/d1-usage': d1Usage, '../../lib/notifications': notifications }).onRequest
const employeeApi = load('functions/api/employee/[[path]].ts', { '../../lib/articles':articlesLib, '../../lib/staff-chat':chatLib, '../../lib/work-projects': workProjectLib, '../../lib/store': store, '../../lib/employees': employeeLib, '../../lib/projects': projectLib, '../../lib/hub-admin': hubAdmin, '../../lib/d1-usage': d1Usage, '../../lib/notifications': notifications, '../../lib/vapid': vapid, '../../../matjari/functions/api/[[route]]': { handleStoreRequest: async (request) => { delegatedStoreCalls.push({ url: request.url, method: request.method, body: request.method === 'GET' ? null : await request.clone().json() }); return Response.json({ success: true, merchants: request.method === 'GET' ? [{ store: { id: 'store-test' }, user: { username: 'store-test' } }] : [] }) } } }).onRequest
const visit = load('functions/api/visit.ts', { '../lib/store': store }).onRequestPost
const publicProjects = load('functions/api/projects.ts', { '../lib/store': store }).onRequestGet
const contact = load('functions/api/contact.ts', { '../lib/store': store, '../lib/notifications': notifications }).onRequestPost
const salt = 'ab'.repeat(24)
const password = 'test-password-long'
const env = { DB, ADMIN_EMAIL: 'admin@example.com', ADMIN_PASSWORD_HASH: salt + ':' + pbkdf2Sync(password, salt, 100000, 32, 'sha256').toString('hex'), VAPID_PUBLIC_KEY: 'B'.repeat(87) }
function request(path, method = 'GET', body, cookie, origin = 'https://test.example') {
  return new Request('https://test.example/api/admin/' + path, { method, headers: { Origin: origin, 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) })
}
async function call(path, method, body, cookie, origin) { return admin({ request: request(path, method, body, cookie, origin), env }) }
async function test() {
  const pushLib = load('workers/attendance-push/worker.ts', { '../../functions/lib/vapid': vapid })
  assert.equal(pushLib.nextPresenceAlertAt(1, 1000), 301000, 'second presence alert is 5 minutes after the first')
  assert.equal(pushLib.nextPresenceAlertAt(2, 1000), 901000, 'third presence alert is 15 minutes after the first')
  assert.equal(pushLib.presenceCheckoutAt(901000, 1000), 901000, 'unanswered third alert stops attendance at the third alert time')
  assert.equal(pushLib.presenceCheckoutAt(null, 1000), 1000, 'without an alert time, presence falls back to the last confirmation')
  assert.deepEqual(pushLib.presencePromptTimestamps(3, 901000, 1000), { promptSentAt: 901000, firstAlertAt: 1000 }, 'the third alert time is retained separately from the first-alert schedule anchor')
  const receiver = createECDH('prime256v1'); receiver.generateKeys()
  const pushSub = { endpoint: 'https://push.example/test', p256dh: receiver.getPublicKey().toString('base64url'), auth: randomBytes(16).toString('base64url') }
  const pushPlaintext = JSON.stringify({ title: 'تأكيد الحضور', stage: 2 })
  const encryptedPush = Buffer.from(await pushLib.encryptPushPayload(pushSub, pushPlaintext))
  const senderLength = encryptedPush[20]
  assert.equal(senderLength, 65)
  const shared = receiver.computeSecret(encryptedPush.subarray(21, 21 + senderLength))
  const hmac = (key, data) => createHmac('sha256', key).update(data).digest()
  const expand = (prk, info, length) => { let prior=Buffer.alloc(0), output=Buffer.alloc(0), counter=1; while(output.length<length){prior=hmac(prk,Buffer.concat([prior,Buffer.from(info),Buffer.from([counter++])]));output=Buffer.concat([output,prior])}return output.subarray(0,length) }
  const authPrk = hmac(Buffer.from(pushSub.auth,'base64url'), shared)
  const inputKey = expand(authPrk, Buffer.concat([Buffer.from('WebPush: info\0'),Buffer.from(pushSub.p256dh,'base64url'),encryptedPush.subarray(21,86)]), 32)
  const contentPrk = hmac(encryptedPush.subarray(0,16), inputKey)
  const cek = expand(contentPrk, 'Content-Encoding: aes128gcm\0', 16)
  const nonce = expand(contentPrk, 'Content-Encoding: nonce\0', 12)
  const ciphertext = encryptedPush.subarray(21+senderLength)
  const decipher = createDecipheriv('aes-128-gcm', cek, nonce)
  decipher.setAuthTag(ciphertext.subarray(-16))
  const decryptedPush = Buffer.concat([decipher.update(ciphertext.subarray(0,-16)),decipher.final()])
  assert.equal(decryptedPush.at(-1), 2)
  assert.equal(decryptedPush.subarray(0,-1).toString(), pushPlaintext)
  for (const path of ['chat', 'session', 'stats', 'messages', 'projects', 'd1-usage', 'database-backup']) assert.equal((await call(path)).status, 401)
  assert.equal((await call('database-backup', 'POST', {}, undefined, 'https://evil.example')).status, 403)
  assert.equal((await call('projects', 'POST', {})).status, 401)
  assert.equal((await call('login', 'POST', { email: env.ADMIN_EMAIL, password }, undefined, 'https://evil.example')).status, 403)
  assert.equal((await call('login', 'POST', { email: env.ADMIN_EMAIL, password: 'wrong' })).status, 401)
  let response = await call('login', 'POST', { email: env.ADMIN_EMAIL, password })
  assert.equal(response.status, 200)
  const cookie = response.headers.get('set-cookie').split(';')[0]
  assert.match(response.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/)
  assert.match(response.headers.get('set-cookie'), /Secure/)
  assert.equal((await call('session', 'GET', undefined, cookie)).status, 200)
  {
  const freeToolEvents = load('functions/api/free-tool-events.ts').onRequest
  const { readToolFilters, toolReportHref, publicToolHref } = load('src/lib/free-tool-report.ts')
  const { FREE_TOOLS, FREE_TOOLS_HUB_SLUG } = load('src/data/tools.ts')
  for (const tool of ['', FREE_TOOLS_HUB_SLUG, ...FREE_TOOLS.map(item => item.slug)]) {
    for (const days of [1, 7, 30, 90]) {
      const url = new URL(toolReportHref(tool, days), 'https://test.example')
      assert.equal(url.pathname, '/admin')
      assert.equal(url.searchParams.get('section'), 'free-tools')
      assert.deepEqual(readToolFilters(url.searchParams), { tool, days })
    }
  }
  assert.equal(publicToolHref(FREE_TOOLS_HUB_SLUG), '/ar/tools')
  assert.equal(publicToolHref('discount-calculator'), '/ar/tools/discount-calculator')
  assert.deepEqual(readToolFilters(new URLSearchParams('tool=unknown&days=-7')), { tool: '', days: 7 })
  const slug = 'discount-calculator'
  const session = crypto.randomUUID()
  const emitTool = (kind, { allowed = true, origin = 'https://test.example', id = session, tool = slug } = {}) =>
    freeToolEvents({env, request: new Request(origin + '/api/free-tool-events', {
      method: 'POST',
      headers: { Origin: origin, Cookie: allowed ? 'matjari_growth_consent=analytics' : 'matjari_growth_consent=essential' },
      body: JSON.stringify({slug:tool,kind,session:id,source:'direct'}),
    })})
  assert.equal((await call('free-tool-analytics', 'GET')).status,401)
  assert.equal((await emitTool('visit', {allowed:false})).status,204)
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM free_tool_events').get().n,0)
  assert.equal((await emitTool('visit',{tool:'unknown-tool'})).status,400)
  for (const kind of ['visit','visit','use','matjari','request']) assert.equal((await emitTool(kind)).status,204)
  assert.equal((await emitTool('visit',{origin:'https://preview.example'})).status,204)
  const report = (await (await call('free-tool-analytics?days=1','GET',undefined,cookie)).json()).counts
  assert.equal(report.length,4)
  assert.ok(report.every(row => row.count===1 && row.slug===slug))
  const readToolInbox = async () => (await (await call('free-tool-analytics?inbox=1','GET',undefined,cookie)).json()).inbox
  const [notice] = await readToolInbox()
  assert.equal(notice.count,1)
  assert.equal((await call('free-tool-analytics','POST',{slug,through:notice.through},cookie)).status,200)
  assert.deepEqual(await readToolInbox(),[])
  await emitTool('visit',{id:crypto.randomUUID()})
  assert.equal((await readToolInbox())[0].count,1)
  const hub = 'tools-hub'
  assert.equal((await emitTool('visit', {tool:hub,allowed:false})).status,204)
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM free_tool_events WHERE slug = ?').get(hub).n,0)
  assert.equal((await emitTool('visit', {tool:hub})).status,204)
  assert.equal((await emitTool('visit', {tool:hub})).status,204)
  const hubReport = (await (await call('free-tool-analytics?days=1','GET',undefined,cookie)).json()).counts
  assert.equal(hubReport.find(row => row.slug===hub && row.kind==='visit')?.count,1)
  assert.equal(hubReport.find(row => row.slug===slug && row.kind==='visit')?.count,2)
  const hubNotice = (await readToolInbox()).find(row => row.slug===hub)
  assert.equal(hubNotice?.count,1)
  assert.equal((await call('free-tool-analytics','POST',{slug:hub,through:hubNotice.through},cookie)).status,200)
  assert.equal((await readToolInbox()).some(row => row.slug===hub),false)
  assert.equal((await call('free-tool-analytics','POST',{slug:hub,through:hubNotice.through},cookie)).status,200)
  assert.equal((await call('free-tool-analytics','POST',{slug,through:hubNotice.through},cookie)).status,404)


  }
  const backupResponse = await call('database-backup', 'POST', {}, cookie)
  assert.equal(backupResponse.status, 200)
  assert.match(backupResponse.headers.get('content-disposition'), /daidar-d1-backup-.*\.json/)
  const backupDocument = await backupResponse.json()
  assert.equal(backupDocument.format, 'daidar-d1-json-backup')
  assert.equal(backupDocument.version, 1)
  assert.deepEqual(backupDocument.databases.map(database => database.binding), ['DB'])
  assert.ok(backupDocument.databases[0].schema.some(item => item.name === 'messages'))
  assert.ok(backupDocument.databases[0].tables.some(table => table.name === 'sessions'))
  assert.deepEqual(backupDocument.unavailableBindings, ['ECOSYSTEM_DB', 'ECOSYSTEM_HUB_DB', 'ECOSYSTEM_STORE_DB'])
  assert.equal(JSON.stringify(backupDocument).includes(env.ADMIN_PASSWORD_HASH), false)
  assert.equal((await employeeApi({ request: new Request('https://test.example/api/employee/database-backup', { method: 'POST', headers: { Origin: 'https://test.example' }, body: '{}' }), env })).status, 401)
  assert.equal((await call('notifications', 'GET', undefined, cookie)).status, 200)
  assert.equal((await (await call('notifications', 'GET', undefined, cookie)).json()).unreadMessages, 0)
  const testMessageId = 'message-badge-test'
  await DB.prepare('INSERT INTO messages VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(testMessageId, 'عميل اختبار', 'badge@example.com', '01000000000', 'website', 'اختبار عداد الرسائل', Date.now(), 'pending').run()
  await notifications.recordAdminNotification(env, { id: testMessageId, actor: 'عميل اختبار', eventType: 'badge_test', title: 'رسالة عميل جديدة', detail: 'رسالة اختبار', target: 'messages' })
  assert.equal((await (await call('notifications', 'GET', undefined, cookie)).json()).unreadMessages, 1)
  assert.equal((await call('notifications', 'POST', { messageId: testMessageId }, cookie)).status, 200)
  assert.equal((await (await call('notifications', 'GET', undefined, cookie)).json()).unreadMessages, 0)
  assert.equal(await store.verifyPassword(password, `\n ${env.ADMIN_PASSWORD_HASH} \r\n`), true)
  const normalizedLogin = await admin({ request: request('login', 'POST', { email: env.ADMIN_EMAIL, password }), env: { ...env, ADMIN_EMAIL: ` ${env.ADMIN_EMAIL} `, ADMIN_PASSWORD_HASH: `\n${env.ADMIN_PASSWORD_HASH}\n` } })
  assert.equal(normalizedLogin.status, 200)
  const malformedLogin = await admin({ request: request('login', 'POST', { email: env.ADMIN_EMAIL, password }), env: { ...env, ADMIN_PASSWORD_HASH: `ADMIN_PASSWORD_HASH=${env.ADMIN_PASSWORD_HASH}` } })
  assert.equal(malformedLogin.status, 503)
  assert.equal((await call('session', 'GET', undefined, 'daidar_session=forged')).status, 401)
  const project = { title: 'مشروع', description: 'تفاصيل المشروع', image: 'https://example.com/image.png', link: 'https://example.com', category: 'website' }
  assert.equal((await call('projects', 'POST', { ...project, link: 'javascript:alert(1)' }, cookie)).status, 422)
  response = await call('projects', 'POST', project, cookie)
  assert.equal(response.status, 200)
  const saved = (await response.json()).project
  assert.equal((await (await publicProjects({ env })).json()).projects.length, 1)
  await call('projects', 'POST', { ...project, id: saved.id, title: 'تعديل' }, cookie)
  assert.equal((await (await call('projects', 'GET', undefined, cookie)).json()).projects[0].titleAr, 'تعديل')
  const original = originalProjects.projects[0]
  response = await call('projects', 'POST', { id: original.id, title: 'عنوان المشروع الأصلي الجديد', description: 'وصف محدث', category: original.category, status: 'draft', image: '', link: '' }, cookie)
  assert.equal(response.status, 200)
  const updatedOriginal = (await response.json()).project
  assert.equal(updatedOriginal.slug, original.slug)
  assert.equal(updatedOriginal.managed, false)
  assert.deepEqual(updatedOriginal.featuresAr, original.featuresAr)
  assert.equal(updatedOriginal.status, 'draft')
  assert.equal((await (await call('projects', 'GET', undefined, cookie)).json()).projects.length, originalProjects.projects.length + 1)
  await DB.prepare('DELETE FROM managed_projects WHERE id = ?').bind(original.id).run()
  const visitor = crypto.randomUUID()
  const visitorRequest = () => new Request('https://test.example/api/visit', { method: 'POST', headers: { Origin: 'https://test.example' }, body: JSON.stringify({ visitor }) })
  assert.equal((await visit({ env, request: visitorRequest() })).status, 200)
  await visit({ env, request: visitorRequest() })
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM visits').get().n, 1)
  const now = Date.now()
  for (const [id, status, time] of [['sent', 'sent', now], ['failed', 'failed', now], ['old', 'sent', now - 40 * 86400000]]) sqlite.prepare('INSERT INTO messages VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, 'Name', 'email@example.com', '01234567890', 'website', 'Full message', time, status)
  const stats = (await (await call('stats', 'GET', undefined, cookie)).json()).stats
  assert.equal(stats[0].visitors, 1)
  assert.equal(stats[1].emails, 1)
  assert.equal(stats[2].emails, 1)
  assert.equal(stats[3].emails, 2)
  assert.equal((await (await call('messages?days=7', 'GET', undefined, cookie)).json()).messages.length, 3)
  await call('projects', 'DELETE', { id: saved.id }, cookie)
  assert.equal((await (await publicProjects({ env })).json()).projects.length, 0)
  sqlite.exec(fs.readFileSync('migrations/0002_employees.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0003_hub.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0004_employee_work_permissions.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0005_d1_usage_permission.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0007_employee_payroll.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0008_employee_payroll_visibility.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0011_employee_multiple_shifts.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0013_checkout_accomplishments.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0015_employee_hour_limits.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0017_password_vault.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0018_password_vault_projects_permissions.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0019_employee_ecosystem_permissions.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0016_employee_web_push.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0020_employee_work_schedules.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0021_employee_shift_change_requests.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0022_relative_payroll_adjustments.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0023_hourly_payroll_rates.sql', 'utf8'))
  sqlite.exec(fs.readFileSync('migrations/0024_articles_and_permissions.sql', 'utf8'))
  for (const path of ['employees', 'attendance', 'employee-requests']) assert.equal((await call(path)).status, 401)
  const employeePassword = 'employee-test-password'
  const schedule = []
  const attendanceForPayroll = []
  for (let day = 1; day <= 30; day++) {
    const date = `2026-06-${String(day).padStart(2, '0')}`
    const weekday = new Date(date + 'T00:00:00Z').getUTCDay()
    if ([5, 6].includes(weekday)) continue
    schedule.push(date)
    if (date !== '2026-06-11' && date !== '2026-06-10') attendanceForPayroll.push({ id: date, employee_id: 'payroll-test', day: date, check_in: Date.parse(date + 'T08:00:00Z'), check_out: Date.parse(date + 'T16:00:00Z') })
  }
  const payroll = employeeLib.calculatePayroll([{ id: 'payroll-test', name: 'خالد', job_title: 'مطور', email: 'payroll@example.com', active: 1, password_hash: '', created_at: Date.parse('2026-01-01T00:00:00Z'), manage_projects: 0, manage_hub_subscriptions: 0, view_d1_usage: 0, monthly_salary_piasters: 300000, weekly_days_off: '[5,6]' }], attendanceForPayroll, [{ employee_id: 'payroll-test', day: '2026-06-10', type: 'leave', status: 'approved' }], '2026-06', Date.parse('2026-06-30T12:00:00Z'))
  assert.equal(payroll[0].absent_days, 1)
  assert.equal(payroll[0].approved_leave_days, 1)
  assert.equal(payroll[0].max_daily_hours, 4)
  assert.equal(payroll[0].max_monthly_hours, 104)
  assert.equal(payroll[0].hourly_rate_piasters, Math.round(300000 / 104))
  assert.equal(payroll[0].actual_hours, 80)
  assert.equal(payroll[0].due_piasters, 242300)
  assert.equal(payroll[0].deduction_piasters, 57700)
  assert.equal(employeeLib.cairoDay(Date.parse('2026-10-12T21:30:00Z')), '2026-10-13')
  sqlite.exec(fs.readFileSync('migrations/0009_project_tracking.sql', 'utf8'))
  const missingNotifications=await notifications.adminNotifications(new Request('https://test.example/api/admin/notifications'),{DB:{prepare(){throw Error('D1_ERROR: no such table: admin_notifications')}}})
  assert.equal(missingNotifications.status,503)
  assert.ok((await missingNotifications.json()).error.includes('0006_admin_notifications.sql'))
  const employeeForm = { name: 'خالد', job_title: 'مطور', email: 'khaled@example.com', password: employeePassword, active: 1, manage_projects: 0, manage_hub_subscriptions: 0, view_d1_usage: 0 }
  assert.equal((await call('employees', 'POST', employeeForm, cookie)).status, 200)
  assert.equal((await call('employees', 'POST', employeeForm, cookie)).status, 409)
  await call('employees', 'POST', { ...employeeForm, name: 'أحمد', email: 'ahmed@example.com' }, cookie)
  const employeeList = (await (await call('employees', 'GET', undefined, cookie)).json()).employees
  assert.equal(employeeList.length, 2)
  assert.equal(employeeList[0].password_hash, undefined)
  assert.deepEqual(employeeList[0].weekly_days_off, [5])
  assert.equal(employeeList[0].view_absences, 1)
  assert.equal(employeeList[0].view_due, 0)
  assert.equal(employeeList[0].work_schedule_locked, false)
  assert.deepEqual(employeeList[0].weekly_work_windows, {})
  const khaledWorkWindows = { 0: [{ start: '19:00', end: '23:00' }], 1: [{ start: '19:00', end: '23:00' }], 2: [{ start: '19:00', end: '23:00' }], 3: [{ start: '19:00', end: '23:00' }], 6: [{ start: '12:30', end: '16:00' }, { start: '19:00', end: '23:00' }] }
  assert.equal(employeeLib.validWorkWindows(khaledWorkWindows), true)
  assert.equal(employeeLib.validWorkWindows({ 6: [{ start: '12:30', end: '16:00' }, { start: '15:00', end: '19:00' }] }), false)
  const midnightWindows = Object.fromEntries([0,1,2,3,6].map(day => [day,[{start:'19:00',end:'24:00'}]]))
  assert.equal(employeeLib.validWorkWindows(midnightWindows),true,'allow a midnight end')
  assert.deepEqual(employeeLib.parseWorkWindows(JSON.stringify(midnightWindows)),midnightWindows,'midnight must survive reading and safe employee serialization')
  for(const [start,end] of [['24:00','24:00'],['19:00','24:01'],['19:00','00:00'],['19:00','25:00']])assert.equal(employeeLib.validWorkWindows({1:[{start,end}]}),false)
  assert.equal(employeeLib.validWorkWindows({1:[{start:'19:00',end:'24:00'},{start:'23:00',end:'24:00'}]}),false,'reject overlap at midnight')
  const midnightSchedule = {work_schedule_locked:1,weekly_work_windows:JSON.stringify(midnightWindows)}
  for(const [stamp,allowed] of [['2026-11-23T18:59:59+02:00',false],['2026-11-23T19:00:00+02:00',true],['2026-11-23T23:59:59+02:00',true],['2026-11-24T00:00:00+02:00',false],['2026-11-26T20:00:00+02:00',false],['2026-11-27T20:00:00+02:00',false],['2026-11-28T13:00:00+02:00',false],['2026-11-28T19:00:00+02:00',true]])assert.equal(employeeLib.checkInSchedule(midnightSchedule,Date.parse(stamp)).allowed,allowed,stamp)
  const employeeBeforeMidnight = sqlite.prepare('SELECT * FROM employees WHERE id=?').get(employeeList[0].id)
  assert.equal((await call('employees','POST',{id:employeeList[0].id,name:employeeList[0].name,job_title:employeeList[0].job_title,email:employeeList[0].email,weekly_work_windows:midnightWindows},cookie)).status,200,'admin can save the midnight schedule')
  const employeeAfterMidnight = sqlite.prepare('SELECT * FROM employees WHERE id=?').get(employeeList[0].id)
  assert.deepEqual({...employeeAfterMidnight,weekly_work_windows:employeeBeforeMidnight.weekly_work_windows},{...employeeBeforeMidnight},'saving windows preserves all other employee data')
  assert.deepEqual(JSON.parse(employeeAfterMidnight.weekly_work_windows),midnightWindows)
  assert.equal((await call('employees','POST',{id:employeeList[0].id,name:employeeList[0].name,job_title:employeeList[0].job_title,email:employeeList[0].email,weekly_work_windows:{1:[{start:'19:00',end:'24:01'}]}},cookie)).status,422)
  const saturdayAfternoon = Date.parse('2026-11-07T10:30:00.000Z')
  const saturdayEvening = Date.parse('2026-11-07T17:00:00.000Z')
  const saturdayEnd = Date.parse('2026-11-07T14:00:00.000Z')
  const lockedSchedule = { work_schedule_locked: 1, weekly_work_windows: JSON.stringify(khaledWorkWindows) }
  assert.equal(employeeLib.checkInSchedule(lockedSchedule, saturdayAfternoon).allowed, true)
  assert.equal(employeeLib.checkInSchedule(lockedSchedule, saturdayEvening).allowed, true)
  assert.equal(employeeLib.checkInSchedule(lockedSchedule, saturdayEnd).allowed, false)
  const novemberAccrual = employeeLib.calculatePayroll([{ id:'schedule-payroll',name:'موظف',job_title:'موظف',email:'schedule@example.com',active:1,password_hash:'',created_at:Date.parse('2026-01-01T00:00:00Z'),monthly_salary_piasters:300000,weekly_days_off:'[4,5]',max_daily_hours:7.5,max_monthly_hours:104,work_schedule_locked:1,work_schedule_effective_day:'2026-11-01' }],[],[],'2026-11',Date.parse('2026-11-05T12:00:00Z'))[0]
  assert.equal(novemberAccrual.scheduled_days, 22)
  assert.equal(novemberAccrual.elapsed_workdays, 4)
  assert.equal(novemberAccrual.due_piasters, 54500)
  assert.equal(novemberAccrual.deduction_piasters, 0)
  const midMonthAccrual = employeeLib.calculatePayroll([{ id:'midmonth-payroll',name:'موظف',job_title:'موظف',email:'midmonth@example.com',active:1,password_hash:'',created_at:Date.parse('2026-01-01T00:00:00Z'),monthly_salary_piasters:300000,weekly_days_off:'[4,5]',max_daily_hours:7.5,max_monthly_hours:104,work_schedule_locked:1,work_schedule_effective_day:'2026-11-04' }],[],[],'2026-11',Date.parse('2026-11-05T12:00:00Z'))[0]
  assert.equal(midMonthAccrual.elapsed_workdays, 1)
  assert.equal(midMonthAccrual.due_piasters, 15800, 'salary accrual divides by scheduled days from the effective schedule date')
  assert.equal((await call('employees', 'POST', { id: employeeList[0].id, name: employeeList[0].name, job_title: employeeList[0].job_title, email: employeeList[0].email, weekly_work_windows: {}, work_schedule_locked: true }, cookie)).status, 200)
  assert.equal((await call('employees', 'POST', { ...employeeForm, id: employeeList[0].id, password: '', monthly_salary_piasters: -1 }, cookie)).status, 422)
  const bonusEmployee={id:'accrual-bonus',name:'Test',job_title:'Test',email:'bonus@example.test',active:1,created_at:Date.parse('2026-01-01T00:00:00Z'),monthly_salary_piasters:300000,weekly_days_off:'[4,5]',max_daily_hours:7.5,max_monthly_hours:104,work_schedule_locked:1,work_schedule_effective_day:'2026-11-01'};
  const bonusAdjustment={due_piasters:62000,adjustment_piasters:7500};
  const nov15=employeeLib.calculatePayroll([bonusEmployee],[],[],'2026-11',Date.parse('2026-11-15T12:00:00Z'))[0];
  const nov16=employeeLib.calculatePayroll([bonusEmployee],[],[],'2026-11',Date.parse('2026-11-16T12:00:00Z'))[0];
  assert.equal(employeeLib.adjustedPayrollDue(nov15.due_piasters,bonusAdjustment),143900);
  assert.equal(employeeLib.adjustedPayrollDue(nov16.due_piasters,bonusAdjustment),157500);
  assert.equal(employeeLib.adjustedPayrollDue(10000,{due_piasters:0,adjustment_piasters:-20000}),0);
  assert.equal(employeeLib.adjustedPayrollDue(10000,{due_piasters:62000,adjustment_piasters:null}),62000);
  assert.equal(employeeLib.adjustedPayrollDue(10000,null),10000);
  const payrollMonth = employeeLib.cairoDay().slice(0, 7)
  assert.equal((await call('payroll', 'POST', { employee_id: employeeList[0].id, month: payrollMonth, due_piasters: 288550.5 }, cookie)).status, 422)
  assert.equal((await call('payroll', 'POST', { employee_id: employeeList[0].id, month: payrollMonth, due_piasters: 288500, note: 'مكافأة اختبار' }, cookie)).status, 200)
  const savedPayroll = (await (await call('payroll', 'GET', undefined, cookie)).json()).payroll.find(row => row.employee_id === employeeList[0].id)
  assert.equal(savedPayroll.due_piasters, 288500)
  assert.equal(savedPayroll.adjustment_note, 'مكافأة اختبار')
  assert.equal(savedPayroll.manual_due_piasters,null);
  assert.equal(savedPayroll.adjustment_piasters,288500-savedPayroll.calculated_due_piasters);
  assert.equal((await call('payroll','POST',{employee_id:employeeList[0].id,month:payrollMonth,adjustment_piasters:7500,due_piasters:62000},cookie)).status,422);
  assert.equal((await call('payroll','POST',{employee_id:employeeList[0].id,month:payrollMonth,adjustment_piasters:7550.5},cookie)).status,422);
  const relativeRequest={employee_id:employeeList[0].id,month:payrollMonth,adjustment_piasters:7500,note:'زيادة مستمرة'};
  await call('payroll','POST',relativeRequest,cookie);await call('payroll','POST',relativeRequest,cookie);
  const relativePayroll=(await(await call('payroll','GET',undefined,cookie)).json()).payroll.find(r=>r.employee_id===employeeList[0].id);
  assert.equal(relativePayroll.adjustment_piasters,7500);assert.equal(relativePayroll.due_piasters,relativePayroll.calculated_due_piasters+7500);assert.equal(relativePayroll.manual_due_piasters,null);
  assert.equal((await call('payroll', 'POST', { employee_id: employeeList[0].id, month: payrollMonth, clear: true }, cookie)).status, 200)
  const employeeCall = (path, method = 'GET', body, employeeCookie, origin) => employeeApi({ env, request: new Request(request(path, method, body, employeeCookie, origin).url.replace('/api/admin/', '/api/employee/'), request(path, method, body, employeeCookie, origin)) })
  assert.equal((await employeeCall('check-in', 'POST')).status, 401)
  assert.equal((await employeeCall('login', 'POST', { email: employeeForm.email, password: 'wrong' })).status, 401)
  response = await employeeCall('login', 'POST', { email: employeeForm.email, password: employeePassword })
  assert.equal(response.status, 200)
  const employeeCookie = response.headers.get('set-cookie').split(';')[0]
  {
    const { academyLibrary } = load('functions/lib/academy-library.ts')
    const actor = { kind:'employee', id:'academy-fixture-employee' }
    const other = { kind:'employee', id:'academy-fixture-isolated' }
    const partner = { kind:'partner', id:actor.id }
    const library = (path, body, learner) => academyLibrary(request(path, body ? 'POST' : 'GET', body), DB, path, learner)
    assert.equal((await employeeCall('academy/library')).status,401)
    assert.equal((await employeeCall('academy/library','GET',undefined,employeeCookie)).status,200)
    const bookInput = { title:'Internal fixture', audience:'employee', content:'Chapter one\n---\nChapter two' }
    assert.equal((await library('library/books', bookInput)).status,201)
    const book = sqlite.prepare('SELECT id FROM training_books WHERE title=?').get(bookInput.title).id
    const bookPath = 'library/book/'+book
    assert.equal((await library(bookPath,undefined,actor)).status,404)
    assert.equal((await library(bookPath,{published:true})).status,200)
    assert.equal((await library(bookPath,undefined,partner)).status,404)
    assert.equal((await library(bookPath,{chapter:2},actor)).status,400)
    assert.equal((await library(bookPath,{chapter:1},actor)).status,200)
    assert.equal((await library(bookPath,{chapter:2},actor)).status,200)
    assert.equal((await (await library(bookPath,{chapter:1},actor)).json()).completed_chapters,2)
    assert.equal((await (await library('library',undefined,other)).json()).books[0].completed,0)
    const q = { title:'Exam fixture', book_id:book, passing_score:70, questions:[{prompt:'Pick second',options:['one','two'],correct:1}] }
    assert.equal((await library('library/exams',q)).status,201)
    const exam = sqlite.prepare('SELECT id FROM training_exams WHERE title=?').get(q.title).id
    const examPath='library/exam/'+exam
    assert.equal((await library(examPath,{answers:[1]},actor)).status,404)
    assert.equal((await library(examPath,{published:true})).status,200)
    assert.equal((await library(examPath,undefined,partner)).status,404)
    assert.equal(Object.hasOwn((await (await library(examPath,undefined,actor)).json()).questions[0],'correct'),false)
    assert.equal((await (await library(examPath,{answers:[1]},actor)).json()).score,100)
    assert.equal((await (await library('library',undefined,other)).json()).exams[0].best_score,null)

    const myInvite = await (await employeeCall('partner-invite','GET',undefined,employeeCookie)).json()
    assert.match(myInvite.url, /DE-[A-F0-9]{24}$/)
    assert.equal(myInvite.bonus_piasters,0)
    const employeeId = sqlite.prepare('SELECT employee_id FROM employee_partner_invites').get().employee_id
    const employeeMail = sqlite.prepare('SELECT email FROM employees WHERE id=?').get(employeeId).email
    const { getOrCreatePartnerProfile } = load('functions/lib/partners-levels.ts')
    const code = myInvite.url.split('/').at(-1)
    const identity = (id,email) => ({ globalUserId:id,email,name:id })
    const friend = await getOrCreatePartnerProfile(DB,identity('partner-test-friend','friend@example.com'),'https://test.example','ar',code)
    const self = await getOrCreatePartnerProfile(DB,identity('partner-test-self',employeeMail),'https://test.example','ar',code)
    assert.equal(sqlite.prepare('SELECT employee_id FROM employee_partner_attributions WHERE partner_id=?').get(friend.id).employee_id,employeeId)
    assert.equal(sqlite.prepare('SELECT employee_id FROM employee_partner_attributions WHERE partner_id=?').get(self.id),undefined)
    sqlite.prepare(`INSERT INTO partner_commissions(id,partner_id,customer_global_user_id,payment_id,gross_amount,commission_rate,commission_amount,level_id,level_number,status)
      VALUES ('fixture-commission',?,'customer','payment',500,20,100,'lv-1',1,'confirmed')`).run(friend.id)
    assert.equal((await (await employeeCall('partner-invite','GET',undefined,employeeCookie)).json()).bonus_piasters,500)
    assert.equal(sqlite.prepare("SELECT commission_amount FROM partner_commissions WHERE id='fixture-commission'").get().commission_amount,100)
    sqlite.exec("UPDATE partner_commissions SET status='refunded' WHERE id='fixture-commission'")
    assert.equal((await (await employeeCall('partner-invite','GET',undefined,employeeCookie)).json()).bonus_piasters,0)
  }
  {
    const { publicAssessment, managePublicAssessments } = load('functions/lib/public-assessments.ts')
    const create = {title:'Fixture exam',article:'Private reading fixture',questions:[{prompt:'Choose',options:['A','B'],correct:1}],published:true}
    const assessment = await (await managePublicAssessments(request('assessments','POST',create), DB)).json()
    const callExam = (body, origin='https://test.example') => publicAssessment(new Request('https://test.example/api/assessment',{method:'POST',headers:{Origin:origin},body:JSON.stringify({id:assessment.id,...body})}),DB)
    assert.equal((await callExam({action:'info'},'https://attacker.example')).status,403)
    assert.equal(Object.hasOwn(await (await callExam({action:'info'})).json(),'article'),false)
    const signup = {action:'register',name:'Test Applicant',email:'applicant@example.com',phone:'01012345678'}
    const started = await (await callExam(signup)).json()
    assert.equal(started.article,create.article)
    assert.equal((await callExam(signup)).status,409)
    assert.equal((await callExam({action:'submit',token:started.token,answers:[1]})).status,400)
    const exam = await (await callExam({action:'start',token:started.token})).json()
    assert.equal(exam.stage,'exam')
    assert.equal(Object.hasOwn(exam,'article'),false)
    assert.equal(Object.hasOwn(exam.questions[0],'correct'),false)
    assert.equal(Object.hasOwn(await (await callExam({action:'status',token:started.token})).json(),'article'),false)
    assert.equal((await callExam({action:'submit',token:started.token,answers:[1]})).status,200)
    assert.equal((await callExam({action:'submit',token:started.token,answers:[0]})).status,200)
    const adminResults=await (await managePublicAssessments(request('assessments'),DB)).json()
    assert.equal(adminResults.attempts.length,1)
    assert.equal(adminResults.attempts[0].score,100)
    assert.equal(adminResults.attempts[0].email,signup.email)

    const invitation = await (await managePublicAssessments(request('assessments','POST',{action:'invite',id:assessment.id,name:'Invited Student',email:'student@example.com'}),DB)).json()
    assert.match(invitation.id,/^[a-f0-9-]{36}$/)
    const repeat = await (await managePublicAssessments(request('assessments','POST',{action:'invite',id:assessment.id,name:'Invited Student',email:'student@example.com'}),DB)).json()
    assert.equal(repeat.id,invitation.id)
    assert.equal((await callExam({action:'register',name:'Wrong',email:'someone@example.com',phone:'01012345678',invite:invitation.id})).status,403)
    assert.equal((await callExam({action:'register',name:'Student',email:'student@example.com',phone:'01012345678',invite:invitation.id})).status,200)
    const inviteReport=await (await managePublicAssessments(request('assessments'),DB)).json()
    assert.equal(inviteReport.invites[0].stage,'reading')
    assert.equal(inviteReport.attempts.find(a=>a.email==='student@example.com').stage,'reading')

    const { saveAcademyArticleProgress,getAcademyLearnerProgress }=load('functions/lib/partners-academy.ts')
    const {getOrCreatePartnerProfile}=load('functions/lib/partners-levels.ts')
    const learner=await getOrCreatePartnerProfile(DB,{globalUserId:'academy-progress-fixture',email:'progress@example.com',name:'Progress Fixture',isPlatformAdmin:true},'https://test.example','ar')
    assert.equal(await saveAcademyArticleProgress(DB,learner.id,{articleId:'missing'}),null)
    const first=await saveAcademyArticleProgress(DB,learner.id,{articleId:'art-1-1',scrollPercent:35,activeSecondsDelta:12})
    assert.equal(first.scroll_percent,35)
    assert.equal(first.active_seconds,12)
    await Promise.all([saveAcademyArticleProgress(DB,learner.id,{articleId:'art-1-1',scrollPercent:12,activeSecondsDelta:5}),
      saveAcademyArticleProgress(DB,learner.id,{articleId:'art-1-1',markCompleted:true,activeSecondsDelta:5})])
    const row=sqlite.prepare("SELECT status,scroll_percent,active_seconds FROM academy_article_progress WHERE partner_id=? AND article_id='art-1-1'").get(learner.id)
    assert.equal(row.status,'completed');assert.equal(row.scroll_percent,100);assert.equal(row.active_seconds,22)
    const report=await getAcademyLearnerProgress(DB)
    assert.ok(report.learners.some(x=>x.id===learner.id))
    assert.ok(report.reading.some(x=>x.learner_id===learner.id&&x.percent===100))


  }
  assert.equal((await employeeCall('check-in', 'POST', {}, employeeCookie)).status, 403)
  const employeeSchedule = { ...khaledWorkWindows, 6: [{ start:'12:30',end:'16:00' },{ start:'19:00',end:'23:00' }] }
  const employeeId = employeeList[0].id
  assert.equal((await call('employees', 'POST', { id: employeeId, name: employeeList[0].name, job_title: employeeList[0].job_title, email: employeeList[0].email, weekly_days_off:[4,5],weekly_work_windows:employeeSchedule,work_schedule_locked:true,work_schedule_effective_day:'2026-11-01',max_daily_hours:7.5,view_due:1 }, cookie)).status, 200)
  const futureWorkdays=[]
  const nextDate=new Date(employeeLib.cairoDay()+'T00:00:00Z')
  for(let offset=0;offset<20&&futureWorkdays.length<3;offset++){nextDate.setUTCDate(nextDate.getUTCDate()+1);const day=nextDate.toISOString().slice(0,10);if(employeeSchedule[String(nextDate.getUTCDay())])futureWorkdays.push(day)}
  const shiftRequest=(day)=>employeeCall('requests','POST',{type:'shift_change',day,start_time:'00:30',end_time:'01:30',reason:'ظرف طارئ'},employeeCookie)
  assert.equal((await shiftRequest(futureWorkdays[0])).status,200)
  assert.equal((await shiftRequest(futureWorkdays[1])).status,200)
  assert.equal((await shiftRequest(futureWorkdays[2])).status,200)
  assert.equal((await shiftRequest(futureWorkdays[2])).status,429)
  const employeeShiftRequests=await employeeCall('requests','GET',undefined,employeeCookie)
  assert.equal((await employeeShiftRequests.json()).shift_change_requests_used,3)
  const shiftApproval=await call('employee-requests','POST',{id:sqlite.prepare('SELECT id FROM employee_shift_change_requests WHERE employee_id=? ORDER BY created_at LIMIT 1').get(employeeId).id,status:'approved',admin_note:'تمت الموافقة'},cookie)
  assert.equal(shiftApproval.status,200)
  assert.equal(sqlite.prepare("SELECT status FROM employee_shift_change_requests WHERE employee_id=? ORDER BY created_at LIMIT 1").get(employeeId).status,'approved')
  assert.equal((await call('employees', 'POST', { id: employeeId, name: employeeList[0].name, job_title: employeeList[0].job_title, email: employeeList[0].email, work_schedule_locked: false }, cookie)).status, 200)
  assert.equal((await employeeCall('ecosystem-stats', 'GET', undefined, employeeCookie)).status, 403)
  assert.equal((await employeeCall('store-admin', 'GET', undefined, employeeCookie)).status, 403)
  assert.equal((await employeeCall('store-admin/store-test/subscription-receipt', 'GET', undefined, employeeCookie)).status, 403)
  assert.equal((await employeeCall('store-admin', 'POST', { store_name: 'متجر اختبار', activity_type: 'عام', whatsapp_number: '01000000000', username: 'store-test', password: 'store-password' }, employeeCookie)).status, 403)
  const storeEmployeeId = employeeList.find(item => item.email === employeeForm.email).id
  assert.equal((await call('crm')).status,401)
  assert.equal((await employeeCall('crm','GET',undefined,employeeCookie)).status,403)
  const crmList=await call('crm','GET',undefined,cookie);assert.equal(crmList.status,200);assert.equal((await crmList.json()).total,0)
  const lead={action:'create',id:crypto.randomUUID(),name:'عميل تجريبي',location:'دمياط',note:'متابعة غدًا\nيفضل الاتصال مساءً',phone:'٠١٠ ١٢٣٤٥٦٧٨',status:'interested',service:'subscription_store'}
  assert.equal((await call('crm','POST',{...lead,status:'invalid'},cookie)).status,422)
  assert.equal((await call('crm','POST',{...lead,phone:'bad'},cookie)).status,422)
  assert.equal((await call('crm','POST',lead,cookie,'https://evil.example')).status,403)
  assert.equal((await call('crm','POST',lead,cookie)).status,200)
  assert.equal((await call('crm','POST',lead,cookie)).status,200)
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM crm_leads').get().n,1)
  const crmGrant=(can_view,can_edit)=>({action:'permissions',employee_id:storeEmployeeId,can_view,can_edit})
  assert.equal((await call('crm','POST',crmGrant(0,1),cookie)).status,422)
  assert.equal((await call('crm','POST',crmGrant(1,0),cookie)).status,200)
  const crmEmployee=(await (await employeeCall('crm','GET',undefined,employeeCookie)).json());assert.equal(crmEmployee.can_edit,false);assert.equal(crmEmployee.leads[0].phone,'01012345678');assert.equal(crmEmployee.leads[0].contact_count,0);assert.equal(crmEmployee.leads[0].last_contacted_at,null)
  const viewOnlyContacts=await employeeCall('crm?action=contacts&lead_id='+lead.id,'GET',undefined,employeeCookie);assert.equal(viewOnlyContacts.status,200);const viewOnlyContactsData=await viewOnlyContacts.json();assert.equal(viewOnlyContactsData.total,0);assert.deepEqual(viewOnlyContactsData.contacts,[]);assert.equal(viewOnlyContactsData.can_edit,false)
  assert.equal((await employeeCall('crm','POST',{action:'log_contact',id:crypto.randomUUID(),lead_id:lead.id,channel:'whatsapp',note:'غير مصرح'},employeeCookie)).status,403)
  assert.equal((await employeeCall('crm','POST',{...lead,id:crypto.randomUUID()},employeeCookie)).status,403)
  assert.equal((await employeeCall('crm','POST',crmGrant(1,1),employeeCookie)).status,403)
  assert.equal((await call('crm','POST',crmGrant(1,1),cookie)).status,200)
  const change={...lead,action:'update',phone:'01012345678',status:'subscribed',revision:1};assert.equal((await employeeCall('crm','POST',change,employeeCookie)).status,200)
  assert.equal((await employeeCall('crm','POST',change,employeeCookie)).status,409)
  assert.equal((await call('crm','POST',{...lead,name:'بيانات مختلفة'},cookie)).status,409)
  sqlite.exec(fs.readFileSync('migrations/0028_crm_contacts.sql','utf8'))
  assert.equal((await call('crm?action=contacts&lead_id=bad','GET',undefined,cookie)).status,422)
  assert.equal((await call('crm?action=contacts&lead_id='+crypto.randomUUID(),'GET',undefined,cookie)).status,404)
  const contact1={action:'log_contact',id:crypto.randomUUID(),lead_id:lead.id,channel:'whatsapp',note:'تم إرسال عرض السعر\nبانتظار الرد'}
  assert.equal((await call('crm','POST',{...contact1,id:'bad'},cookie)).status,422)
  assert.equal((await call('crm','POST',{...contact1,channel:'   '},cookie)).status,422)
  assert.equal((await call('crm','POST',{...contact1,channel:'x'.repeat(81)},cookie)).status,422)
  assert.equal((await call('crm','POST',{...contact1,note:'x'.repeat(2001)},cookie)).status,422)
  assert.equal((await call('crm','POST',{...contact1,lead_id:crypto.randomUUID()},cookie)).status,404)
  assert.equal((await call('crm','POST',contact1,cookie,'https://evil.example')).status,403)
  const savedContact1Res=await call('crm','POST',contact1,cookie);assert.equal(savedContact1Res.status,200)
  const savedContact1=await savedContact1Res.json();assert.equal(savedContact1.contact_count,1);assert.equal(savedContact1.contact.channel,'whatsapp');assert.equal(savedContact1.contact.note,contact1.note);assert.equal(savedContact1.contact.created_by_name,'الإدارة');assert.equal(savedContact1.contact.created_by,undefined)
  const retryContact1=await call('crm','POST',contact1,cookie);assert.equal(retryContact1.status,200);assert.equal((await retryContact1.json()).contact_count,1)
  assert.equal((await call('crm','POST',{...contact1,channel:'phone'},cookie)).status,409)
  const contact2={action:'log_contact',id:crypto.randomUUID(),lead_id:lead.id,channel:'phone',note:'اتصال هاتفي للتأكيد'}
  const savedContact2Res=await employeeCall('crm','POST',contact2,employeeCookie);assert.equal(savedContact2Res.status,200)
  const savedContact2=await savedContact2Res.json();assert.equal(savedContact2.contact_count,2);assert.equal(savedContact2.contact.created_by_name,employeeForm.name);assert.equal(savedContact2.contact.created_by,undefined)
  const contact3={action:'log_contact',id:crypto.randomUUID(),lead_id:lead.id,channel:'تليجرام'}
  const savedContact3Res=await employeeCall('crm','POST',contact3,employeeCookie);assert.equal(savedContact3Res.status,200)
  const savedContact3=await savedContact3Res.json();assert.equal(savedContact3.contact_count,3);assert.equal(savedContact3.contact.note,'')
  const contactHistory=await (await call('crm?action=contacts&lead_id='+lead.id,'GET',undefined,cookie)).json()
  assert.equal(contactHistory.total,3);assert.equal(contactHistory.contacts.length,3)
  assert.ok(contactHistory.contacts.every(c=>c.created_by===undefined))
  assert.ok(contactHistory.contacts.some(c=>c.id===contact1.id&&c.channel==='whatsapp'&&c.note===contact1.note))
  assert.ok(contactHistory.contacts.some(c=>c.id===contact2.id&&c.channel==='phone'&&c.created_by_name===employeeForm.name))
  assert.ok(contactHistory.contacts.some(c=>c.id===contact3.id&&c.channel==='تليجرام'&&c.note===''))
  const matched=(await (await call('crm?q='+encodeURIComponent('٠١٠١٢')+'&status=subscribed&service=subscription_store','GET',undefined,cookie)).json());assert.equal(matched.total,1);assert.equal(matched.leads[0].revision,2);assert.equal(matched.leads[0].note,lead.note);assert.equal(matched.leads[0].contact_count,3);assert.equal(typeof matched.leads[0].last_contacted_at,'number');assert.equal((await call('crm','POST',{...lead,id:crypto.randomUUID(),note:'x'.repeat(2001)},cookie)).status,422)
  assert.equal((await (await call('crm?status=no_response','GET',undefined,cookie)).json()).total,0)
  assert.equal((await employeeCall('crm?action=permissions','GET',undefined,employeeCookie)).status,403)
  assert.equal((await call('crm','POST',crmGrant(0,0),cookie)).status,200)
  assert.equal((await employeeCall('crm','GET',undefined,employeeCookie)).status,403)
  assert.equal((await employeeCall('crm?action=contacts&lead_id='+lead.id,'GET',undefined,employeeCookie)).status,403)
  assert.equal((await employeeCall('crm','POST',{action:'log_contact',id:crypto.randomUUID(),lead_id:lead.id,channel:'whatsapp',note:'مرفوض'},employeeCookie)).status,403)
  assert.equal((await employeeCall('crm','POST',{...change,revision:2},employeeCookie)).status,403)
  const crmAccount={...employeeForm,id:storeEmployeeId,password:'',crm_view:1,crm_add:1,crm_edit:0,crm_delete:0};
  assert.equal((await call('employees','POST',crmAccount,cookie)).status,200);
  const crmAdded={...lead,id:crypto.randomUUID(),name:'إضافة فقط'};
  assert.equal((await employeeCall('crm','POST',crmAdded,employeeCookie)).status,200);
  const granularList=(await (await employeeCall('crm','GET',undefined,employeeCookie)).json());assert.equal(granularList.can_add,true);assert.equal(granularList.can_edit,false);assert.equal(granularList.can_delete,false);
  assert.equal((await employeeCall('crm','POST',{...crmAdded,action:'update',revision:1},employeeCookie)).status,403);
  assert.equal((await employeeCall('crm','POST',{action:'delete',id:crmAdded.id,revision:1},employeeCookie)).status,403);
  assert.equal((await call('employees','POST',{...crmAccount,crm_add:0,crm_delete:1},cookie)).status,200);
  assert.equal((await employeeCall('crm','POST',{...lead,id:crypto.randomUUID()},employeeCookie)).status,403);
  assert.equal((await employeeCall('crm','POST',{action:'delete',id:crmAdded.id,revision:1},employeeCookie)).status,200);
  assert.ok(sqlite.prepare('SELECT deleted_at FROM crm_leads WHERE id=?').get(crmAdded.id).deleted_at);
  assert.equal((await (await employeeCall('crm','GET',undefined,employeeCookie)).json()).leads.some(x=>x.id===crmAdded.id),false);
  assert.equal((await employeeCall('crm?action=contacts&lead_id='+crmAdded.id,'GET',undefined,employeeCookie)).status,404);
  const staffCrm=(await (await call('employees','GET',undefined,cookie)).json()).employees.find(x=>x.id===storeEmployeeId);assert.equal(staffCrm.crm_delete,1);assert.equal(staffCrm.crm_add,0);assert.equal(staffCrm.crm_view,1);
  assert.equal((await call('employees','POST',{...crmAccount,crm_view:0},cookie)).status,422);
  assert.equal((await call('employees','POST',{...crmAccount,crm_view:0,crm_add:0,crm_edit:0,crm_delete:0},cookie)).status,200);
  assert.equal((await employeeCall('crm','GET',undefined,employeeCookie)).status,403);


  assert.equal((await call('employees', 'POST', { ...employeeForm, id: storeEmployeeId, password: '', create_store: 1, manage_store_subscriptions: 1, view_ecosystem_stats: 1 }, cookie)).status, 200)
  sqlite.exec(`CREATE TABLE IF NOT EXISTS stores(id TEXT PRIMARY KEY,name TEXT NOT NULL,is_active INTEGER NOT NULL DEFAULT 0,updated_at TEXT);
    CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,store_id TEXT,username TEXT,is_active INTEGER NOT NULL DEFAULT 1);
    CREATE TABLE IF NOT EXISTS subscriptions(id TEXT PRIMARY KEY,store_id TEXT,plan_name TEXT,status TEXT,start_date TEXT,end_date TEXT,price REAL,created_at TEXT,updated_at TEXT);
    CREATE TABLE IF NOT EXISTS subscription_payment_requests(id TEXT PRIMARY KEY,store_id TEXT,status TEXT,proof_mime TEXT,proof_base64 TEXT,created_at TEXT);`)
  sqlite.exec(fs.readFileSync('matjari/migrations/0004_employee_store_renewal_requests.sql', 'utf8'))
  sqlite.prepare('INSERT INTO stores(id,name) VALUES(?,?)').run('store-test', 'متجر تجريبي')
  sqlite.prepare('INSERT INTO users(id,store_id,username) VALUES(?,?,?)').run('store-user', 'store-test', 'store-test')
  sqlite.prepare('INSERT INTO subscriptions(id,store_id,plan_name,status,start_date,end_date,price,created_at) VALUES(?,?,?,?,?,?,?,?)').run('test-sub', 'store-test', 'اشتراك مدفوع', 'active', '2026-01-01', '2026-12-01', 350, '2026-01-01')
  sqlite.prepare("INSERT INTO subscription_payment_requests(id,store_id,status,proof_mime,proof_base64,created_at) VALUES(?,?,?,?,?,?)").run('customer-proof', 'store-test', 'pending', 'image/png', 'iVBORw0KGgo=', '2026-11-08')
  env.ECOSYSTEM_STORE_DB = DB
  sqlite.exec('DROP TABLE employee_store_renewal_requests')
  const missingRenewalMigration = await employeeCall('store-admin/store-test/renew-subscription', 'POST', { months: 1, receipt_source: 'customer_receipt' }, employeeCookie)
  assert.equal(missingRenewalMigration.status, 503)
  assert.match((await missingRenewalMigration.json()).error, /0004_employee_store_renewal_requests\.sql/)
  sqlite.exec(fs.readFileSync('matjari/migrations/0004_employee_store_renewal_requests.sql', 'utf8'))
  const storeAdminList = await employeeCall('store-admin', 'GET', undefined, employeeCookie)
  assert.equal(storeAdminList.status, 200)
  const listedStore = (await storeAdminList.json()).merchants[0]
  assert.equal(listedStore.customer_payment_tracking_available, true)
  assert.deepEqual({ ...listedStore.customer_subscription_request }, { id: 'customer-proof', store_id: 'store-test', status: 'pending', created_at: '2026-11-08', has_receipt: true })
  const downloadedCustomerReceipt = await employeeCall('store-admin/store-test/subscription-receipt', 'GET', undefined, employeeCookie)
  assert.equal(downloadedCustomerReceipt.status, 200)
  assert.equal(downloadedCustomerReceipt.headers.get('content-type'), 'image/png')
  assert.match(downloadedCustomerReceipt.headers.get('content-disposition'), /attachment/)
  assert.equal((await downloadedCustomerReceipt.arrayBuffer()).byteLength, 8)
  assert.equal((await employeeCall('store-admin', 'POST', { store_name: 'متجر اختبار', activity_type: 'عام', whatsapp_number: '01000000000', username: 'store-test', password: 'store-password', plan_name: 'غير موثوق', duration_months: 1, price: 1 }, employeeCookie)).status, 200)
  assert.equal(delegatedStoreCalls.at(-1).body.plan_name, undefined)
  assert.equal(delegatedStoreCalls.at(-1).body.duration_months, undefined)
  assert.equal(delegatedStoreCalls.at(-1).body.price, undefined)
  assert.equal((await employeeCall('store-admin/store-test/renew-subscription', 'POST', { months: 13 }, employeeCookie)).status, 422)
  const delegatedCountBeforeRenewal = delegatedStoreCalls.length
  const oversizedCustomerReceiptRenewal = await employeeCall('store-admin/store-test/renew-subscription', 'POST', { months: 3, receipt_source: 'customer_receipt' }, employeeCookie)
  assert.equal(oversizedCustomerReceiptRenewal.status, 422)
  const customerReceiptRenewal = await employeeCall('store-admin/store-test/renew-subscription', 'POST', { months: 1, receipt_source: 'customer_receipt' }, employeeCookie)
  assert.equal(customerReceiptRenewal.status, 200)
  assert.equal(delegatedStoreCalls.length, delegatedCountBeforeRenewal)
  assert.equal(sqlite.prepare('SELECT end_date FROM subscriptions WHERE id=?').get('test-sub').end_date, '2026-12-01')
  assert.deepEqual({ ...sqlite.prepare('SELECT months,status,source_payment_request_id,proof_base64 FROM employee_store_renewal_requests').get() }, { months: 1, status: 'pending', source_payment_request_id: 'customer-proof', proof_base64: 'iVBORw0KGgo=' })
  assert.equal((await employeeCall('store-admin/store-test/renew-subscription', 'POST', { months: 1, receipt_source: 'customer_receipt' }, employeeCookie)).status, 409)
  sqlite.prepare("UPDATE employee_store_renewal_requests SET status='rejected' WHERE status='pending'").run()
  const localReceiptRenewal = await employeeCall('store-admin/store-test/renew-subscription', 'POST', { months: 1, receipt_source: 'device_upload', proof: 'data:image/jpeg;base64,aGVsbG8=' }, employeeCookie)
  assert.equal(localReceiptRenewal.status, 200)
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM employee_store_renewal_requests').get().count, 2)
  env.PASSWORD_VAULT_KEY = 'ab'.repeat(32)
  assert.equal((await employeeCall('password-vault', 'GET', undefined, employeeCookie)).status, 403)
  const vaultEmployeeId = employeeList.find(item => item.email === employeeForm.email).id
  const grantVault = async (add, view) => {
    assert.equal((await call('employees', 'POST', { ...employeeForm, id: vaultEmployeeId, password: '', add_passwords: add, view_passwords: view }, cookie)).status, 200)
    const saved = (await (await call('employees', 'GET', undefined, cookie)).json()).employees.find(item => item.id === vaultEmployeeId)
    assert.equal(saved.add_passwords, add); assert.equal(saved.view_passwords, view)
  }
  await grantVault(1, 0)
  assert.equal((await employeeCall('password-vault', 'POST', { project: 'صلاحيات تجريبية', username: 'tester', password: 'test secret', is_admin: false }, employeeCookie)).status, 200)
  const vaultAccounts = await (await employeeCall('password-vault', 'GET', undefined, employeeCookie)).json()
  assert.equal(vaultAccounts.permissions.reveal, false)
  assert.ok(!JSON.stringify(vaultAccounts).includes('test secret'))
  const vaultId = vaultAccounts.accounts[0].id
  assert.equal((await employeeCall('password-vault', 'POST', { id: vaultId, action: 'reveal', reveal: true, admin: true }, employeeCookie)).status, 403)
  assert.equal((await employeeCall('password-vault', 'PUT', { id: vaultId }, employeeCookie)).status, 403)
  await grantVault(0, 1)
  assert.equal((await (await employeeCall('password-vault', 'POST', { id: vaultId, action: 'reveal' }, employeeCookie)).json()).password, 'test secret')
  await grantVault(0, 0)
  assert.equal((await employeeCall('password-vault', 'POST', { id: vaultId, action: 'reveal' }, employeeCookie)).status, 403)
  delete env.PASSWORD_VAULT_KEY
  const employeeIdentity = (await response.json()).employee
  const pushConfig = await employeeCall('push-config','GET',undefined,employeeCookie)
  assert.equal(pushConfig.status,200)
  assert.equal((await pushConfig.json()).publicKey,vapid.VAPID_PUBLIC_KEY)
  const testPushSubscription={endpoint:'https://fcm.googleapis.com/subscription/test',keys:{p256dh:'A'.repeat(87),auth:'B'.repeat(22)}}
  assert.equal((await employeeCall('push-subscription','POST',testPushSubscription,employeeCookie)).status,200)
  assert.equal((await employeeCall('push-subscription','POST',{...testPushSubscription,endpoint:'https://example.org/ssrf'},employeeCookie)).status,422)
  assert.equal(sqlite.prepare('SELECT employee_id FROM employee_push_subscriptions WHERE endpoint=?').get(testPushSubscription.endpoint).employee_id,employeeIdentity.id)
  assert.equal((await employeeCall('push-subscription','DELETE',{endpoint:testPushSubscription.endpoint},employeeCookie)).status,200)
  sqlite.exec(fs.readFileSync('migrations/0014_staff_chat.sql','utf8'))
  const privateChat=await call('chat','POST',{action:'create',id:crypto.randomUUID(),kind:'direct',member_ids:[employeeIdentity.id]},cookie)
  assert.equal(privateChat.status,200)
  const privateChatId=(await privateChat.json()).id
  const employeeChats=await employeeCall('chat','GET',undefined,employeeCookie)
  assert.equal(employeeChats.status,200)
  assert.equal((await employeeChats.json()).actor_key,'employee:'+employeeIdentity.id)
  const chatReply=await employeeCall('chat','POST',{action:'send',thread_id:privateChatId,client_key:crypto.randomUUID(),body:'رد تجريبي',sender_key:'admin'},employeeCookie)
  assert.equal(chatReply.status,200)
  const adminChatMessages=await call('chat?thread='+privateChatId,'GET',undefined,cookie)
  assert.equal((await adminChatMessages.json()).messages[0].sender_key,'employee:'+employeeIdentity.id)
  const forbiddenChat=await call('chat','POST',{action:'create',id:crypto.randomUUID(),kind:'direct',member_ids:[employeeList[1].id]},cookie)
  const forbiddenChatId=(await forbiddenChat.json()).id
  assert.equal((await employeeCall('chat?thread='+forbiddenChatId,'GET',undefined,employeeCookie)).status,403)
  assert.equal((await employeeCall('chat','POST',{action:'send',thread_id:privateChatId,client_key:crypto.randomUUID(),body:'طلب خارجي'},employeeCookie,'https://evil.example')).status,403)
  assert.equal(employeeIdentity.manage_projects, 0)
  assert.equal(employeeIdentity.view_absences, 1)
  assert.equal(employeeIdentity.view_due, 0)
  assert.equal(employeeIdentity.monthly_salary_piasters, undefined)
  assert.equal((await call('work-projects')).status,401)
  assert.equal((await employeeCall('work-projects','GET',undefined,employeeCookie)).status,403)
  const work = {title:'موقع العميل',client_name:'عميل خاص',start_date:'2026-10-18',end_date:'2026-11-03',status:'scheduled',public_note:'تم حجز موعد المشروع',amount_piasters:500000,paid_piasters:100000}
  assert.equal((await call('work-projects','POST',{...work,end_date:'2026-02-30'},cookie)).status,422)
  assert.equal((await call('work-projects','POST',work,cookie)).status,200)
  const savedWork=(await (await call('work-projects','GET',undefined,cookie)).json()).projects[0]
  assert.equal(savedWork.amount_piasters,500000)
  await call('employees','POST',{...employeeForm,id:employeeIdentity.id,password:'',track_projects:1},cookie)
  const employeeWork=(await (await employeeCall('work-projects','GET',undefined,employeeCookie)).json()).projects[0]
  assert.equal(employeeWork.amount_piasters,undefined)
  assert.equal(employeeWork.paid_piasters,undefined)
  assert.equal((await employeeCall('work-projects','POST',{...work,id:savedWork.id},employeeCookie)).status,403)
  const {amount_piasters,paid_piasters,...safeWork}=work
  assert.equal((await employeeCall('work-projects','POST',{...safeWork,id:savedWork.id,status:'in_progress'},employeeCookie)).status,200)
  assert.equal((await (await call('work-projects','GET',undefined,cookie)).json()).projects[0].amount_piasters,500000)
  const publicWork=await trackingApi({env,request:new Request('https://test.example/api/tracking?token='+savedWork.share_token)})
  assert.equal(publicWork.status,200)
  assert.deepEqual(Object.keys((await publicWork.json()).project).sort(),['title','start_date','end_date','status','public_note','updated_at','payments'].sort())
  const clientBalance = (visible, confirmed) => ({id:savedWork.id,action:'client-remaining',visible,...(confirmed===undefined?{}:{confirmed})})
  assert.equal(savedWork.client_remaining_visible,false)
  assert.equal((await call('work-projects','POST',clientBalance(true),cookie)).status,422)
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name='work_project_client_visibility'").get().n,0)
  assert.equal((await employeeCall('work-projects','POST',clientBalance(true,true),employeeCookie)).status,403)
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name='work_project_client_visibility'").get().n,0)
  assert.equal((await call('work-projects','POST',clientBalance(false),cookie)).status,200)
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name='work_project_client_visibility'").get().n,1)
  const publicBalance = async () => (await (await trackingApi({env,request:new Request('https://test.example/api/tracking?token='+savedWork.share_token)})).json()).project
  assert.equal((await publicBalance()).remaining_piasters,undefined)
  assert.equal((await call('work-projects','POST',clientBalance(true),cookie)).status,422)
  assert.equal((await call('work-projects','POST',clientBalance(true,false),cookie)).status,422)
  assert.equal((await employeeCall('work-projects','POST',clientBalance(true,true),employeeCookie)).status,403)
  assert.equal((await call('work-projects','POST',clientBalance(true,true),cookie)).status,200)
  const shownBalance=await publicBalance()
  assert.equal(shownBalance.remaining_piasters,400000)
  assert.equal(shownBalance.amount_piasters,undefined)
  assert.equal(shownBalance.paid_piasters,undefined)
  assert.equal((await (await employeeCall('work-projects','GET',undefined,employeeCookie)).json()).projects[0].client_remaining_visible,undefined)
  assert.equal((await call('work-projects','POST',clientBalance(false),cookie)).status,200)
  assert.equal((await publicBalance()).remaining_piasters,undefined)
  assert.equal((await call('work-projects','POST',clientBalance(true,true),cookie)).status,200)
  assert.equal((await employeeCall('work-projects','POST',{...safeWork,id:savedWork.id,status:'completed'},employeeCookie)).status,200)
  assert.equal((await publicBalance()).remaining_piasters,400000)
  assert.equal((await call('work-projects','POST',{...work,id:savedWork.id,start_date:''},cookie)).status,200)
  const payment={id:savedWork.id,action:'add-payment',payment_id:crypto.randomUUID(),payment_amount:500000,paid_on:'2026-11-01',note:'دفعة ثانية'}
  assert.equal((await employeeCall('work-projects','POST',payment,employeeCookie)).status,403)
  assert.equal((await call('work-projects','POST',{...payment,payment_amount:0},cookie)).status,422)
  assert.equal((await call('work-projects','POST',payment,cookie)).status,200)
  assert.equal((await call('work-projects','POST',payment,cookie)).status,200)
  assert.equal((await call('work-projects','POST',{...payment,payment_amount:100},cookie)).status,409)
  const ledger=await publicBalance();assert.equal(ledger.start_date,'');assert.equal(ledger.payments.length,2);assert.equal(ledger.payments[0].paid_on,null);assert.equal(ledger.payments[1].note,'دفعة ثانية');assert.equal(ledger.payments.reduce((sum,p)=>sum+p.amount_piasters,0),600000)
  assert.equal((await call('work-projects','POST',{...work,id:savedWork.id,paid_piasters:100},cookie)).status,422)

  assert.equal((await publicBalance()).remaining_piasters,0)
  await call('work-projects','POST',{id:savedWork.id,rotate_link:true},cookie)
  assert.equal((await trackingApi({env,request:new Request('https://test.example/api/tracking?token='+savedWork.share_token)})).status,404)
  await call('employees','POST',{...employeeForm,id:employeeIdentity.id,password:'',track_projects:0},cookie)
  assert.equal((await employeeCall('work-projects','GET',undefined,employeeCookie)).status,403)
  assert.equal((await call('service-subscriptions')).status,401)
  assert.equal((await call('service-subscriptions','GET',undefined,employeeCookie)).status,401)
  assert.equal((await call('service-subscriptions','GET',undefined,cookie)).status,503)
  sqlite.exec(fs.readFileSync('migrations/0012_system_management_subscriptions.sql','utf8'))
  const serviceInput={operation_key:crypto.randomUUID(),customer_name:'عميل الخدمة',phone:'01012345678',hours:2,start_hour:20,start_date:'2026-01-31',months:1,payment_method:'vodafone',note:'موعد مؤكد',amount_received_piasters:120000,payment_received:true}
  assert.equal((await call('service-subscriptions','POST',{...serviceInput,payment_received:false},cookie)).status,422)
  assert.equal((await call('service-subscriptions','POST',{...serviceInput,amount_received_piasters:1},cookie)).status,422)
  assert.equal((await call('service-subscriptions','POST',{...serviceInput,start_hour:23},cookie)).status,422)
  assert.equal((await call('service-subscriptions','POST',{...serviceInput,hours:4},cookie)).status,422)
  assert.equal((await call('service-subscriptions','POST',{...serviceInput,start_date:'2026-02-30'},cookie)).status,422)
  assert.equal((await call('service-subscriptions','POST',serviceInput,cookie,'https://evil.example')).status,403)
  const serviceCreated=await call('service-subscriptions','POST',serviceInput,cookie)
  assert.equal(serviceCreated.status,200)
  const serviceId=(await serviceCreated.json()).id
  const retryCreated=await call('service-subscriptions','POST',serviceInput,cookie)
  assert.equal((await retryCreated.json()).id,serviceId)
  assert.equal((await call('service-subscriptions','POST',{...serviceInput,phone:'01011111111'},cookie)).status,409)
  const serviceRows=(await (await call('service-subscriptions','GET',undefined,cookie)).json()).subscriptions
  assert.equal(serviceRows.length,1)
  assert.equal(serviceRows[0].end_date,'2026-02-28')
  assert.equal(serviceRows[0].monthly_price_piasters,120000)
  assert.equal(serviceConfig.serviceEndDate('2024-01-31',1),'2024-02-29')
  assert.equal(serviceConfig.serviceEndDate('2026-12-15',2),'2027-02-15')
  assert.equal((await call('service-subscriptions','POST',{action:'cancel',id:serviceId},cookie)).status,200)
  assert.equal((await (await call('service-subscriptions','GET',undefined,cookie)).json()).subscriptions[0].status,'cancelled')
  const visibleAttendance = await employeeCall('attendance?month=' + employeeLib.cairoDay().slice(0, 7), 'GET', undefined, employeeCookie)
  assert.equal(visibleAttendance.status, 200)
  assert.equal(typeof (await visibleAttendance.json()).payroll.absent_days, 'number')
  assert.equal((await call('employees', 'GET', undefined, employeeCookie)).status, 401)
  assert.equal((await employeeCall('projects', 'GET', undefined, employeeCookie)).status, 403)
  assert.equal((await employeeCall('hub-customers', 'GET', undefined, employeeCookie)).status, 403)
  assert.equal((await employeeCall('d1-usage', 'GET', undefined, employeeCookie)).status, 403)
  assert.equal((await call('employees', 'POST', { ...employeeForm, id: employeeList[0].id, password: '', manage_projects: 1, manage_hub_subscriptions: 1, view_d1_usage: 1 }, cookie)).status, 200)
  await call('employees', 'POST', { ...employeeForm, id: employeeList[0].id, password: '', manage_projects: 1, manage_hub_subscriptions: 1, view_d1_usage: 1, view_absences: 0, view_due: 1, monthly_salary_piasters: 300000 }, cookie)
  const hiddenAbsencesVisibleDue = await (await employeeCall('attendance?month=' + employeeLib.cairoDay().slice(0, 7), 'GET', undefined, employeeCookie)).json()
  assert.equal(hiddenAbsencesVisibleDue.payroll.absent_days, undefined)
  assert.equal(typeof hiddenAbsencesVisibleDue.payroll.due_piasters, 'number')
  await call('payroll','POST',{employee_id:employeeList[0].id,month:payrollMonth,adjustment_piasters:7500},cookie);
  const lockBeforeRateEdit=sqlite.prepare('SELECT work_schedule_locked FROM employees WHERE id=?').get(employeeList[0].id).work_schedule_locked;
  const rateForm={id:employeeList[0].id,name:employeeList[0].name,job_title:employeeList[0].job_title,email:employeeList[0].email,hourly_rate_piasters:3500};
  assert.equal((await call('employees','POST',{...rateForm,hourly_rate_piasters:-1},cookie)).status,422);
  assert.equal((await call('employees','POST',{...rateForm,hourly_rate_piasters:3500.5},cookie)).status,422);
  assert.equal((await call('employees','POST',rateForm,cookie)).status,200);
  assert.equal((await call('employees','POST',rateForm,cookie)).status,200);
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM employee_hourly_rates WHERE employee_id=? AND month=?').get(employeeList[0].id,payrollMonth).n,1,'rate retries replace the current-month rate');
  assert.equal(sqlite.prepare('SELECT work_schedule_locked FROM employees WHERE id=?').get(employeeList[0].id).work_schedule_locked,lockBeforeRateEdit,'rate editing preserves attendance schedule lock');
  assert.equal((await call('payroll','POST',{employee_id:employeeList[0].id,month:payrollMonth,adjustment_piasters:7550},cookie)).status,200,'bonuses accept piasters');
  const ownWithBonus=await(await employeeCall('attendance?month='+payrollMonth,'GET',undefined,employeeCookie)).json();
  const adminWithBonus=(await(await call('payroll','GET',undefined,cookie)).json()).payroll.find(r=>r.employee_id===employeeList[0].id);
  assert.equal(ownWithBonus.payroll.due_piasters,adminWithBonus.due_piasters);assert.equal(adminWithBonus.adjustment_piasters,7550);assert.equal(ownWithBonus.payroll.hourly_rate_piasters,3500);assert.equal(ownWithBonus.payroll.actual_hours,adminWithBonus.actual_hours);assert.equal(adminWithBonus.calculated_due_piasters,Math.round(adminWithBonus.actual_hours*3500));
  await call('payroll','POST',{employee_id:employeeList[0].id,month:payrollMonth,clear:true},cookie);

  assert.equal((await employeeCall('d1-usage', 'GET', undefined, employeeCookie)).status, 503)
  const originalUsageFetch = global.fetch
  env.CLOUDFLARE_ACCOUNT_ID = 'test-account'
  env.CLOUDFLARE_D1_READ_TOKEN = 'test-token'
  env.D1_PLAN = 'free'
  global.fetch = async url => {
    if (String(url).endsWith('/d1/database?page=1&per_page=1000')) return new Response(JSON.stringify({ success: true, result: [{ uuid: 'db-usage-test', name: 'مشروع' }] }), { status: 200 })
    if (String(url).includes('/d1/database/db-usage-test?fields=')) return new Response(JSON.stringify({ success: true, result: { uuid: 'db-usage-test', name: 'مشروع', file_size: 300000000 } }), { status: 200 })
    throw new Error('Unexpected Cloudflare API URL: ' + url)
  }
  try {
    const usageResponse = await employeeCall('d1-usage', 'GET', undefined, employeeCookie)
    assert.equal(usageResponse.status, 200)
    const usage = await usageResponse.json()
    assert.equal(usage.databases[0].usedPercent, 60)
    assert.equal(usage.databases[0].freeBytes, 200000000)
    assert.equal(usage.databases[0].status, 'healthy')
  } finally { global.fetch = originalUsageFetch }
  assert.equal((await employeeCall('projects', 'GET', undefined, employeeCookie)).status, 200)
  const staffProject = { title: 'مشروع الموظف', description: 'وصف تجريبي لمشروع أضافه الموظف.', category: 'website', status: 'draft' }
  assert.equal((await employeeCall('projects', 'POST', staffProject, employeeCookie)).status, 200)
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM admin_notifications WHERE event_type='project_added'").get().n, 1)
  const projectRows = (await (await employeeCall('projects', 'GET', undefined, employeeCookie)).json()).projects
  const savedStaffProject = projectRows.find(p => p.titleAr === staffProject.title)
  assert.ok(savedStaffProject)
  assert.equal(savedStaffProject.status, 'draft')
  assert.equal((await employeeCall('projects', 'DELETE', { id: savedStaffProject.id }, employeeCookie)).status, 403)
  sqlite.prepare('INSERT INTO hub_users(id,email,name,created_at) VALUES(?,?,?,?)').run('customer-a', 'customer@example.com', 'عميل تجربة', Date.now())
  const hubCustomers = await employeeCall('hub-customers?q=customer', 'GET', undefined, employeeCookie)
  assert.equal(hubCustomers.status, 200)
  assert.equal((await hubCustomers.json()).customers[0].email, 'customer@example.com')
  assert.equal((await employeeCall('hub-catalog', 'GET', undefined, employeeCookie)).status, 200)
  const manualPayload = { userId: 'customer-a', productId: 'daidar-flow', activityId: 'general', period: 'monthly', addons: [], renewalSubscriptionId: null }
  const operationKey = 'b32b38f3-2168-46ec-966b-bc2a690b482c'
  assert.equal((await employeeCall('hub-manual-subscriptions', 'POST', { ...manualPayload, operationKey, amountReceived: 34999 }, employeeCookie)).status, 409)
  const grant = await employeeCall('hub-manual-subscriptions', 'POST', { ...manualPayload, operationKey, amountReceived: 35000 }, employeeCookie)
  assert.equal(grant.status, 200)
  const grantData = await grant.json()
  assert.equal(sqlite.prepare('SELECT status FROM hub_orders WHERE id=?').get(grantData.orderId).status, 'approved')
  const manualSub = sqlite.prepare('SELECT * FROM hub_subscriptions WHERE id=?').get(grantData.subscriptionId)
  assert.equal(manualSub.status, 'awaiting_activation')
  assert.equal(JSON.parse(manualSub.snapshot).paymentMode, 'manual')
  assert.equal(sqlite.prepare("SELECT actor FROM hub_audit WHERE action='manual_subscription' AND entity_id=?").get(grantData.orderId).actor, 'khaled@example.com')
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM admin_notifications WHERE event_type='hub_subscription_created'").get().n, 1)
  const grantAgain = await employeeCall('hub-manual-subscriptions', 'POST', { ...manualPayload, operationKey, amountReceived: 35000 }, employeeCookie)
  assert.equal(grantAgain.status, 200)
  assert.equal((await grantAgain.json()).subscriptionId, grantData.subscriptionId)
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM admin_notifications WHERE event_type='hub_subscription_created'").get().n, 1)
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM hub_subscriptions WHERE user_id=?').get('customer-a').n, 1)
  sqlite.prepare("UPDATE hub_subscriptions SET status='active',starts_at=?,expires_at=? WHERE id=?").run(Date.now()-30*86400000, Date.now()+10*86400000, grantData.subscriptionId)
  const beforeRenewal = sqlite.prepare('SELECT expires_at FROM hub_subscriptions WHERE id=?').get(grantData.subscriptionId).expires_at
  const renewalPayload = { ...manualPayload, period: 'yearly', renewalSubscriptionId: grantData.subscriptionId }
  const renewalKey = '934f39fc-a9cd-4321-8b47-16b2463ef5b0'
  const renewalGrant = await employeeCall('hub-manual-subscriptions', 'POST', { ...renewalPayload, operationKey: renewalKey, amountReceived: 350000 }, employeeCookie)
  assert.equal(renewalGrant.status, 200)
  assert.equal((await renewalGrant.json()).subscriptionId, grantData.subscriptionId)
  assert.ok(sqlite.prepare('SELECT expires_at FROM hub_subscriptions WHERE id=?').get(grantData.subscriptionId).expires_at > beforeRenewal)
  assert.equal((await call('employees', 'POST', { ...employeeForm, id: employeeList[0].id, password: '', manage_projects: 0, manage_hub_subscriptions: 0, view_d1_usage: 0 }, cookie)).status, 200)
  assert.equal((await employeeCall('projects', 'GET', undefined, employeeCookie)).status, 403)
  assert.equal((await employeeCall('hub-customers', 'GET', undefined, employeeCookie)).status, 403)
  assert.equal((await employeeCall('d1-usage', 'GET', undefined, employeeCookie)).status, 403)
  assert.equal((await employeeCall('check-in', 'POST', {}, employeeCookie, 'https://evil.example')).status, 403)
  assert.equal((await employeeCall('check-out', 'POST', {}, employeeCookie)).status, 409)
  const checkoutBody = (id) => ({shift_id:sqlite.prepare('SELECT id FROM attendance_shifts WHERE employee_id=? AND check_out IS NULL').get(id)?.id,accomplishments:'أنجزت تحديث البيانات ومراجعة الطلبات'})
  const punch = () => employeeCall('check-in', 'POST', { employee_id: employeeList[1].id, check_in: 0 }, employeeCookie)
  await Promise.all([punch(), punch()])
  const attendance = sqlite.prepare('SELECT * FROM attendance_shifts').all()
  assert.equal(attendance.length, 1)
  assert.equal(attendance[0].employee_id, employeeList[0].id)
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM admin_notifications WHERE event_type='attendance_checkin'").get().n, 1)
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM employee_presence_checks WHERE employee_id=?').get(employeeList[0].id).n,1)
  assert.ok(attendance[0].check_in > now - 10000)
  assert.equal(attendance[0].day, employeeLib.cairoDay())
  sqlite.prepare('UPDATE attendance_shifts SET check_in = ? WHERE id = ?').run(Date.now() - 4.5 * 3600000, attendance[0].id)
  const openAttendance = await employeeLib.monthlyAttendance(env, employeeLib.cairoDay().slice(0, 7), employeeList[0].id)
  assert.equal(openAttendance.find(row => row.id === attendance[0].id).open, true)
  assert.ok(Math.abs(openAttendance.find(row => row.id === attendance[0].id).hours - 4.5) < 0.01)
  sqlite.prepare("UPDATE employee_presence_checks SET next_check_at=?,state='waiting' WHERE shift_id=?").run(Date.now()-1,attendance[0].id)
  await employeeCall('push-subscription','POST',testPushSubscription,employeeCookie)
  const testPresence=await employeeCall('presence-test','POST',{},employeeCookie)
  assert.equal(testPresence.status,200)
  const accelerated=sqlite.prepare('SELECT state,prompt_stage,next_check_at FROM employee_presence_checks WHERE shift_id=?').get(attendance[0].id)
  assert.equal(accelerated.state,'waiting')
  assert.equal(accelerated.prompt_stage,0)
  assert.ok(accelerated.next_check_at>=Date.now()+59000&&accelerated.next_check_at<=Date.now()+60000)
  await employeeCall('push-subscription','DELETE',{endpoint:testPushSubscription.endpoint},employeeCookie)
  // Missing push delivery must keep the shift open and offer an in-page prompt.
  const workerDB = { ...DB, prepare(sql) { const statement = DB.prepare(sql); const run = statement.run; statement.run = async () => { const result = await run(); return { meta: { changes: Number(result.changes) } } }; return statement } }
  async function runPresenceWorker() { let work; await pushLib.default.scheduled({cron:'* * * * *'}, {...env, DB:workerDB}, {waitUntil(promise) {work=promise}}); await work }
  for (let attempt=0; attempt<4; attempt++) {
    sqlite.prepare('UPDATE employee_presence_checks SET next_check_at=? WHERE shift_id=?').run(Date.now()-1,attendance[0].id)
    await runPresenceWorker()
    const monitor=sqlite.prepare('SELECT state,prompt_stage FROM employee_presence_checks WHERE shift_id=?').get(attendance[0].id)
    assert.equal(monitor.state,'prompted'); assert.equal(monitor.prompt_stage,0)
    const fallback=await (await employeeCall('presence-check','GET',undefined,employeeCookie)).json()
    assert.equal(fallback.prompt.stage,1)
    sqlite.prepare('UPDATE employee_presence_checks SET next_check_at=? WHERE shift_id=?').run(Date.now()-1,attendance[0].id)
    await runPresenceWorker()
    assert.equal(sqlite.prepare('SELECT check_out FROM attendance_shifts WHERE id=?').get(attendance[0].id).check_out,null)
    assert.equal(sqlite.prepare('SELECT state FROM employee_presence_checks WHERE shift_id=?').get(attendance[0].id).state,'waiting')
  }
  sqlite.prepare("UPDATE employee_presence_checks SET state='prompted',prompt_stage=1,prompt_sent_at=?,next_check_at=? WHERE shift_id=?").run(Date.now(),Date.now()+60000,attendance[0].id)
  const presencePrompt=await (await employeeCall('presence-check','GET',undefined,employeeCookie)).json()
  assert.equal(presencePrompt.prompt.stage,1)
  assert.equal((await employeeCall('presence-response','POST',{shift_id:attendance[0].id,response:'here'},employeeCookie)).status,200)
  assert.equal(sqlite.prepare('SELECT prompt_stage FROM employee_presence_checks WHERE shift_id=?').get(attendance[0].id).prompt_stage,0)
  assert.equal((await employeeCall('check-out','POST',{},employeeCookie)).status,422)
  assert.equal((await employeeCall('check-out','POST',{...checkoutBody(employeeList[0].id),accomplishments:'   '},employeeCookie)).status,422)
  assert.equal((await employeeCall('check-out','POST',{...checkoutBody(employeeList[0].id),accomplishments:'x'.repeat(2001)},employeeCookie)).status,422)
  assert.equal((await employeeCall('check-out','POST',{...checkoutBody(employeeList[0].id),shift_id:'another-shift'},employeeCookie)).status,409)
  assert.equal(sqlite.prepare('SELECT check_out FROM attendance_shifts WHERE id=?').get(attendance[0].id).check_out,null)
  const oldBatch=DB.batch
  DB.batch=async()=>{throw Error('Storage temporarily unavailable')}
  const failedCheckout=await employeeCall('check-out','POST',checkoutBody(employeeList[0].id),employeeCookie)
  DB.batch=oldBatch
  assert.equal(failedCheckout.status,500)
  assert.equal(sqlite.prepare('SELECT check_out FROM attendance_shifts WHERE id=?').get(attendance[0].id).check_out,null)
  assert.equal((await employeeCall('check-out','POST',checkoutBody(employeeList[0].id),employeeCookie)).status,200)
  const savedReport=sqlite.prepare('SELECT * FROM attendance_shift_reports WHERE shift_id=?').get(attendance[0].id)
  assert.equal(savedReport.employee_id,employeeList[0].id)
  assert.equal(savedReport.accomplishments,'أنجزت تحديث البيانات ومراجعة الطلبات')
  const adminAttendance=(await (await call('attendance?month='+employeeLib.cairoDay().slice(0,7),'GET',undefined,cookie)).json()).records
  assert.equal(adminAttendance.find(r=>r.id===attendance[0].id).accomplishments,savedReport.accomplishments)
  assert.equal((await employeeLib.monthlyAttendance(env,employeeLib.cairoDay().slice(0,7),employeeList[1].id)).some(r=>r.accomplishments===savedReport.accomplishments),false)
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM admin_notifications WHERE event_type='attendance_checkout'").get().n, 1)
  const month = employeeLib.cairoDay().slice(0, 7)
  const report = (await (await employeeCall('attendance?month=' + month, 'GET', undefined, employeeCookie)).json()).records
  assert.equal(report.length, 1)
  assert.ok(Math.abs(report[0].hours - 4.5) < 0.01)
  const secondPunch = await punch()
  assert.equal(secondPunch.status,200)
  const secondShift=(await secondPunch.json()).record
  assert.notEqual(secondShift.id,attendance[0].id)
  assert.equal(secondShift.day,attendance[0].day)
  assert.equal((await punch()).status,200)
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM attendance_shifts WHERE employee_id=? AND check_out IS NULL').get(employeeList[0].id).n,1)
  assert.equal((await employeeCall('check-out','POST',checkoutBody(employeeList[0].id),employeeCookie)).status,200)
  assert.equal((await employeeCall('check-out','POST',{},employeeCookie)).status,409)
  const multiShiftRows=(await (await employeeCall('attendance?month='+month,'GET',undefined,employeeCookie)).json()).records
  assert.equal(multiShiftRows.length,2)
  const multiPayroll=employeeLib.calculatePayroll([sqlite.prepare('SELECT * FROM employees WHERE id=?').get(employeeList[0].id)],multiShiftRows,[],month)
  assert.equal(multiPayroll[0].attended_days,1)
  // Keep subsequent isolation fixtures unchanged after verifying both shifts are retained.
  sqlite.prepare('DELETE FROM attendance_shift_reports WHERE shift_id=?').run(secondShift.id)
  sqlite.prepare('DELETE FROM employee_presence_checks WHERE shift_id=?').run(secondShift.id)
  sqlite.prepare('DELETE FROM attendance_shifts WHERE id=?').run(secondShift.id)
  sqlite.prepare('INSERT INTO attendance_shifts VALUES (?, ?, ?, ?, ?)').run('other', employeeList[1].id, employeeLib.cairoDay(), Date.now() - 3600000, Date.now())
  assert.equal((await (await employeeCall('attendance?month=' + month, 'GET', undefined, employeeCookie)).json()).records.length, 1)
  assert.equal((await (await call('attendance?month=' + month, 'GET', undefined, cookie)).json()).records.length, 2)
  assert.equal((await employeeCall('attendance?month=invalid', 'GET', undefined, employeeCookie)).status, 400)
  const leave = { day: employeeLib.cairoDay(), type: 'leave', reason: 'ظرف شخصي', employee_id: employeeList[1].id, status: 'approved' }
  assert.equal((await employeeCall('requests', 'POST', leave, employeeCookie)).status, 200)
  assert.equal((await employeeCall('requests', 'POST', leave, employeeCookie)).status, 409)
  const leaveRow = sqlite.prepare('SELECT * FROM employee_requests').get()
  assert.equal(leaveRow.employee_id, employeeList[0].id)
  assert.equal(leaveRow.status, 'pending')
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM admin_notifications WHERE event_type='employee_request'").get().n, 1)
  assert.equal((await employeeCall('requests', 'POST', { ...leave, type: 'early', requested_time: '99:99' }, employeeCookie)).status, 422)
  assert.equal((await employeeCall('requests', 'POST', { ...leave, type: 'early', requested_time: '15:30' }, employeeCookie)).status, 200)
  assert.equal((await call('employee-requests', 'POST', { id: leaveRow.id, status: 'approved', admin_note: 'موافق' }, employeeCookie)).status, 401)
  assert.equal((await call('employee-requests', 'POST', { id: leaveRow.id, status: 'approved', admin_note: 'موافق' }, cookie)).status, 200)
  let notificationList = await (await call('notifications', 'GET', undefined, cookie)).json()
  assert.ok(notificationList.unread >= 4)
  const notificationId = notificationList.notifications[0].id
  assert.equal((await call('notifications', 'POST', { id: notificationId }, cookie)).status, 200)
  assert.equal((await call('notifications', 'POST', { all: true }, cookie)).status, 200)
  notificationList = await (await call('notifications', 'GET', undefined, cookie)).json()
  assert.equal(notificationList.unread, 0)
  const employeeRequests = (await (await employeeCall('requests?month=' + month, 'GET', undefined, employeeCookie)).json()).requests
  assert.equal(employeeRequests.find(r => r.id === leaveRow.id).status, 'approved')
  assert.equal(employeeRequests.find(r => r.id === leaveRow.id).admin_note, 'موافق')
  assert.equal((await employeeCall('requests', 'POST', { ...leave, day: '2020-02-30' }, employeeCookie)).status, 422)
  assert.equal((await call('employees', 'POST', { ...employeeForm, id: employeeList[0].id, password: '', active: 0 }, cookie)).status, 200)
  assert.equal((await employeeCall('session', 'GET', undefined, employeeCookie)).status, 401)
  assert.equal((await employeeCall('chat', 'GET', undefined, employeeCookie)).status,401)
  assert.equal((await employeeCall('login', 'POST', { email: employeeForm.email, password: employeePassword })).status, 401)
  await call('employees', 'POST', { ...employeeForm, id: employeeList[0].id, password: '', active: 1 }, cookie)
  response = await employeeCall('login', 'POST', { email: employeeForm.email, password: employeePassword })
  const resetCookie = response.headers.get('set-cookie').split(';')[0]
  await call('employees', 'POST', { ...employeeForm, id: employeeList[0].id, password: 'changed-test-password' }, cookie)
  assert.equal((await employeeCall('session', 'GET', undefined, resetCookie)).status, 401)
  response = await employeeCall('login', 'POST', { email: employeeForm.email, password: 'changed-test-password' })
  const deleteCookie = response.headers.get('set-cookie').split(';')[0]
  assert.equal((await call('employees', 'DELETE', { id: employeeList[0].id })).status, 401)
  assert.equal((await call('employees', 'DELETE', { id: employeeList[0].id }, cookie)).status, 200)
  assert.equal((await employeeCall('session', 'GET', undefined, deleteCookie)).status, 401)
  assert.equal(sqlite.prepare('SELECT active FROM employees WHERE id=?').get(employeeList[0].id).active, 0)
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM attendance_shifts').get().n, 2)
  sqlite.prepare('INSERT INTO attendance_shifts VALUES (?, ?, ?, ?, NULL)').run('overnight', employeeList[1].id, '2026-09-30', Date.parse('2026-09-30T20:00:00Z'))
  const oldNow = Date.now
  Date.now = () => Date.parse('2026-10-01T04:00:00Z')
  try {
    const overnightToken = 'overnight-test-token'
    const secondEmployee = sqlite.prepare('SELECT * FROM employees WHERE id = ?').get(employeeList[1].id)
    sqlite.prepare('INSERT INTO employee_sessions VALUES (?, ?, ?, ?)').run(await store.hash(overnightToken), secondEmployee.id, Date.now() + 3*86400000, secondEmployee.password_hash)
    await employeeCall('check-out', 'POST', checkoutBody(employeeList[1].id), 'daidar_employee=' + overnightToken)
    const previousMonth = await employeeLib.monthlyAttendance(env, '2026-09', secondEmployee.id)
    assert.equal(previousMonth.find(r => r.id === 'overnight').hours, 8)
    assert.equal((await employeeLib.monthlyAttendance(env, '2026-10', secondEmployee.id)).some(r => r.id === 'overnight'), false)
    // Real night-shift regression: check in after midnight, leave at 5 AM, return that evening.
    Date.now = () => Date.parse('2026-10-01T22:00:00Z') // Oct 2, 1 AM Cairo
    const nightShiftResponse=await employeeCall('check-in','POST',{},'daidar_employee='+overnightToken)
    assert.equal(nightShiftResponse.status,200)
    const nightShift=(await nightShiftResponse.json()).record
    Date.now = () => Date.parse('2026-10-02T02:00:00Z') // Oct 2, 5 AM Cairo
    assert.equal((await employeeCall('check-out','POST',checkoutBody(employeeList[1].id),'daidar_employee='+overnightToken)).status,200)
    Date.now = () => Date.parse('2026-10-02T17:00:00Z') // Oct 2, 8 PM Cairo
    const eveningResponse=await employeeCall('check-in','POST',{},'daidar_employee='+overnightToken)
    assert.equal(eveningResponse.status,200)
    const eveningShift=(await eveningResponse.json()).record
    assert.equal(nightShift.day,'2026-10-02')
    assert.equal(eveningShift.day,nightShift.day)
    assert.notEqual(eveningShift.id,nightShift.id)
    const latestReport=await (await employeeCall('attendance?month=2026-10','GET',undefined,'daidar_employee='+overnightToken)).json()
    assert.equal(latestReport.today.id,eveningShift.id)
    assert.equal(latestReport.open.id,eveningShift.id)
    assert.equal(latestReport.records.find(r=>r.id===nightShift.id).hours,4)
    assert.equal(latestReport.records.filter(r=>r.day==='2026-10-02').length,2)

  } finally { Date.now = oldNow }
  const resetInput={...employeeForm,name:'Password reset regression',email:'reset-regression@example.com',password:'Original password 123'};
  assert.equal((await call('employees','POST',resetInput,cookie)).status,200);
  const resetEmployee=sqlite.prepare('SELECT * FROM employees WHERE email=?').get(resetInput.email);
  const scheduleResetLogin=await employeeCall('login','POST',{email:resetInput.email,password:resetInput.password});assert.equal(scheduleResetLogin.status,200);const scheduleResetCookie=scheduleResetLogin.headers.get('set-cookie').split(';')[0];
  assert.equal((await call('employees','POST',{...resetInput,id:resetEmployee.id,password:'Changed password 456',work_schedule_effective_day:''},cookie)).status,200);
  assert.equal(sqlite.prepare('SELECT work_schedule_effective_day FROM employees WHERE id=?').get(resetEmployee.id).work_schedule_effective_day,'');
  assert.equal((await employeeCall('session','GET',undefined,scheduleResetCookie)).status,401);
  assert.equal((await employeeCall('login','POST',{email:resetInput.email,password:resetInput.password})).status,401);
  assert.equal((await employeeCall('login','POST',{email:resetInput.email,password:'Changed password 456'})).status,200);
  assert.equal((await call('employees','POST',{...resetInput,id:resetEmployee.id,password:'short'},cookie)).status,422);
  assert.equal((await call('employees','POST',{...resetInput,id:resetEmployee.id,password:'',work_schedule_locked:true,work_schedule_effective_day:''},cookie)).status,422);
  assert.equal((await call('employees','POST',{...resetInput,id:resetEmployee.id,password:'',work_schedule_locked:true,work_schedule_effective_day:'2026-11-01'},cookie)).status,200);
  assert.equal((await call('employees','POST',{...resetInput,id:resetEmployee.id,password:'Another password 789'},cookie)).status,200);
  assert.equal(sqlite.prepare('SELECT work_schedule_effective_day FROM employees WHERE id=?').get(resetEmployee.id).work_schedule_effective_day,'2026-11-01');
  await call('logout', 'POST', undefined, cookie)
  assert.equal((await call('session', 'GET', undefined, cookie)).status, 401)
  const rateTestNow = Date.now()
  const beforeRateTest = Date.now
  Date.now = () => rateTestNow
  for (let i = 0; i < 5; i++) response = await call('login', 'POST', { email: env.ADMIN_EMAIL, password: 'wrong' })
  Date.now = beforeRateTest
  assert.equal(response.status, 429)
  const oldFetch = global.fetch
  env.RESEND_API_KEY = 'test-key'
  const message = { name: 'Test customer', email: 'customer@example.com', phone: '01234567890', service: 'website', description: 'A full project description for a website request.' }
  const contactRequest = () => new Request('https://test.example/api/contact', { method: 'POST', headers: { Origin: 'https://test.example' }, body: JSON.stringify(message) })
  try {
    global.fetch = async () => new Response(JSON.stringify({ id: 'provider-id' }), { status: 200 })
    assert.equal((await contact({ env, request: contactRequest() })).status, 200)
    const recorded = sqlite.prepare("SELECT * FROM messages WHERE email = 'customer@example.com'").get()
    assert.equal(recorded.description, message.description)
    assert.equal(recorded.status, 'sent')
    const newMessageNotifications = await (await notifications.adminNotifications(new Request('https://test.example/api/admin/notifications'), env)).json()
    assert.ok(newMessageNotifications.unreadMessageIds.includes(recorded.id))
    assert.equal((await notifications.adminNotifications(new Request('https://test.example/api/admin/notifications', { method: 'POST', body: JSON.stringify({ messageId: recorded.id }) }), env)).status, 200)
    assert.equal((await (await notifications.adminNotifications(new Request('https://test.example/api/admin/notifications'), env)).json()).unreadMessages, 0)
    assert.equal(sqlite.prepare("SELECT count(*) AS n FROM admin_notifications WHERE event_type='customer_message'").get().n, 1)
    global.fetch = async () => new Response(JSON.stringify({ message: 'Rejected' }), { status: 422 })
    assert.equal((await contact({ env, request: contactRequest() })).status, 500)
    assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM messages WHERE email = 'customer@example.com' AND status = 'failed'").get().n, 1)
  } finally { global.fetch = oldFetch }
  sqlite.close()
  console.log('Passed: project tracking permissions, private finances, public link rotation, admin security, original project editing, employee accounts and isolation, attendance deduplication and hours, leave/early requests and approval, account suspension and password reset, contact and analytics.')
}
test().catch(error => { console.error(error); process.exitCode = 1 })
