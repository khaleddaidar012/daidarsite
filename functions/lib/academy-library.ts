
import { academyPublication, academyResult } from './partner-notifications'
import { json, type Database } from './store'

type Learner = { kind: 'partner' | 'employee'; id: string }
type Question = { prompt: string; options: string[]; correct: number }
type Book = { id: string; title: string; chapters: string; chapter_count: number; audience: string; published: number }
type Exam = { id: string; book_id: string; title: string; questions: string; passing_score: number; published: number }

const privateHeaders = { 'Cache-Control': 'private, no-store' }
const reply = (body: object, status = 200) => json(body, status, privateHeaders)
const invalid = (error: string) => reply({ error }, 400)
const missing = () => reply({ error: 'المحتوى غير متاح.' }, 404)
const ready = new WeakMap<Database, Promise<unknown>>()

export function ensureAcademyLibrary(db: Database) {
  if (!ready.has(db)) {
    ready.set(db, db.batch([
      db.prepare(`CREATE TABLE IF NOT EXISTS training_books (
        id TEXT PRIMARY KEY, title TEXT NOT NULL, chapters TEXT NOT NULL, chapter_count INTEGER NOT NULL,
        audience TEXT NOT NULL, published INTEGER NOT NULL DEFAULT 0
      )`),
      db.prepare(`CREATE TABLE IF NOT EXISTS training_book_progress (
        learner_type TEXT NOT NULL, learner_id TEXT NOT NULL, book_id TEXT NOT NULL,
        completed_chapters INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (learner_type, learner_id, book_id)
      )`),
      db.prepare(`CREATE TABLE IF NOT EXISTS training_exams (
        id TEXT PRIMARY KEY, book_id TEXT NOT NULL, title TEXT NOT NULL, questions TEXT NOT NULL,
        passing_score INTEGER NOT NULL, published INTEGER NOT NULL DEFAULT 0
      )`),
      db.prepare(`CREATE TABLE IF NOT EXISTS training_exam_attempts (
        id TEXT PRIMARY KEY, learner_type TEXT NOT NULL, learner_id TEXT NOT NULL, exam_id TEXT NOT NULL,
        score INTEGER NOT NULL, passed INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`),
      db.prepare('CREATE INDEX IF NOT EXISTS training_attempt_learner ON training_exam_attempts(learner_type, learner_id, exam_id)'),
      db.prepare('CREATE TABLE IF NOT EXISTS academy_released_quizzes (quiz_id TEXT PRIMARY KEY)'),
    ]).catch(error => { ready.delete(db); throw error }))
  }
  return ready.get(db)!
}

function getBook(db: Database, id: string, learner: Learner) {
  return db.prepare("SELECT * FROM training_books WHERE id=? AND published=1 AND audience IN (?, 'both')")
    .bind(id, learner.kind).first<Book>()
}

