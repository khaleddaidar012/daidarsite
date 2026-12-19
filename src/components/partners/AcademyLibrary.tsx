
'use client'

import { useCallback, useEffect, useState } from 'react'
import { BookOpen, ChevronLeft, GraduationCap } from 'lucide-react'

type Book = { id: string; title: string; chapter_count: number; completed: number }
type Exam = { id: string; book_id: string; title: string; passing_score: number; best_score: number | null }
type Question = { prompt: string; options: string[] }

export async function libraryRequest<T>(endpoint: string, body?: object): Promise<T> {
  const result = await fetch(endpoint, body ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  } : { cache: 'no-store' })
  const data = await result.json()
  if (!result.ok) throw new Error(data.error || 'تعذر تحميل الأكاديمية.')
  return data
}

const button = 'inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50'

export function AcademyLibrary({ scope, locale = 'ar' }: { scope: 'partners' | 'employee'; locale?: 'ar' | 'en' }) {
  const ar = locale === 'ar'
  const endpoint = '/api/' + scope + '/academy/library'
  const [catalog, setCatalog] = useState<{books: Book[]; exams: Exam[]} | null>(null)
  const [reader, setReader] = useState<{ book: Book; chapters: string[]; position: number }>()
  const [quiz, setQuiz] = useState<{ exam: Exam; questions: Question[] }>()
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [result, setResult] = useState<{ score: number; passed: boolean }>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const reload = useCallback(async () => {
    setCatalog(await libraryRequest<{ books: Book[]; exams: Exam[] }>(endpoint))
  }, [endpoint])
  useEffect(() => { void reload().catch(err => setError(err.message)) }, [reload])

  async function run(action: () => Promise<void>) {
    setError('')
    setBusy(true)
    try { await action() } catch (err) { setError(err instanceof Error ? err.message : (ar ? 'تعذر إكمال العملية.' : 'Action failed.')) }
    finally { setBusy(false) }
  }

  return <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
    <h2 className="flex items-center gap-2 text-xl font-black"><BookOpen size={22} />{ar ? 'الكتب والامتحانات' : 'Books and exams'}</h2>
    {error && <p role="alert" className="text-sm text-red-700">{error} <button type="button" onClick={() => void run(reload)} className="underline">{ar ? 'تحديث' : 'Refresh'}</button></p>}
    {!catalog && !error && <p role="status">{ar ? 'جارٍ التحميل…' : 'Loading…'}</p>}
    {reader ? <article className="space-y-4" aria-label={reader.book.title}>
      <button type="button" className="min-h-11 font-bold text-sky-700" onClick={() => setReader(undefined)}>{ar ? 'العودة إلى الكتب' : 'Back to books'}</button>
      <h3 className="text-lg font-black">{reader.book.title}</h3>
      <p className="text-sm">{ar ? 'الفصل' : 'Chapter'} {reader.position + 1} / {reader.chapters.length}</p>
      <div className="whitespace-pre-wrap break-words rounded-xl bg-slate-50 p-4 leading-8 dark:bg-slate-800">{reader.chapters[reader.position]}</div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy || reader.position === 0} className={button}
          onClick={() => setReader({ ...reader, position: reader.position - 1 })}>{ar ? 'الفصل السابق' : 'Previous chapter'}</button>
        <button type="button" disabled={busy} className={button} onClick={() => void run(async () => {
          await libraryRequest(endpoint + '/book/' + reader.book.id, { chapter: reader.position + 1 })
          if (reader.position + 1 < reader.chapters.length) setReader({ ...reader, position: reader.position + 1 })
          else setReader(undefined)
          await reload()
        })}>{reader.position + 1 < reader.chapters.length ? (ar ? 'أكملت الفصل، تابع' : 'Finish chapter and continue') : (ar ? 'إكمال الكتاب' : 'Finish book')}</button>
      </div>
    </article> : quiz ? <form className="space-y-4" onSubmit={event => {
      event.preventDefault()
      void run(async () => {
        setResult(await libraryRequest(endpoint + '/exam/' + quiz.exam.id, { answers: quiz.questions.map((_, i) => answers[i]) }))
        await reload()
      })
    }}>
      <button type="button" className="min-h-11 font-bold text-sky-700" onClick={() => setQuiz(undefined)}>{ar ? 'العودة إلى الكتب' : 'Back to books'}</button>
      <h3 className="text-lg font-black">{quiz.exam.title}</h3>
      {result ? <p role="status" className="rounded-xl bg-sky-50 p-4 text-slate-900">{result.passed ? (ar ? 'اجتزت الاختبار' : 'You passed') : (ar ? 'لم تجتز الاختبار' : 'You did not pass')} · {result.score}%</p> : <>
        {quiz.questions.map((question, i) => <fieldset key={i} className="space-y-2 rounded-xl border p-3">
          <legend className="px-2 font-bold">{i + 1}. {question.prompt}</legend>
          {question.options.map((option, j) => <label key={j} className="flex min-h-11 items-center gap-2 p-2">
            <input type="radio" name={'training-q-'+i} required checked={answers[i] === j} onChange={() => setAnswers({ ...answers, [i]: j })} />{option}
          </label>)}
        </fieldset>)}
        <button className={button} disabled={busy}>{ar ? 'تسليم الإجابات' : 'Submit answers'}</button>
      </>}
    </form> : catalog && (catalog.books.length ? <div className="grid gap-3 sm:grid-cols-2">
      {catalog.books.map(book => <article key={book.id} className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
        <h3 className="break-words font-black">{book.title}</h3>
        <label className="block text-sm">{ar ? 'تقدم القراءة' : 'Reading progress'} · {book.completed}/{book.chapter_count}
          <progress className="mt-1 block h-2 w-full" max={book.chapter_count} value={book.completed} /></label>
        <button type="button" className={button} disabled={busy} onClick={() => void run(async () => {
          const data = await libraryRequest<{ chapters: string[] }>(endpoint + '/book/' + book.id)
          setReader({ book, chapters: data.chapters, position: book.completed === data.chapters.length ? 0 : book.completed })
        })}><ChevronLeft size={16} />{book.completed > 0 && book.completed < book.chapter_count ? (ar ? 'استكمل القراءة' : 'Resume reading') : (ar ? 'افتح الكتاب' : 'Open book')}</button>
        {catalog.exams.filter(exam => exam.book_id === book.id).map(exam => <button type="button" key={exam.id} disabled={busy}
          className="flex min-h-11 w-full items-center gap-2 rounded-xl border px-3 text-start text-sm font-bold"
          onClick={() => void run(async () => {
            const data = await libraryRequest<{ questions: Question[] }>(endpoint + '/exam/' + exam.id)
            setResult(undefined)
            setAnswers({})
            setQuiz({ exam, questions: data.questions })
          })}><GraduationCap size={18} />{exam.title}{exam.best_score !== null && ' · ' + exam.best_score + '%'}</button>)}
      </article>)}
    </div> : <p className="text-sm text-slate-600 dark:text-slate-300">{ar ? 'ستظهر هنا الكتب التي تنشرها الإدارة لحسابك.' : 'Books published for your account will appear here.'}</p>)}
  </section>
}
