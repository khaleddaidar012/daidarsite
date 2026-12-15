'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpToLine,
  Check,
  Copy,
  Download,
  GripVertical,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react'

export type TrackerStatus = 'todo' | 'in_progress' | 'done' | 'blocked'
export type TrackerPriority = 'P0' | 'P1' | 'P2'

export interface TrackerTask {
  id: string
  title: string
  group: string
  priority: TrackerPriority
  status: TrackerStatus
  source: string
  notes: string
}

const STORAGE_KEY = 'daidar:task-tracker:v1'

const STATUS_META: Record<TrackerStatus, { label: string; cls: string }> = {
  todo: { label: 'لم يبدأ', cls: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700' },
  in_progress: { label: 'قيد التنفيذ', cls: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700' },
  done: { label: 'مكتمل', cls: 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700' },
  blocked: { label: 'معلّق', cls: 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-700' },
}

const PRIORITY_META: Record<TrackerPriority, string> = {
  P0: 'bg-rose-600 text-white',
  P1: 'bg-[#0099DC] text-white',
  P2: 'bg-slate-500 text-white',
}

export function TaskTrackerClient({
  initialTasks,
  updatedAt,
}: {
  initialTasks: TrackerTask[]
  updatedAt: string
}) {
  const [tasks, setTasks] = useState<TrackerTask[]>(initialTasks)
  const [hydrated, setHydrated] = useState(false)
  const [statusFilter, setStatusFilter] = useState<'all' | TrackerStatus>('all')
  const [groupFilter, setGroupFilter] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const [highlightedId, setHighlightedId] = useState<string | null>(null)
  const [copiedAgent, setCopiedAgent] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [newTask, setNewTask] = useState<{
    id: string
    title: string
    group: string
    priority: TrackerPriority
    notes: string
  }>({ id: '', title: '', group: 'Custom', priority: 'P1', notes: '' })

  const listTopRef = useRef<HTMLElement | null>(null)
  const dragScrollSpeedRef = useRef<number>(0)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingIds = new Set(parsed.map((t: TrackerTask) => t.id))
          const newlyAdded = initialTasks.filter((t) => !existingIds.has(t.id))
          setTasks(newlyAdded.length > 0 ? [...parsed, ...newlyAdded] : parsed)
        }
      }
    } catch {}
    setHydrated(true)
  }, [initialTasks])

  useEffect(() => {
    if (dragIndex === null) {
      dragScrollSpeedRef.current = 0
      return
    }

    let rafId = 0
    const step = () => {
      if (dragScrollSpeedRef.current !== 0) {
        window.scrollBy(0, dragScrollSpeedRef.current)
      }
      rafId = window.requestAnimationFrame(step)
    }
    rafId = window.requestAnimationFrame(step)

    const onWindowDragOver = (e: DragEvent) => {
      const edge = 120
      const maxSpeed = 24
      if (e.clientY < edge) {
        const ratio = (edge - e.clientY) / edge
        dragScrollSpeedRef.current = -Math.max(4, Math.round(ratio * maxSpeed))
      } else if (e.clientY > window.innerHeight - edge) {
        const ratio = (e.clientY - (window.innerHeight - edge)) / edge
        dragScrollSpeedRef.current = Math.max(4, Math.round(ratio * maxSpeed))
      } else {
        dragScrollSpeedRef.current = 0
      }
    }

    const stopScroll = () => {
      dragScrollSpeedRef.current = 0
    }

    window.addEventListener('dragover', onWindowDragOver)
    window.addEventListener('dragend', stopScroll)
    window.addEventListener('drop', stopScroll)

    return () => {
      window.cancelAnimationFrame(rafId)
      dragScrollSpeedRef.current = 0
      window.removeEventListener('dragover', onWindowDragOver)
      window.removeEventListener('dragend', stopScroll)
      window.removeEventListener('drop', stopScroll)
    }
  }, [dragIndex])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
    } catch {}
  }, [tasks, hydrated])

  const groups = useMemo(() => {
    const set = new Set(tasks.map((t) => t.group))
    return ['all', ...Array.from(set)]
  }, [tasks])

  const stats = useMemo(
    () => ({
      total: tasks.length,
      done: tasks.filter((t) => t.status === 'done').length,
      in_progress: tasks.filter((t) => t.status === 'in_progress').length,
      todo: tasks.filter((t) => t.status === 'todo').length,
      blocked: tasks.filter((t) => t.status === 'blocked').length,
    }),
    [tasks]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return tasks
      .map((task, idx) => ({ task, idx }))
      .filter(({ task }) => {
        if (statusFilter !== 'all' && task.status !== statusFilter) return false
        if (groupFilter !== 'all' && task.group !== groupFilter) return false
        if (!q) return true
        return (
          task.id.toLowerCase().includes(q) ||
          task.title.toLowerCase().includes(q) ||
          task.group.toLowerCase().includes(q) ||
          task.notes.toLowerCase().includes(q)
        )
      })
  }, [tasks, statusFilter, groupFilter, query])

  const moveItem = (from: number, to: number, scrollToTop = false) => {
    if (to < 0 || to >= tasks.length || from === to) return
    const movedId = tasks[from]?.id ?? null
    setTasks((prev) => {
      const next = [...prev]
      const [moved] = next.splice(from, 1)
      next.splice(to, 0, moved)
      return next
    })
    if (movedId) {
      setHighlightedId(movedId)
      setTimeout(() => {
        setHighlightedId((cur) => (cur === movedId ? null : cur))
      }, 1400)
    }
    if (scrollToTop) {
      requestAnimationFrame(() => {
        listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
    }
  }

  const updateTask = (idx: number, patch: Partial<TrackerTask>) => {
    setTasks((prev) => prev.map((t, i) => (i === idx ? { ...t, ...patch } : t)))
  }

  const removeTask = (idx: number) => {
    setTasks((prev) => prev.filter((_, i) => i !== idx))
  }

  const addCustomTask = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTask.title.trim()) return
    const item: TrackerTask = {
      id: newTask.id.trim() || `TASK-${Date.now().toString().slice(-4)}`,
      title: newTask.title.trim(),
      group: newTask.group.trim() || 'Custom',
      priority: newTask.priority,
      status: 'todo',
      source: 'task_tracker (added by owner)',
      notes: newTask.notes.trim(),
    }
    setTasks((prev) => [item, ...prev])
    setNewTask({ id: '', title: '', group: 'Custom', priority: 'P1', notes: '' })
    setShowAdd(false)
  }

  const resetDefaults = () => {
    setTasks(initialTasks)
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {}
  }

  const copyForAgent = async () => {
    const queue = tasks.filter((t) => t.status !== 'done')
    const lines = [
      '# Daidar Task Tracker — Ordered Execution Queue',
      `# Active Queue: ${queue.length} tasks (Done: ${stats.done}/${stats.total})`,
      '',
      ...queue.map(
        (t, i) =>
          `${i + 1}. [${t.priority}] [${t.status}] **${t.id}** — ${t.title}${t.notes ? ` | ملاحظة: ${t.notes}` : ''} (المصدر: ${t.source})`
      ),
    ]
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopiedAgent(true)
      setTimeout(() => setCopiedAgent(false), 2500)
    } catch {}
  }

  const downloadJson = () => {
    const payload = {
      version: 1,
      updatedAt: new Date().toISOString().split('T')[0],
      project: 'daidar-solutions',
      tasks,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2) + '\n'], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'task-tracker.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#f4f8fc] dark:bg-[#061326] text-[#071B33] dark:text-[#eef5fe] py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <header className="rounded-3xl bg-gradient-to-br from-[#071B33] via-[#0b294d] to-[#103C68] text-white p-6 sm:p-8 shadow-lg">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-block rounded-full bg-[#38D5FF]/15 border border-[#38D5FF]/35 px-3 py-1 text-xs font-extrabold text-[#38D5FF] mb-2">
                Daidar Task Tracker · خاص بالإدارة (noindex)
              </span>
              <h1 className="text-2xl sm:text-3xl font-black">لوحة تنظيم ومتابعة تاسكات دعيدر</h1>
              <p className="text-sm text-[#cce2f8] mt-1.5 max-w-2xl">
                رتّب التاسكات بالسحب أو الأسهم وحدّث حالتها، ثم اضغط <strong>&quot;نسخ الترتيب للـ Agent&quot;</strong> أو <strong>&quot;تصدير task-tracker.json&quot;</strong> عشان أقرأ ترتيبك فورًا وأبدأ أنفذ بالترتيب اللي اخترته.
              </p>
              <p className="text-[11px] text-[#9ec0df] mt-2 font-mono">
                Source of truth: tasks/task-tracker.json (last repo sync: {updatedAt})
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={copyForAgent}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#0099DC] hover:bg-[#22b8f5] px-4 py-2.5 text-sm font-extrabold text-white transition-colors"
              >
                {copiedAgent ? <Check size={16} /> : <Copy size={16} />}
                <span>{copiedAgent ? 'تم النسخ — الصق في الشات!' : 'نسخ الترتيب للـ Agent'}</span>
              </button>
              <button
                type="button"
                onClick={downloadJson}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 hover:bg-white/20 px-4 py-2.5 text-sm font-bold text-white transition-colors"
              >
                <Download size={16} />
                <span>تصدير task-tracker.json</span>
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-6">
            {[
              { label: 'إجمالي التاسكات', val: stats.total, cls: 'bg-white/10' },
              { label: 'مكتمل', val: stats.done, cls: 'bg-emerald-500/20 text-emerald-200' },
              { label: 'قيد التنفيذ', val: stats.in_progress, cls: 'bg-amber-500/20 text-amber-200' },
              { label: 'لم يبدأ', val: stats.todo, cls: 'bg-sky-500/20 text-sky-200' },
              { label: 'معلّق', val: stats.blocked, cls: 'bg-rose-500/20 text-rose-200' },
            ].map((s) => (
              <div key={s.label} className={`rounded-2xl px-4 py-3 border border-white/10 ${s.cls}`}>
                <div className="text-xs opacity-85 font-bold">{s.label}</div>
                <div className="text-2xl font-black mt-0.5">{s.val}</div>
              </div>
            ))}
          </div>
        </header>

        {/* Controls */}
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1d36] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={17} className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3.5 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث بالكود أو العنوان أو الملاحظة..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] ps-10 pe-4 py-2.5 text-sm focus:border-[#0099DC] focus:outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | TrackerStatus)}
              aria-label="تصفية بالحالة"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-3 py-2.5 text-sm font-bold"
            >
              <option value="all">كل الحالات</option>
              <option value="todo">لم يبدأ</option>
              <option value="in_progress">قيد التنفيذ</option>
              <option value="done">مكتمل</option>
              <option value="blocked">معلّق</option>
            </select>

            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              aria-label="تصفية بالمجموعة"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#081529] px-3 py-2.5 text-sm font-bold"
            >
              {groups.map((g) => (
                <option key={g} value={g}>
                  {g === 'all' ? 'كل المجموعات' : g}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-sm font-extrabold text-white"
            >
              <Plus size={16} />
              <span>إضافة تاسك</span>
            </button>

            <button
              type="button"
              onClick={resetDefaults}
              title="استعادة نسخة الريبو الأصلية"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:border-rose-400 hover:text-rose-500"
            >
              <RotateCcw size={14} />
              <span>إعادة ضبط</span>
            </button>
          </div>

          {showAdd && (
            <form onSubmit={addCustomTask} className="grid grid-cols-1 sm:grid-cols-12 gap-3 rounded-2xl border border-[#0099DC]/30 bg-slate-50 dark:bg-[#09182e] p-4">
              <input
                value={newTask.id}
                onChange={(e) => setNewTask((p) => ({ ...p, id: e.target.value }))}
                placeholder="الكود (اختياري)"
                dir="ltr"
                className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081529] px-3 py-2 text-sm font-mono"
              />
              <input
                required
                value={newTask.title}
                onChange={(e) => setNewTask((p) => ({ ...p, title: e.target.value }))}
                placeholder="عنوان التاسك المطلوب..."
                className="sm:col-span-5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081529] px-3 py-2 text-sm font-bold"
              />
              <input
                value={newTask.group}
                onChange={(e) => setNewTask((p) => ({ ...p, group: e.target.value }))}
                placeholder="المجموعة"
                className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081529] px-3 py-2 text-sm"
              />
              <select
                value={newTask.priority}
                onChange={(e) => setNewTask((p) => ({ ...p, priority: e.target.value as TrackerPriority }))}
                className="sm:col-span-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081529] px-2 py-2 text-sm font-bold"
              >
                <option value="P0">P0</option>
                <option value="P1">P1</option>
                <option value="P2">P2</option>
              </select>
              <button
                type="submit"
                className="sm:col-span-2 rounded-xl bg-[#0099DC] hover:bg-[#0086c4] px-4 py-2 text-sm font-extrabold text-white"
              >
                إضافة في الأعلى
              </button>
              <input
                value={newTask.notes}
                onChange={(e) => setNewTask((p) => ({ ...p, notes: e.target.value }))}
                placeholder="ملاحظات أو تفاصيل إضافية للـ Agent (اختياري)..."
                className="sm:col-span-12 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#081529] px-3 py-2 text-xs"
              />
            </form>
          )}
        </section>

        {/* Task List */}
        <section ref={listTopRef} className="space-y-3 scroll-mt-6">
          {filtered.map(({ task, idx }) => (
            <article
              key={`${task.id}-${idx}`}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => {
                e.preventDefault()
                if (dragOverIndex !== idx) setDragOverIndex(idx)
              }}
              onDragEnd={() => {
                setDragIndex(null)
                setDragOverIndex(null)
              }}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== idx) moveItem(dragIndex, idx)
                setDragIndex(null)
                setDragOverIndex(null)
              }}
              className={`rounded-2xl border bg-white dark:bg-[#0c1d36] p-4 shadow-sm transition-all ${
                dragIndex === idx
                  ? 'opacity-50 border-[#0099DC] ring-2 ring-[#0099DC]/40'
                  : dragOverIndex === idx && dragIndex !== null
                    ? 'border-[#0099DC] ring-2 ring-[#0099DC]/60'
                    : highlightedId === task.id
                      ? 'border-[#0099DC] ring-2 ring-[#0099DC]/60 bg-[#edf8fc] dark:bg-[#0f294a]'
                      : task.status === 'done'
                        ? 'border-emerald-200/80 dark:border-emerald-900/60 opacity-80'
                        : 'border-slate-200 dark:border-slate-800 hover:border-[#0099DC]/60'
              }`}
            >
              <div className="flex flex-wrap items-start gap-3">
                {/* Order + Drag Controls */}
                <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                  <span className="cursor-grab text-slate-400" title="اسحب لإعادة الترتيب">
                    <GripVertical size={18} />
                  </span>
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-black">
                    {idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, 0, true)}
                    disabled={idx === 0}
                    title="نقل لأول القائمة"
                    className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                  >
                    <ArrowUpToLine size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, idx - 1)}
                    disabled={idx === 0}
                    title="تحريك لأعلى"
                    className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, idx + 1)}
                    disabled={idx === tasks.length - 1}
                    title="تحريك لأسفل"
                    className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                  >
                    <ArrowDown size={14} />
                  </button>
                </div>

                {/* Main Info */}
                <div className="flex-1 min-w-[240px] space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#071B33] text-[#38D5FF] px-2 py-0.5 text-xs font-mono font-bold">
                      {task.id}
                    </span>
                    <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      {task.group}
                    </span>
                    <select
                      value={task.priority}
                      onChange={(e) => updateTask(idx, { priority: e.target.value as TrackerPriority })}
                      aria-label="الأولوية"
                      className={`rounded-md px-2 py-0.5 text-[11px] font-black cursor-pointer ${PRIORITY_META[task.priority]}`}
                    >
                      <option value="P0">P0</option>
                      <option value="P1">P1</option>
                      <option value="P2">P2</option>
                    </select>
                  </div>

                  <h2 className={`text-sm sm:text-base font-extrabold ${task.status === 'done' ? 'line-through text-slate-500' : ''}`}>
                    {task.title}
                  </h2>

                  <input
                    value={task.notes}
                    onChange={(e) => updateTask(idx, { notes: e.target.value })}
                    placeholder="أضف ملاحظة أو توجيه للتنفيذ..."
                    className="w-full rounded-lg border border-transparent hover:border-slate-200 focus:border-[#0099DC] bg-transparent focus:bg-slate-50 dark:focus:bg-[#081529] px-2 py-1 text-xs text-slate-600 dark:text-slate-300 focus:outline-none"
                  />

                  <div className="text-[11px] text-slate-400 font-mono" dir="ltr">
                    {task.source}
                  </div>
                </div>

                {/* Status + Delete */}
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={task.status}
                    onChange={(e) => updateTask(idx, { status: e.target.value as TrackerStatus })}
                    aria-label="حالة التاسك"
                    className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold cursor-pointer ${STATUS_META[task.status].cls}`}
                  >
                    <option value="todo">لم يبدأ</option>
                    <option value="in_progress">قيد التنفيذ</option>
                    <option value="done">مكتمل</option>
                    <option value="blocked">معلّق</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => removeTask(idx)}
                    title="حذف التاسك من القائمة"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  )
}