export async function academyLibrary(request: Request, db: Database, path: string, learner?: Learner) {
  await ensureAcademyLibrary(db)
  if (request.method === 'GET' && path === 'library') {
    if (!learner) {
      const [books, exams, progress] = await Promise.all([
        db.prepare('SELECT id,title,chapter_count,audience,published FROM training_books ORDER BY rowid DESC').all(),
        db.prepare('SELECT id,book_id,title,passing_score,published FROM training_exams ORDER BY rowid DESC').all(),
        db.prepare(`SELECT p.*, b.title, COALESCE(e.name, a.full_name, p.learner_id) AS learner_name, b.chapter_count
          FROM training_book_progress p JOIN training_books b ON b.id=p.book_id
          LEFT JOIN employees e ON p.learner_type='employee' AND e.id=p.learner_id
          LEFT JOIN partners a ON p.learner_type='partner' AND a.id=p.learner_id
          ORDER BY p.updated_at DESC`).all(),
      ])
      return reply({ books: books.results, exams: exams.results, progress: progress.results })
    }
    const [books, exams] = await Promise.all([
      db.prepare(`SELECT b.id,b.title,b.chapter_count,COALESCE(p.completed_chapters,0) AS completed
        FROM training_books b LEFT JOIN training_book_progress p
        ON p.book_id=b.id AND p.learner_type=? AND p.learner_id=?
        WHERE b.published=1 AND b.audience IN (?, 'both') ORDER BY b.rowid DESC`)
        .bind(learner.kind, learner.id, learner.kind).all(),
      db.prepare(`SELECT e.id,e.book_id,e.title,e.passing_score,MAX(a.score) AS best_score
        FROM training_exams e JOIN training_books b ON b.id=e.book_id
        LEFT JOIN training_exam_attempts a ON a.exam_id=e.id AND a.learner_type=? AND a.learner_id=?
        WHERE e.published=1 AND b.published=1 AND b.audience IN (?, 'both') GROUP BY e.id`)
        .bind(learner.kind, learner.id, learner.kind).all(),
    ])
    return reply({ books: books.results, exams: exams.results })
  }

  const bookMatch = /^library\/book\/([a-f0-9-]{36})$/.exec(path)
  const examMatch = /^library\/exam\/([a-f0-9-]{36})$/.exec(path)
  if (request.method === 'GET' && learner) {
    if (bookMatch) {
      const book = await getBook(db, bookMatch[1], learner)
      if (!book) return missing()
      return reply({ chapters: JSON.parse(book.chapters) })
    }
    if (examMatch) {
      const exam = await db.prepare('SELECT * FROM training_exams WHERE id=? AND published=1').bind(examMatch[1]).first<Exam>()
      if (!exam || !await getBook(db, exam.book_id, learner)) return missing()
      const questions = (JSON.parse(exam.questions) as Question[]).map(({ prompt, options }) => ({ prompt, options }))
      return reply({ questions })
    }
    return missing()
  }
  if (request.method !== 'POST') return missing()
  const raw = await request.text()
  if (raw.length > 650_000) return reply({ error: 'حجم المحتوى أكبر من الحد المسموح.' }, 413)
  const body = await Promise.resolve().then(() => JSON.parse(raw)).catch(() => null)
  if (!body || typeof body !== 'object') return invalid('البيانات غير صالحة.')

  if (learner && bookMatch) {
    const book = await getBook(db, bookMatch[1], learner)
    if (!book) return missing()
    const chapter = body.chapter
    if (!Number.isSafeInteger(chapter) || chapter < 1 || chapter > book.chapter_count) return invalid('الفصل غير صالح.')
    const progress = await db.prepare(`INSERT INTO training_book_progress(learner_type,learner_id,book_id,completed_chapters)
      SELECT ?,?,?,? WHERE ?=1 OR EXISTS(SELECT 1 FROM training_book_progress WHERE learner_type=? AND learner_id=?
        AND book_id=? AND completed_chapters>=?-1)
      ON CONFLICT(learner_type,learner_id,book_id) DO UPDATE SET
        completed_chapters=MAX(completed_chapters,excluded.completed_chapters), updated_at=CURRENT_TIMESTAMP
      RETURNING completed_chapters`)
      .bind(learner.kind,learner.id,book.id,chapter,chapter,learner.kind,learner.id,book.id,chapter)
      .first<{ completed_chapters: number }>()
    return progress ? reply(progress) : invalid('أكمل الفصل السابق أولًا.')
  }
  if (learner && examMatch) {
    const exam = await db.prepare('SELECT * FROM training_exams WHERE id=? AND published=1').bind(examMatch[1]).first<Exam>()
    if (!exam || !await getBook(db, exam.book_id, learner)) return missing()
    const questions = JSON.parse(exam.questions) as Question[]
    const answers = body.answers
    if (!Array.isArray(answers) || answers.length !== questions.length ||
      questions.some((q,i) => !Number.isInteger(answers[i]) || answers[i] < 0 || answers[i] >= q.options.length)) return invalid('اختر إجابة لكل سؤال.')
    const score = Math.round(questions.filter((q,i) => answers[i] === q.correct).length * 100 / questions.length)
    const passed = score >= exam.passing_score
    const id = crypto.randomUUID()
    await db.batch([
      db.prepare('INSERT INTO training_exam_attempts(id,learner_type,learner_id,exam_id,score,passed) VALUES (?,?,?,?,?,?)')
        .bind(id, learner.kind, learner.id, exam.id, score, Number(passed)),
      ...(learner.kind === 'partner' ? [academyResult(db, learner.id, id, score, passed)] : []),
    ])
    return reply({ score, passed })
  }
  if (learner) return missing()

  if (path === 'library/books') {
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    const chapters = typeof body.content === 'string' ? body.content.split(/^---\s*$/m).map((part: string) => part.trim()).filter(Boolean) : []
    if (!title || title.length > 160 || !chapters.length || chapters.length > 200 || !['employee','partner','both'].includes(body.audience)) return invalid('اكتب العنوان ومحتوى الكتاب وحدد جمهوره.')
    const id = crypto.randomUUID()
    await db.batch([
      db.prepare('INSERT INTO training_books(id,title,chapters,chapter_count,audience,published) VALUES (?,?,?,?,?,?)')
        .bind(id, title, JSON.stringify(chapters), chapters.length, body.audience, Number(body.published === true)),
      ...(body.published === true && body.audience !== 'employee' ? [academyPublication(db, 'book:' + id, title, title)] : []),
    ])
    return reply({ success: true },201)
  }
  if (path === 'library/exams') {
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    const pass = Number(body.passing_score)
    const qs = body.questions as Question[]
    if (!title || title.length > 160 || !Number.isInteger(pass) || pass < 1 || pass > 100 ||
      !Array.isArray(qs) || !qs.length || qs.length > 40 || qs.some(q => !q || typeof q.prompt !== 'string' || !q.prompt.trim() ||
      q.prompt.length > 500 || !Array.isArray(q.options) || q.options.length < 2 || q.options.length > 6 ||
      q.options.some(option => typeof option !== 'string' || !option.trim() || option.length > 240) ||
      !Number.isInteger(q.correct) || q.correct < 0 || q.correct >= q.options.length)) return invalid('راجع العنوان ودرجة النجاح والأسئلة والإجابات.')
    if (typeof body.book_id !== 'string' || !await db.prepare('SELECT id FROM training_books WHERE id=?').bind(body.book_id).first()) return missing()
    await db.prepare('INSERT INTO training_exams(id,book_id,title,questions,passing_score,published) VALUES (?,?,?,?,?,?)')
      .bind(crypto.randomUUID(), body.book_id, title, JSON.stringify(qs.map(({ prompt, options, correct }) => ({ prompt, options, correct }))), pass, Number(body.published === true)).run()
    return reply({ success: true },201)
  }
  if ((bookMatch || examMatch) && typeof body.published === 'boolean') {
    const table = bookMatch ? 'training_books' : 'training_exams'
    const id = (bookMatch || examMatch)![1]
    const saved = await db.prepare(`UPDATE ${table} SET published=? WHERE id=? RETURNING id`).bind(Number(body.published),id).first()
    if (saved && bookMatch && body.published) {
      const book = await db.prepare("SELECT title FROM training_books WHERE id=? AND audience IN ('partner','both')").bind(id).first<Book>()
      if (book) await academyPublication(db, 'book:' + id, book.title, book.title).run()
    }
    return saved ? reply({ success: true }) : missing()
  }
  if (path === 'library/existing-exam' && typeof body.id === 'string' && typeof body.published === 'boolean') {
    const exists = await db.prepare('SELECT id FROM academy_quizzes WHERE id=?').bind(body.id).first()
    if (!exists) return missing()
    await (body.published ? db.prepare('INSERT OR IGNORE INTO academy_released_quizzes(quiz_id) VALUES (?)')
      : db.prepare('DELETE FROM academy_released_quizzes WHERE quiz_id=?')).bind(body.id).run()
    return reply({ success: true })
  }
  return missing()
}
