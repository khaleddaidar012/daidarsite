import { recordAdminNotification } from './notifications'

import { hash, json, sameOrigin, type Database } from './store'

type Question = { prompt: string; options: string[]; correct: number }
type Assessment = { id: string; title: string; article: string; questions: string; published: number }
type Attempt = { id: string; assessment_id: string; stage: string; score: number | null }
const reply = (value: unknown, status = 200) => json(value, status, { 'Cache-Control': 'private, no-store' })
const fail = (message: string, status = 400) => reply({ error: message }, status)
const ready = new WeakMap<Database, Promise<unknown>>()
function ensure(db: Database) {
  if (!ready.has(db)) ready.set(db, db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS public_assessment_invites (id TEXT PRIMARY KEY,assessment_id TEXT NOT NULL,recipient_email TEXT NOT NULL,recipient_name TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE(assessment_id,recipient_email))'),
    db.prepare('CREATE TABLE IF NOT EXISTS public_assessments (id TEXT PRIMARY KEY,title TEXT NOT NULL,article TEXT NOT NULL,questions TEXT NOT NULL,published INTEGER NOT NULL DEFAULT 0)'),
    db.prepare("CREATE TABLE IF NOT EXISTS public_assessment_attempts (id TEXT PRIMARY KEY,assessment_id TEXT NOT NULL,name TEXT NOT NULL,email TEXT NOT NULL,phone TEXT NOT NULL,token_hash TEXT NOT NULL,stage TEXT NOT NULL DEFAULT 'reading',score INTEGER,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,submitted_at TEXT,UNIQUE(assessment_id,email))"),
  ]).catch(error => { ready.delete(db); throw error }))
  return ready.get(db)!
}

export async function managePublicAssessments(request: Request, db: Database) {
  await ensure(db)
  if (request.method === 'GET') {
    const [assessments, attempts, invites] = await Promise.all([
      db.prepare('SELECT id,title,published FROM public_assessments ORDER BY rowid DESC').all(),
      db.prepare("SELECT a.name,a.email,a.phone,a.score,a.stage,a.submitted_at,a.created_at,p.title FROM public_assessment_attempts a JOIN public_assessments p ON p.id=a.assessment_id ORDER BY a.created_at DESC").all(),
      db.prepare(`SELECT i.id,i.assessment_id,i.recipient_name,i.recipient_email,p.title,COALESCE(a.stage,'invited') AS stage,a.score,a.submitted_at FROM public_assessment_invites i JOIN public_assessments p ON p.id=i.assessment_id LEFT JOIN public_assessment_attempts a ON a.assessment_id=i.assessment_id AND a.email=i.recipient_email ORDER BY i.created_at DESC`).all(),
    ])
    return reply({ assessments: assessments.results, attempts: attempts.results, invites: invites.results })
  }
  if (request.method !== 'POST') return fail('طلب غير صالح',405)
  const body = await request.json().catch(() => null) as any
  if (!body || typeof body !== 'object') return fail('بيانات غير صالحة')
  if (body.action === 'invite') {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || name.length < 2 || name.length > 100) return fail('راجع اسم وبريد المتقدم')
    if (!await db.prepare('SELECT id FROM public_assessments WHERE id=? AND published=1').bind(body.id).first()) return fail('انشر الاختبار أولًا',404)
    const id = crypto.randomUUID()
    await db.prepare('INSERT OR IGNORE INTO public_assessment_invites(id,assessment_id,recipient_email,recipient_name) VALUES(?,?,?,?)').bind(id,body.id,email,name).run()
    const invite = await db.prepare('SELECT id FROM public_assessment_invites WHERE assessment_id=? AND recipient_email=?').bind(body.id,email).first()
    return reply(invite,201)
  }
  if (typeof body.id === 'string' && typeof body.published === 'boolean') {
    if (!await db.prepare('UPDATE public_assessments SET published=? WHERE id=? RETURNING id').bind(Number(body.published),body.id).first()) return fail('غير موجود',404)
    return reply({ success:true })
  }
  const { title, article, questions } = body
  if (typeof title !== 'string' || !title.trim() || title.length > 160 || typeof article !== 'string' || !article.trim() || article.length > 100000 ||
    !Array.isArray(questions) || !questions.length || questions.length > 40 || questions.some((q: Question) => !q || typeof q.prompt !== 'string' || !q.prompt.trim() || q.prompt.length > 500 ||
    !Array.isArray(q.options) || q.options.length < 2 || q.options.length > 5 || q.options.some(o => typeof o !== 'string'|| !o.trim() || o.length > 240) || !Number.isInteger(q.correct) || q.correct < 0 || q.correct >= q.options.length)) return fail('راجع المقال والأسئلة')
  const id = crypto.randomUUID()
  await db.prepare('INSERT INTO public_assessments(id,title,article,questions,published) VALUES(?,?,?,?,?)')
    .bind(id,title.trim(),article,JSON.stringify(questions.map(({prompt,options,correct}:Question)=>({prompt,options,correct}))),Number(body.published===true)).run()
  return reply({ id },201)
}

