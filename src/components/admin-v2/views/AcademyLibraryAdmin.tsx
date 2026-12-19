
'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { libraryRequest } from '@/components/partners/AcademyLibrary'

type Book = { id: string; title: string; audience: 'employee' | 'partner' | 'both'; chapter_count: number; published: number }
type Exam = { id: string; title: string; book_id: string; published: number }
type Progress = { learner_type: string; learner_id: string; learner_name: string; book_id: string; title: string; completed_chapters: number; chapter_count: number }
type Legacy = { id: string; title_ar: string; title_en: string; published: number }
type Question = { prompt: string; first: string; second: string; third: string; correct: number }
const blank = (): Question => ({ prompt: '', first: '', second: '', third: '', correct: 0 })
const path = '/api/partners/admin/academy/library'
const field = 'mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-base'
const button = 'min-h-11 rounded-xl bg-sky-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50'

export function AcademyLibraryAdmin({ ar, legacy, onLegacyChange }: { ar: boolean; legacy: Legacy[]; onLegacyChange: () => Promise<void> }) {
  const [data, setData] = useState<{ books: Book[]; exams: Exam[]; progress: Progress[] }>()
  const [content, setContent] = useState('')
  const [questions, setQuestions] = useState([blank()])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const reload = useCallback(async () => setData(await libraryRequest(path)), [])
  useEffect(() => { void reload().catch(err => setError(err.message)) }, [reload])

  async function run(work: () => Promise<void>) {
    setBusy(true)
    setError('')
    try { await work() } catch (err) { setError(err instanceof Error ? err.message : (ar ? 'تعذر الحفظ.' : 'Could not save.')) }
    finally { setBusy(false) }
  }

  function saveBook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    void run(async () => {
      await libraryRequest(path + '/books', { title: values.get('title'), audience: values.get('audience'), content, published: values.has('published') })
      setContent('')
      form.reset()
      await reload()
    })
  }

  function saveExam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    void run(async () => {
      await libraryRequest(path + '/exams', {
        book_id: values.get('book'), title: values.get('title'), passing_score: values.get('score'), published: values.has('published'),
        questions: questions.map(({ prompt, first, second, third, correct }) => ({
          prompt, options: [first, second, third], correct,
        })),
      })
      form.reset()
      setQuestions([blank()])
      await reload()
    })
  }

  return <section className="space-y-5 rounded-2xl border bg-white p-4 text-slate-900 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-black">{ar ? 'إدارة الكتب والامتحانات' : 'Manage books and exams'}</h2>
      <button type="button" disabled={busy} className={button} onClick={() => void run(reload)}>{ar ? 'تحديث' : 'Refresh'}</button>
    </div>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <form onSubmit={saveBook} className="space-y-3 rounded-xl border p-4">
      <h3 className="font-black">{ar ? 'إضافة كتاب' : 'Add a book'}</h3>
      <label className="block text-sm font-bold">{ar ? 'عنوان الكتاب' : 'Book title'}<input name="title" required maxLength={160} className={field} /></label>
      <label className="block text-sm font-bold">{ar ? 'مَن يمكنه القراءة؟' : 'Who can read this?'}
        <select name="audience" className={field}><option value="employee">{ar ? 'الموظفون فقط' : 'Employees only'}</option><option value="partner">{ar ? 'الشركاء المعتمدون فقط' : 'Approved partners only'}</option><option value="both">{ar ? 'الموظفون والشركاء المعتمدون' : 'Employees and approved partners'}</option></select>
      </label>
      <label className="block text-sm font-bold">{ar ? 'تحميل ملف نصي TXT أو Markdown' : 'Upload a TXT or Markdown file'}
        <input type="file" accept=".txt,.md,text/plain,text/markdown" className={field} onChange={event => {
          const file = event.currentTarget.files?.[0]
          if (!file) return
          if (file.size > 600_000) { setError(ar ? 'الملف أكبر من 600 كيلوبايت.' : 'File exceeds 600 KB.'); event.currentTarget.value = ''; return }
          void run(async () => setContent(await file.text()))
        }} />
      </label>
      <label className="block text-sm font-bold">{ar ? 'المحتوى. ضع --- في سطر مستقل بين الفصول.' : 'Content. Put --- on its own line between chapters.'}
        <textarea value={content} onChange={e => setContent(e.target.value)} required rows={6} maxLength={600000} className={field} />
      </label>
      <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" name="published" />{ar ? 'انشر الكتاب بعد الحفظ' : 'Publish on save'}</label>
      <button className={button} disabled={busy}>{ar ? 'حفظ الكتاب' : 'Save book'}</button>
    </form>

    <form onSubmit={saveExam} className="space-y-3 rounded-xl border p-4">
      <h3 className="font-black">{ar ? 'إضافة امتحان على كتاب' : 'Add an exam for a book'}</h3>
      <label className="block text-sm font-bold">{ar ? 'الكتاب' : 'Book'}<select required name="book" className={field}>
        <option value="">{ar ? 'اختر كتابًا' : 'Select a book'}</option>
        {data?.books.map(book => <option key={book.id} value={book.id}>{book.title}</option>)}
      </select></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-bold">{ar ? 'عنوان الامتحان' : 'Exam title'}<input name="title" required maxLength={160} className={field} /></label>
        <label className="block text-sm font-bold">{ar ? 'درجة النجاح %' : 'Passing score %'}<input name="score" type="number" required min={1} max={100} defaultValue={70} className={field} /></label>
      </div>
      {questions.map((question, i) => <fieldset key={i} className="grid gap-2 rounded-xl border p-3 sm:grid-cols-2">
        <legend className="font-bold">{ar ? 'السؤال' : 'Question'} {i+1}</legend>
        {(['prompt','first','second','third'] as const).map((key, idx) => <label key={key} className="block text-sm">
          {idx === 0 ? (ar ? 'نص السؤال' : 'Prompt') : (ar ? 'اختيار' : 'Option') + ' ' + idx}
          <input required value={question[key]} maxLength={idx === 0 ? 500 : 240} className={field}
            onChange={event => setQuestions(questions.map((q, j) => j === i ? { ...q, [key]: event.target.value } : q))} />
        </label>)}
        <label className="block text-sm">{ar ? 'الإجابة الصحيحة' : 'Correct answer'}<select className={field} value={question.correct}
          onChange={event => setQuestions(questions.map((q,j) => j === i ? { ...q, correct: Number(event.target.value) } : q))}>
          <option value={0}>1</option><option value={1}>2</option><option value={2}>3</option>
        </select></label>
        {questions.length > 1 && <button type="button" className="self-end rounded-lg border p-2 text-sm text-red-700" onClick={() => setQuestions(questions.filter((_,j) => j !== i))}>{ar ? 'حذف السؤال' : 'Remove question'}</button>}
      </fieldset>)}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="min-h-11 rounded-xl border px-4 text-sm font-bold" disabled={questions.length >= 40} onClick={() => setQuestions([...questions, blank()])}>{ar ? 'أضف سؤالًا' : 'Add question'}</button>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="published" />{ar ? 'انشر الامتحان بعد الحفظ' : 'Publish on save'}</label>
      </div>
      <button className={button} disabled={busy || !data?.books.length}>{ar ? 'حفظ الامتحان' : 'Save exam'}</button>
    </form>
    <div className="space-y-2">
      <h3 className="font-black">{ar ? 'حالة النشر' : 'Publication status'}</h3>
      {[
        ...(data?.books || []).map(book => ({ ...book, kind: 'book', label: book.title })),
        ...(data?.exams || []).map(exam => ({ ...exam, kind: 'exam', label: exam.title })),
        ...legacy.map(exam => ({ ...exam, kind: 'existing-exam', label: ar ? exam.title_ar : exam.title_en })),
      ].map(({ id, kind, label, published }) => <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm" key={kind + id}>
        <span>{label} · {published ? (ar ? 'منشور' : 'Published') : (ar ? 'غير منشور' : 'Unpublished')}</span>
        <button type="button" disabled={busy} className="min-h-10 rounded-lg border px-3" onClick={() => void run(async () => {
          await libraryRequest(path + '/' + kind + (kind === 'existing-exam' ? '' : '/' + id), { id, published: !published })
          if (kind === 'existing-exam') await onLegacyChange()
          else await reload()
        })}>{published ? (ar ? 'إلغاء النشر' : 'Unpublish') : (ar ? 'انشر الآن' : 'Publish now')}</button>
      </div>)}
    </div>
    <div className="space-y-2">
      <h3 className="font-black">{ar ? 'تقدم القراءة حسب الحساب' : 'Reading progress by account'}</h3>
      {!data?.progress.length && <p className="text-sm">{ar ? 'لا يوجد تقدم مسجّل بعد.' : 'No progress recorded yet.'}</p>}
      {data?.progress.map(row => <div className="flex flex-wrap justify-between gap-2 rounded-lg border p-3 text-sm" key={row.learner_type + row.learner_id + row.book_id}>
        <span>{row.learner_name} · {row.learner_type === 'employee' ? (ar ? 'موظف' : 'Employee') : (ar ? 'شريك' : 'Partner')}</span>
        <span>{row.title} · {row.completed_chapters}/{row.chapter_count}</span>
      </div>)}
    </div>
  </section>
}