export async function publicAssessment(request: Request, db: Database) {
  if (request.method !== 'POST' || !sameOrigin(request)) return fail('طلب غير مسموح',403)
  const raw = await request.text()
  if (raw.length > 12000) return fail('طلب كبير',413)
  const body = await Promise.resolve().then(()=>JSON.parse(raw)).catch(()=>null)
  if (!body || typeof body.id !== 'string' || !/^[a-f0-9-]{36}$/.test(body.id)) return fail('رابط غير صالح')
  await ensure(db)
  const assessment = await db.prepare('SELECT * FROM public_assessments WHERE id=? AND published=1').bind(body.id).first<Assessment>()
  if (!assessment) return fail('الاختبار غير متاح',404)
  const invite = typeof body.invite === 'string'
    ? await db.prepare('SELECT recipient_email FROM public_assessment_invites WHERE id=? AND assessment_id=?').bind(body.invite,assessment.id).first<{recipient_email:string}>()
    : null
  if (body.invite && !invite) return fail('رابط الدعوة غير صالح',404)
  if (body.action === 'info') return reply({ title:assessment.title })

  if (body.action === 'register') {
    const name = typeof body.name==='string' ? body.name.trim() : ''
    const email = typeof body.email==='string' ? body.email.trim().toLowerCase() : ''
    const phone = typeof body.phone==='string' ? body.phone.trim() : ''
    if (name.length < 2 || name.length > 100 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^[+\d\s()-]{7,22}$/.test(phone)) return fail('أدخل اسمك وبريدك ورقم الهاتف الصحيح')
    if (invite && invite.recipient_email !== email) return fail('استخدم البريد الإلكتروني الذي أُرسل إليه الاختبار.',403)
    const token = crypto.randomUUID()+crypto.randomUUID()
    const id = crypto.randomUUID()
    const inserted = await db.prepare('INSERT OR IGNORE INTO public_assessment_attempts(id,assessment_id,name,email,phone,token_hash) VALUES(?,?,?,?,?,?) RETURNING id')
      .bind(id,assessment.id,name,email,phone,await hash(token)).first()
    if (!inserted) return fail('سبق تسجيل هذا البريد في الاختبار. استكمل من المتصفح الذي بدأت منه.',409)
    return reply({ token, title:assessment.title, stage:'reading', article:assessment.article })
  }
  if (typeof body.token !== 'string' || body.token.length !== 72) return fail('الجلسة غير صالحة',401)
  const attempt = await db.prepare('SELECT id,assessment_id,stage,score FROM public_assessment_attempts WHERE token_hash=? AND assessment_id=?')
    .bind(await hash(body.token),assessment.id).first<Attempt>()
  if (!attempt) return fail('الجلسة غير صالحة',401)
  if (invite && !await db.prepare('SELECT id FROM public_assessment_attempts WHERE id=? AND email=?').bind(attempt.id,invite.recipient_email).first()) return fail('الجلسة لا تخص هذه الدعوة',403)
  if (body.action==='start' && attempt.stage==='reading') {
    await db.prepare("UPDATE public_assessment_attempts SET stage='exam' WHERE id=? AND stage='reading'").bind(attempt.id).run()
  }
  const current = await db.prepare('SELECT stage,score FROM public_assessment_attempts WHERE id=?').bind(attempt.id).first<Attempt>()
  if (current?.stage==='submitted') return reply({ title:assessment.title,stage:'submitted' })
  if (current?.stage==='reading') return body.action==='status' ? reply({ title:assessment.title,stage:'reading',article:assessment.article }) : fail('ابدأ الاختبار أولًا')
  const questions = JSON.parse(assessment.questions) as Question[]
  if (body.action==='submit') {
    if (!Array.isArray(body.answers)||body.answers.length!==questions.length||questions.some((q,i)=>!Number.isInteger(body.answers[i])||body.answers[i]<0||body.answers[i]>=q.options.length)) return fail('أجب عن كل الأسئلة')
    const score = Math.round(100*questions.filter((q,i)=>q.correct===body.answers[i]).length/questions.length)
    const submitted = await db.prepare("UPDATE public_assessment_attempts SET stage='submitted',score=?,submitted_at=CURRENT_TIMESTAMP WHERE id=? AND stage='exam' RETURNING id").bind(score,attempt.id).first()
    if (submitted) await recordAdminNotification({ DB: db }, { id: 'assessment:' + attempt.id, actor: 'اختبارات دعيدر', eventType: 'assessment_submitted', title: 'نتيجة امتحان جديدة', detail: assessment.title + ' — ' + score + '%', target: 'hub' })
    return reply({ title:assessment.title,stage:'submitted' })
  }
  if (body.action==='start'||body.action==='status') return reply({ title:assessment.title,stage:'exam',questions:questions.map(({prompt,options})=>({prompt,options})) })
  return fail('طلب غير صالح')
}
