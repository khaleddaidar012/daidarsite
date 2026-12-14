'use client'

import { useCallback, useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react'
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FolderKanban,
  GripVertical,
  Image as ImageIcon,
  Layers,
  Link2,
  Monitor,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import type {
  Project,
  ProjectCategory,
  ProjectExtraLink,
  ProjectGalleryItem,
  ProjectShowcaseType,
} from '@/types'

type DeliveryStatus = NonNullable<Project['deliveryStatus']>

const CATEGORY_OPTIONS: Array<{ value: ProjectCategory; label: string }> = [
  { value: 'website', label: 'موقع إلكتروني' },
  { value: 'booking', label: 'حجوزات وسياحة' },
  { value: 'education', label: 'تعليم وأكاديميات' },
  { value: 'system', label: 'نظام إدارة / ERP / CRM' },
  { value: 'desktop', label: 'تطبيق سطح مكتب (Windows)' },
  { value: 'ecommerce', label: 'متجر إلكتروني' },
  { value: 'saas', label: 'منصة SaaS' },
]

const SHOWCASE_OPTIONS: Array<{ value: ProjectShowcaseType; label: string }> = [
  { value: 'web_mock', label: 'موقع ويب (Laptop + Mobile Mockup)' },
  { value: 'desktop_mock', label: 'تطبيق Windows (Desktop App Mockup)' },
  { value: 'dashboard_mock', label: 'نظام إداري / ERP (Enterprise Showcase)' },
  { value: 'saas_mock', label: 'منتج SaaS (Multi-View Product Showcase)' },
]

const DELIVERY_OPTIONS: Array<{ value: DeliveryStatus; label: string }> = [
  { value: 'completed', label: 'مُنفّذ ويعمل فعليًا' },
  { value: 'in_progress', label: 'قيد التطوير / الاستكمال' },
  { value: 'draft_content', label: 'بيانات مبدئية قيد الاستكمال' },
]

const STATUS_OPTIONS = [
  { value: 'published', label: 'منشور بالموقع' },
  { value: 'draft', label: 'مسودة (مخفي)' },
  { value: 'archived', label: 'مؤرشف' },
] as const

const DEVICE_OPTIONS: Array<{ value: NonNullable<ProjectGalleryItem['kind']>; label: string }> = [
  { value: 'desktop', label: 'كمبيوتر / ويب' },
  { value: 'mobile', label: 'موبايل' },
  { value: 'dashboard', label: 'لوحة تحكم / نظام' },
  { value: 'windows', label: 'تطبيق Windows' },
  { value: 'screen', label: 'شاشة عامة' },
]

type FormState = {
  id: string
  slug: string
  title: string
  titleEn: string
  clientName: string
  clientNameEn: string
  logo: string
  category: ProjectCategory
  showcaseType: ProjectShowcaseType
  deliveryStatus: DeliveryStatus
  status: 'published' | 'draft' | 'archived'
  featured: boolean
  isOwnProduct: boolean
  order: number
  description: string
  descriptionEn: string
  longDescriptionAr: string
  longDescriptionEn: string
  challengeAr: string
  challengeEn: string
  solutionAr: string
  solutionEn: string
  businessValueAr: string
  businessValueEn: string
  featuresArText: string
  featuresEnText: string
  technologiesArText: string
  technologiesEnText: string
  image: string
  mobileImage: string
  gallery: ProjectGalleryItem[]
  link: string
  demoLink: string
  extraLinks: ProjectExtraLink[]
  relatedIds: string[]
  seoTitleAr: string
  seoTitleEn: string
  seoDescriptionAr: string
  seoDescriptionEn: string
}

const emptyForm = (): FormState => ({
  id: '',
  slug: '',
  title: '',
  titleEn: '',
  clientName: '',
  clientNameEn: '',
  logo: '',
  category: 'website',
  showcaseType: 'web_mock',
  deliveryStatus: 'completed',
  status: 'published',
  featured: false,
  isOwnProduct: false,
  order: 50,
  description: '',
  descriptionEn: '',
  longDescriptionAr: '',
  longDescriptionEn: '',
  challengeAr: '',
  challengeEn: '',
  solutionAr: '',
  solutionEn: '',
  businessValueAr: '',
  businessValueEn: '',
  featuresArText: '',
  featuresEnText: '',
  technologiesArText: '',
  technologiesEnText: '',
  image: '',
  mobileImage: '',
  gallery: [],
  link: '',
  demoLink: '',
  extraLinks: [],
  relatedIds: [],
  seoTitleAr: '',
  seoTitleEn: '',
  seoDescriptionAr: '',
  seoDescriptionEn: '',
})

function linesToArray(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
}

function projectToForm(p: Project): FormState {
  return {
    id: p.id,
    slug: p.slug || '',
    title: p.titleAr || '',
    titleEn: p.titleEn || '',
    clientName: p.clientNameAr || '',
    clientNameEn: p.clientNameEn || '',
    logo: p.logo || '',
    category: p.category || 'website',
    showcaseType: p.showcaseType || (p.category === 'desktop' ? 'desktop_mock' : p.category === 'system' ? 'dashboard_mock' : p.category === 'saas' ? 'saas_mock' : 'web_mock'),
    deliveryStatus: p.deliveryStatus || 'completed',
    status: p.status || 'published',
    featured: Boolean(p.featured),
    isOwnProduct: Boolean(p.isOwnProduct),
    order: typeof p.order === 'number' ? p.order : 50,
    description: p.descriptionAr || '',
    descriptionEn: p.descriptionEn || '',
    longDescriptionAr: p.longDescriptionAr || '',
    longDescriptionEn: p.longDescriptionEn || '',
    challengeAr: p.challengeAr || '',
    challengeEn: p.challengeEn || '',
    solutionAr: p.solutionAr || '',
    solutionEn: p.solutionEn || '',
    businessValueAr: p.businessValueAr || '',
    businessValueEn: p.businessValueEn || '',
    featuresArText: (p.featuresAr || []).join('\n'),
    featuresEnText: (p.featuresEn || []).join('\n'),
    technologiesArText: (p.technologiesAr || []).join('\n'),
    technologiesEnText: (p.technologiesEn || []).join('\n'),
    image: p.image || '',
    mobileImage: p.gallery?.find((g) => g.kind === 'mobile')?.url || '',
    gallery: Array.isArray(p.gallery) ? p.gallery.map((g) => ({ ...g })) : [],
    link: p.link || '',
    demoLink: p.demoLink || '',
    extraLinks: Array.isArray(p.extraLinks) ? p.extraLinks.map((l) => ({ ...l })) : [],
    relatedIds: Array.isArray(p.relatedIds) ? [...p.relatedIds] : [],
    seoTitleAr: p.seoTitleAr || '',
    seoTitleEn: p.seoTitleEn || '',
    seoDescriptionAr: p.seoDescriptionAr || '',
    seoDescriptionEn: p.seoDescriptionEn || '',
  }
}

/** Compress uploaded image client-side to WebP (or JPEG fallback) preserving aspect ratio */
async function compressImageFile(file: File, maxDim = 1280, quality = 0.82): Promise<string> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    throw new Error('الرجاء اختيار صورة بصيغة PNG أو JPEG أو WebP')
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('حجم الصورة الأصلي كبير جدًا (الحد الأقصى ١٢ ميجابايت قبل الضغط)')
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('ملف الصورة غير صالح'))
      img.onload = () => {
        try {
          let { width, height } = img
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height)
            width = Math.max(1, Math.round(width * ratio))
            height = Math.max(1, Math.round(height * ratio))
          }
          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height
          const ctx = canvas.getContext('2d')
          if (!ctx) {
            resolve(String(reader.result))
            return
          }
          ctx.drawImage(img, 0, 0, width, height)
          let out = canvas.toDataURL('image/webp', quality)
          if (!out.startsWith('data:image/webp')) {
            out = canvas.toDataURL('image/jpeg', quality)
          }
          // If still large (> 650KB base64), compress slightly more
          if (out.length > 650_000) {
            out = canvas.toDataURL('image/webp', 0.68)
            if (!out.startsWith('data:image/webp')) {
              out = canvas.toDataURL('image/jpeg', 0.68)
            }
          }
          resolve(out)
        } catch {
          resolve(String(reader.result))
        }
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export default function ProjectsManager({
  onUnauthorized,
}: {
  onUnauthorized?: () => void
}) {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'archived'>('all')
  const [showEditor, setShowEditor] = useState(false)
  const [editorTab, setEditorTab] = useState<'basic' | 'story' | 'media' | 'links' | 'seo'>('basic')
  const [form, setForm] = useState<FormState>(emptyForm)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [galleryUrlInput, setGalleryUrlInput] = useState('')
  const editorRef = useRef<HTMLDivElement>(null)

  const apiCall = useCallback(
    async (method = 'GET', body?: unknown) => {
      const res = await fetch('/api/admin/projects', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: 'no-store',
      })
      const data = await res.json().catch(() => ({ error: 'تعذر الاتصال بخدمة المشاريع' }))
      if (res.status === 401) {
        onUnauthorized?.()
        throw new Error('انتهت الجلسة، يرجى تسجيل الدخول مرة أخرى')
      }
      if (!res.ok) throw new Error(data.error || 'تعذر تنفيذ العملية')
      return data
    },
    [onUnauthorized]
  )

  const loadProjects = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await apiCall('GET')
      setProjects(Array.isArray(data.projects) ? data.projects : [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر تحميل المشاريع')
    } finally {
      setLoading(false)
    }
  }, [apiCall])

  useEffect(() => {
    void loadProjects()
  }, [loadProjects])

  const openCreate = () => {
    setForm({ ...emptyForm(), order: projects.length + 1 })
    setEditorTab('basic')
    setShowEditor(true)
    setError('')
    setNotice('')
    window.setTimeout(() => editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }

  const openEdit = (project: Project) => {
    setForm(projectToForm(project))
    setEditorTab('basic')
    setShowEditor(true)
    setError('')
    setNotice('')
    window.setTimeout(() => editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }

  const saveProject = async (e: FormEvent, overrideStatus?: 'published' | 'draft' | 'archived') => {
    e.preventDefault()
    if (!form.title.trim()) {
      setError('أدخل اسم المشروع بالعربية أولًا.')
      setEditorTab('basic')
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const targetStatus = overrideStatus || form.status
      const finalGallery = [...form.gallery]
      if (form.mobileImage.trim() && !finalGallery.some((g) => g.url === form.mobileImage.trim())) {
        finalGallery.push({
          id: `mobile-${Date.now().toString(36)}`,
          url: form.mobileImage.trim(),
          captionAr: 'تجربة الموبايل',
          captionEn: 'Mobile view',
          kind: 'mobile',
        })
      }
      const payload = {
        id: form.id || undefined,
        slug: form.slug.trim() || undefined,
        title: form.title.trim(),
        titleEn: form.titleEn.trim() || undefined,
        clientNameAr: form.clientName.trim() || undefined,
        clientNameEn: form.clientNameEn.trim() || undefined,
        logo: form.logo.trim(),
        category: form.category,
        showcaseType: form.showcaseType,
        deliveryStatus: form.deliveryStatus,
        status: targetStatus,
        featured: form.featured,
        isOwnProduct: form.isOwnProduct,
        order: Number(form.order) || 0,
        description: form.description.trim() || form.title.trim(),
        descriptionEn: form.descriptionEn.trim() || undefined,
        longDescriptionAr: form.longDescriptionAr.trim() || undefined,
        longDescriptionEn: form.longDescriptionEn.trim() || undefined,
        challengeAr: form.challengeAr.trim() || undefined,
        challengeEn: form.challengeEn.trim() || undefined,
        solutionAr: form.solutionAr.trim() || undefined,
        solutionEn: form.solutionEn.trim() || undefined,
        businessValueAr: form.businessValueAr.trim() || undefined,
        businessValueEn: form.businessValueEn.trim() || undefined,
        featuresAr: linesToArray(form.featuresArText),
        featuresEn: linesToArray(form.featuresEnText),
        technologiesAr: linesToArray(form.technologiesArText),
        technologiesEn: linesToArray(form.technologiesEnText),
        image: form.image.trim(),
        gallery: finalGallery,
        link: form.link.trim(),
        demoLink: form.demoLink.trim(),
        extraLinks: form.extraLinks.filter((l) => l.labelAr.trim() && l.url.trim()),
        relatedIds: form.relatedIds,
        seoTitleAr: form.seoTitleAr.trim() || undefined,
        seoTitleEn: form.seoTitleEn.trim() || undefined,
        seoDescriptionAr: form.seoDescriptionAr.trim() || undefined,
        seoDescriptionEn: form.seoDescriptionEn.trim() || undefined,
      }

      const res = await apiCall('POST', payload)
      await loadProjects()
      if (res.project) {
        setForm(projectToForm(res.project))
      }
      setNotice(
        targetStatus === 'published'
          ? 'تم حفظ المشروع ونشره على الموقع مباشرة.'
          : targetStatus === 'draft'
            ? 'تم حفظ المشروع كمسودة (غير ظاهر للزوار).'
            : 'تم أرشفة المشروع بنجاح.'
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ المشروع')
    } finally {
      setBusy(false)
    }
  }

  const quickUpdateStatus = async (project: Project, status: 'published' | 'draft' | 'archived') => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await apiCall('POST', {
        id: project.id,
        title: project.titleAr,
        description: project.descriptionAr,
        category: project.category,
        status,
      })
      await loadProjects()
      setNotice(
        status === 'published'
          ? `تم نشر «${project.titleAr}» بالموقع.`
          : status === 'draft'
            ? `تم تحويل «${project.titleAr}» إلى مسودة مخفية.`
            : `تم أرشفة «${project.titleAr}».`
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديث حالة المشروع')
    } finally {
      setBusy(false)
    }
  }

  const toggleFeatured = async (project: Project) => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await apiCall('POST', {
        id: project.id,
        title: project.titleAr,
        description: project.descriptionAr,
        category: project.category,
        status: project.status,
        featured: !project.featured,
      })
      await loadProjects()
      setNotice(
        !project.featured
          ? `تم تمييز «${project.titleAr}» للظهور في الصفحة الرئيسية.`
          : `تم إلغاء تمييز «${project.titleAr}» من الصفحة الرئيسية.`
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديث التمييز')
    } finally {
      setBusy(false)
    }
  }

  const deleteProject = async (project: Project) => {
    if (!window.confirm(`حذف المشروع «${project.titleAr}»؟ إذا كان مشروعًا أساسيًا سيتم أرشفته/حذف تخصيصه.`)) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await apiCall('DELETE', { id: project.id })
      await loadProjects()
      if (form.id === project.id) {
        setShowEditor(false)
        setForm(emptyForm())
      }
      setNotice('تم حذف المشروع بنجاح.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حذف المشروع')
    } finally {
      setBusy(false)
    }
  }

  const moveOrder = async (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= projects.length) return
    const next = [...projects]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    setProjects(next)
    setBusy(true)
    setError('')
    try {
      await apiCall('POST', { action: 'reorder', ids: next.map((p) => p.id) })
      setNotice('تم حفظ ترتيب المشاريع الجديد.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر حفظ الترتيب')
      await loadProjects()
    } finally {
      setBusy(false)
    }
  }

  const handleUploadSingle = async (field: 'image' | 'mobileImage' | 'logo', file?: File) => {
    if (!file) return
    setError('')
    try {
      const maxDim = field === 'logo' ? 420 : field === 'mobileImage' ? 760 : 1280
      const dataUrl = await compressImageFile(file, maxDim, 0.82)
      setForm((prev) => ({ ...prev, [field]: dataUrl }))
      setNotice('تم ضغط الصورة وتحسينها بنجاح.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر رفع الصورة')
    }
  }

  const handleUploadGallery = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setError('')
    const remaining = Math.max(0, 16 - form.gallery.length)
    if (remaining === 0) {
      setError('الحد الأقصى لصور المعرض هو ١٦ صورة لكل مشروع.')
      return
    }
    const batch = Array.from(files).slice(0, remaining)
    const added: ProjectGalleryItem[] = []
    for (const file of batch) {
      try {
        const url = await compressImageFile(file, 1280, 0.8)
        added.push({
          id: `gal-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          url,
          captionAr: '',
          captionEn: '',
          kind: form.showcaseType === 'desktop_mock' ? 'windows' : form.showcaseType === 'dashboard_mock' ? 'dashboard' : 'desktop',
        })
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذر رفع إحدى الصور')
      }
    }
    if (added.length > 0) {
      setForm((prev) => ({
        ...prev,
        image: prev.image || added[0].url,
        gallery: [...prev.gallery, ...added],
      }))
      setNotice(`تمت إضافة ${added.length} صورة إلى المعرض بعد تحسين حجمها.`)
    }
  }

  const addGalleryByUrl = () => {
    const url = galleryUrlInput.trim()
    if (!url) return
    if (!/^(\/|https:\/\/)/.test(url)) {
      setError('أدخل رابط صورة يبدأ بـ https:// أو مسار محلي مثل /portfolio/...')
      return
    }
    setForm((prev) => ({
      ...prev,
      image: prev.image || url,
      gallery: [
        ...prev.gallery,
        {
          id: `gal-${Date.now().toString(36)}`,
          url,
          captionAr: prev.title || 'صورة من المشروع',
          captionEn: prev.titleEn || 'Project screenshot',
          kind: 'desktop',
        },
      ],
    }))
    setGalleryUrlInput('')
    setError('')
  }

  const handleGalleryDragStart = (index: number) => setDragIndex(index)
  const handleGalleryDragOver = (e: DragEvent) => e.preventDefault()
  const handleGalleryDrop = (targetIndex: number) => {
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null)
      return
    }
    setForm((prev) => {
      const next = [...prev.gallery]
      const [moved] = next.splice(dragIndex, 1)
      next.splice(targetIndex, 0, moved)
      return { ...prev, gallery: next }
    })
    setDragIndex(null)
  }

  const moveGalleryItem = (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= form.gallery.length) return
    setForm((prev) => {
      const next = [...prev.gallery]
      const [moved] = next.splice(index, 1)
      next.splice(target, 0, moved)
      return { ...prev, gallery: next }
    })
  }

  const filtered = projects.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false
    if (!search.trim()) return true
    const q = search.trim().toLowerCase()
    return (
      p.titleAr.toLowerCase().includes(q) ||
      p.titleEn.toLowerCase().includes(q) ||
      (p.clientNameAr || '').toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q)
    )
  })

  const publishedCount = projects.filter((p) => p.status === 'published').length
  const featuredCount = projects.filter((p) => p.status === 'published' && p.featured).length
  const missingMediaCount = projects.filter((p) => !p.image && (!p.gallery || p.gallery.length === 0)).length

  const inputClass =
    'w-full rounded-xl border border-slate-300 bg-white text-slate-900 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500'

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <section className="rounded-2xl border border-slate-200 bg-gradient-to-br from-[#081525] via-[#0d2747] to-[#113760] p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-400/15 border border-cyan-300/30 px-3 py-1 text-xs font-extrabold text-cyan-200">
              <FolderKanban size={13} />
              إدارة معرض الأعمال والمشاريع
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-white">إدارة المشاريع</h2>
            <p className="text-xs sm:text-sm text-sky-100/80 max-w-2xl">
              تحكم كامل في كل مشاريع العملاء ومنتجات دعيدر، الصور والمعرض، الروابط، الترتيب، والظهور في الصفحة الرئيسية دون تعديل الكود.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 rounded-xl bg-[#08bde1] hover:bg-[#00a3c7] text-[#081525] px-5 py-3 text-xs sm:text-sm font-black shadow-md transition-colors cursor-pointer"
            >
              <Plus size={17} />
              <span>إضافة مشروع جديد</span>
            </button>
            <button
              type="button"
              onClick={() => void loadProjects()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-3 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
              <span>تحديث</span>
            </button>
          </div>
        </div>
      </section>

      {/* Alerts */}
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm font-bold text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm font-bold text-emerald-700">
          {notice}
        </p>
      )}

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500">إجمالي المشاريع</div>
          <div className="text-2xl font-black text-slate-900 mt-1 tabular-nums">{projects.length}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500">منشورة بالموقع</div>
          <div className="text-2xl font-black text-emerald-600 mt-1 tabular-nums">{publishedCount}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500">مميزة بالرئيسية</div>
          <div className="text-2xl font-black text-sky-600 mt-1 tabular-nums">{featuredCount}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-bold text-slate-500">تحتاج لقطات شاشة</div>
          <div className="text-2xl font-black text-amber-600 mt-1 tabular-nums">{missingMediaCount}</div>
        </div>
      </section>

      {/* Editor Drawer / Form */}
      {showEditor && (
        <section
          ref={editorRef}
          className="bg-white border-2 border-sky-200 rounded-2xl p-5 sm:p-7 shadow-md space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-lg sm:text-xl font-black text-slate-900">
                {form.id ? `تعديل المشروع: ${form.title || form.slug}` : 'إضافة مشروع جديد'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                أغلب الحقول اختيارية — يمكنك حفظ المشروع سريعًا واستكمال باقي الصور والتفاصيل لاحقًا، ولن تظهر أي حقول فارغة للزوار.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3.5 py-2 text-xs font-extrabold text-sky-800 cursor-pointer"
              >
                <Eye size={15} />
                <span>معاينة قبل النشر</span>
              </button>
              <button
                type="button"
                onClick={() => setShowEditor(false)}
                aria-label="إغلاق المحرر"
                className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Editor Sub-Tabs */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['basic', 'البيانات الأساسية'],
                ['story', 'الوصف والمميزات والتقنيات'],
                ['media', `الصور والمعرض (${form.gallery.length})`],
                ['links', 'الروابط والمشاريع المرتبطة'],
                ['seo', 'تحسين SEO والرابط'],
              ] as const
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                onClick={() => setEditorTab(tabId)}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                  editorTab === tabId
                    ? 'bg-[#081525] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <form onSubmit={(e) => void saveProject(e)} className="space-y-5">
            {/* TAB 1: BASIC */}
            {editorTab === 'basic' && (
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">اسم المشروع بالعربية *</span>
                  <input
                    className={inputClass}
                    required
                    maxLength={200}
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="مثال: الساحة ترافل — الموقع ونظام الحجوزات"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">اسم المشروع بالإنجليزية (اختياري)</span>
                  <input
                    dir="ltr"
                    className={inputClass}
                    maxLength={200}
                    value={form.titleEn}
                    onChange={(e) => setForm((f) => ({ ...f, titleEn: e.target.value }))}
                    placeholder="e.g. Al-Saha Travel — Online Booking Platform"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">اسم العميل أو الشركة (عربي)</span>
                  <input
                    className={inputClass}
                    maxLength={140}
                    value={form.clientName}
                    onChange={(e) => setForm((f) => ({ ...f, clientName: e.target.value }))}
                    placeholder="مثال: شركة الساحة ترافل"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">اسم العميل أو الشركة (إنجليزي)</span>
                  <input
                    dir="ltr"
                    className={inputClass}
                    maxLength={140}
                    value={form.clientNameEn}
                    onChange={(e) => setForm((f) => ({ ...f, clientNameEn: e.target.value }))}
                    placeholder="e.g. Al-Saha Travel"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">تصنيف المشروع</span>
                  <select
                    className={inputClass}
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as ProjectCategory }))}
                  >
                    {CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">أسلوب عرض الكارت (Mockup)</span>
                  <select
                    className={inputClass}
                    value={form.showcaseType}
                    onChange={(e) => setForm((f) => ({ ...f, showcaseType: e.target.value as ProjectShowcaseType }))}
                  >
                    {SHOWCASE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">حالة النشر</span>
                  <select
                    className={inputClass}
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as FormState['status'] }))}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">حالة التنفيذ</span>
                  <select
                    className={inputClass}
                    value={form.deliveryStatus}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, deliveryStatus: e.target.value as DeliveryStatus }))
                    }
                  >
                    {DELIVERY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-extrabold text-slate-700">وصف تسويقي مختصر بالعربية (يظهر على الكارت)</span>
                  <textarea
                    className={inputClass}
                    rows={3}
                    maxLength={800}
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    placeholder="سطرين مختصرين يوضحان قيمة المشروع للعميل…"
                  />
                </label>

                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-extrabold text-slate-700">وصف تسويقي مختصر بالإنجليزية (اختياري)</span>
                  <textarea
                    dir="ltr"
                    className={inputClass}
                    rows={2}
                    maxLength={800}
                    value={form.descriptionEn}
                    onChange={(e) => setForm((f) => ({ ...f, descriptionEn: e.target.value }))}
                    placeholder="Short marketing summary shown on the English card…"
                  />
                </label>

                <div className="sm:col-span-2 flex flex-wrap items-center gap-6 rounded-xl bg-slate-50 border border-slate-200 p-4">
                  <label className="inline-flex items-center gap-2 text-sm font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                      className="h-4 w-4 accent-sky-600"
                    />
                    <span>تمييز المشروع في الصفحة الرئيسية (Featured)</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-sm font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isOwnProduct}
                      onChange={(e) => setForm((f) => ({ ...f, isOwnProduct: e.target.checked }))}
                      className="h-4 w-4 accent-sky-600"
                    />
                    <span>منتج من منتجات دعيدر الخاصة (يُعرض في قسم المنتجات المستقل)</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-600">
                    <span>ترتيب العرض:</span>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      value={form.order}
                      onChange={(e) => setForm((f) => ({ ...f, order: Number(e.target.value) || 0 }))}
                      className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-center font-bold text-slate-900"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* TAB 2: STORY & FEATURES */}
            {editorTab === 'story' && (
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">نبذة تفصيلية بالعربية</span>
                  <textarea
                    className={inputClass}
                    rows={4}
                    maxLength={5000}
                    value={form.longDescriptionAr}
                    onChange={(e) => setForm((f) => ({ ...f, longDescriptionAr: e.target.value }))}
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">نبذة تفصيلية بالإنجليزية</span>
                  <textarea
                    dir="ltr"
                    className={inputClass}
                    rows={4}
                    maxLength={5000}
                    value={form.longDescriptionEn}
                    onChange={(e) => setForm((f) => ({ ...f, longDescriptionEn: e.target.value }))}
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">التحدي (عربي)</span>
                  <textarea
                    className={inputClass}
                    rows={3}
                    maxLength={2500}
                    value={form.challengeAr}
                    onChange={(e) => setForm((f) => ({ ...f, challengeAr: e.target.value }))}
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">التحدي (إنجليزي)</span>
                  <textarea
                    dir="ltr"
                    className={inputClass}
                    rows={3}
                    maxLength={2500}
                    value={form.challengeEn}
                    onChange={(e) => setForm((f) => ({ ...f, challengeEn: e.target.value }))}
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">الحل البرمجي الذي قدمته دعيدر (عربي)</span>
                  <textarea
                    className={inputClass}
                    rows={3}
                    maxLength={2500}
                    value={form.solutionAr}
                    onChange={(e) => setForm((f) => ({ ...f, solutionAr: e.target.value }))}
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">الحل البرمجي (إنجليزي)</span>
                  <textarea
                    dir="ltr"
                    className={inputClass}
                    rows={3}
                    maxLength={2500}
                    value={form.solutionEn}
                    onChange={(e) => setForm((f) => ({ ...f, solutionEn: e.target.value }))}
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">القيمة التجارية للعميل (عربي)</span>
                  <textarea
                    className={inputClass}
                    rows={3}
                    maxLength={2500}
                    value={form.businessValueAr}
                    onChange={(e) => setForm((f) => ({ ...f, businessValueAr: e.target.value }))}
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">القيمة التجارية (إنجليزي)</span>
                  <textarea
                    dir="ltr"
                    className={inputClass}
                    rows={3}
                    maxLength={2500}
                    value={form.businessValueEn}
                    onChange={(e) => setForm((f) => ({ ...f, businessValueEn: e.target.value }))}
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">المميزات الرئيسية بالعربية (ميزة في كل سطر)</span>
                  <textarea
                    className={inputClass}
                    rows={5}
                    value={form.featuresArText}
                    onChange={(e) => setForm((f) => ({ ...f, featuresArText: e.target.value }))}
                    placeholder={'إدارة البرامج والرحلات\nمتابعة المدفوعات والمبالغ المتبقية'}
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">المميزات الرئيسية بالإنجليزية (ميزة في كل سطر)</span>
                  <textarea
                    dir="ltr"
                    className={inputClass}
                    rows={5}
                    value={form.featuresEnText}
                    onChange={(e) => setForm((f) => ({ ...f, featuresEnText: e.target.value }))}
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">التقنيات الفعلية بالعربية (تقنية في كل سطر)</span>
                  <textarea
                    className={inputClass}
                    rows={3}
                    value={form.technologiesArText}
                    onChange={(e) => setForm((f) => ({ ...f, technologiesArText: e.target.value }))}
                    placeholder={'Next.js\nTypeScript\nCloudflare'}
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">التقنيات الفعلية بالإنجليزية (تقنية في كل سطر)</span>
                  <textarea
                    dir="ltr"
                    className={inputClass}
                    rows={3}
                    value={form.technologiesEnText}
                    onChange={(e) => setForm((f) => ({ ...f, technologiesEnText: e.target.value }))}
                  />
                </label>
              </div>
            )}

            {/* TAB 3: MEDIA & DRAG-DROP GALLERY */}
            {editorTab === 'media' && (
              <div className="space-y-6">
                <div className="grid md:grid-cols-3 gap-4">
                  {/* Main Cover */}
                  <div className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-slate-50/60">
                    <div className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                      <ImageIcon size={15} className="text-sky-600" />
                      <span>الصورة الرئيسية (Cover)</span>
                    </div>
                    {form.image ? (
                      <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-white aspect-[16/10]">
                        <img src={form.image} alt="الصورة الرئيسية" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, image: '' }))}
                          className="absolute top-2 left-2 h-7 w-7 rounded-full bg-red-600 text-white grid place-items-center shadow cursor-pointer"
                          title="إزالة الصورة"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white aspect-[16/10] grid place-items-center text-center p-3 text-xs text-slate-400">
                        لا توجد صورة رئيسية بعد (لن تُعرض صورة وهمية للزوار)
                      </div>
                    )}
                    <label className="flex items-center justify-center gap-1.5 rounded-xl bg-white border border-slate-300 hover:border-sky-500 px-3 py-2 text-xs font-bold text-slate-700 cursor-pointer">
                      <Upload size={14} />
                      <span>رفع صورة (ضغط تلقائي WebP)</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => void handleUploadSingle('image', e.target.files?.[0])}
                      />
                    </label>
                    <input
                      dir="ltr"
                      type="text"
                      placeholder="/portfolio/... أو https://..."
                      className={inputClass}
                      value={form.image.startsWith('data:') ? '' : form.image}
                      onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
                    />
                  </div>

                  {/* Mobile Screenshot */}
                  <div className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-slate-50/60">
                    <div className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                      <Monitor size={15} className="text-cyan-600" />
                      <span>صورة الموبايل (اختياري لـ Mockup)</span>
                    </div>
                    {form.mobileImage ? (
                      <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-white aspect-[16/10]">
                        <img src={form.mobileImage} alt="صورة الموبايل" className="w-full h-full object-contain bg-slate-100" />
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, mobileImage: '' }))}
                          className="absolute top-2 left-2 h-7 w-7 rounded-full bg-red-600 text-white grid place-items-center shadow cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white aspect-[16/10] grid place-items-center text-center p-3 text-xs text-slate-400">
                        تُعرض داخل إطار الهاتف بجوار اللابتوب في كروت المواقع
                      </div>
                    )}
                    <label className="flex items-center justify-center gap-1.5 rounded-xl bg-white border border-slate-300 hover:border-sky-500 px-3 py-2 text-xs font-bold text-slate-700 cursor-pointer">
                      <Upload size={14} />
                      <span>رفع لقطة الموبايل</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => void handleUploadSingle('mobileImage', e.target.files?.[0])}
                      />
                    </label>
                    <input
                      dir="ltr"
                      type="text"
                      placeholder="/portfolio/... أو https://..."
                      className={inputClass}
                      value={form.mobileImage.startsWith('data:') ? '' : form.mobileImage}
                      onChange={(e) => setForm((f) => ({ ...f, mobileImage: e.target.value }))}
                    />
                  </div>

                  {/* Project / Client Logo */}
                  <div className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-slate-50/60">
                    <div className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                      <Sparkles size={15} className="text-amber-500" />
                      <span>لوجو المشروع / العميل (اختياري)</span>
                    </div>
                    {form.logo ? (
                      <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-white aspect-[16/10] grid place-items-center p-4">
                        <img src={form.logo} alt="لوجو المشروع" className="max-h-20 max-w-full object-contain" />
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, logo: '' }))}
                          className="absolute top-2 left-2 h-7 w-7 rounded-full bg-red-600 text-white grid place-items-center shadow cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white aspect-[16/10] grid place-items-center text-center p-3 text-xs text-slate-400">
                        ارفع شعار العميل الشفاف ليظهر داخل الكارت وصفحة التفاصيل
                      </div>
                    )}
                    <label className="flex items-center justify-center gap-1.5 rounded-xl bg-white border border-slate-300 hover:border-sky-500 px-3 py-2 text-xs font-bold text-slate-700 cursor-pointer">
                      <Upload size={14} />
                      <span>رفع اللوجو</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => void handleUploadSingle('logo', e.target.files?.[0])}
                      />
                    </label>
                    <input
                      dir="ltr"
                      type="text"
                      placeholder="/logo.png أو https://..."
                      className={inputClass}
                      value={form.logo.startsWith('data:') ? '' : form.logo}
                      onChange={(e) => setForm((f) => ({ ...f, logo: e.target.value }))}
                    />
                  </div>
                </div>

                {/* Multi-Image Gallery with Drag & Drop Reorder */}
                <div className="rounded-2xl border border-slate-200 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-black text-slate-900">
                        معرض صور المشروع ({form.gallery.length} / 16)
                      </h4>
                      <p className="text-xs text-slate-500">
                        اسحب الصور وأفلتها لإعادة الترتيب (Drag & Drop)، أو اضغط «تعيين كصورة رئيسية» لاختيار غلاف الكارت.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white px-4 py-2.5 text-xs font-extrabold cursor-pointer shadow-sm">
                      <Upload size={14} />
                      <span>رفع صور متعددة للمعرض</span>
                      <input
                        type="file"
                        multiple
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => void handleUploadGallery(e.target.files)}
                      />
                    </label>
                  </div>

                  {/* Quick add by URL */}
                  <div className="flex flex-wrap gap-2">
                    <input
                      dir="ltr"
                      type="text"
                      value={galleryUrlInput}
                      onChange={(e) => setGalleryUrlInput(e.target.value)}
                      placeholder="أو أضف رابط صورة إلى المعرض (/portfolio/shot.webp أو https://...)"
                      className={`${inputClass} flex-1 min-w-[240px]`}
                    />
                    <button
                      type="button"
                      onClick={addGalleryByUrl}
                      className="rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 px-4 py-2 text-xs font-extrabold text-slate-800 cursor-pointer"
                    >
                      إضافة بالرابط
                    </button>
                  </div>

                  {form.gallery.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center text-xs text-slate-500">
                      لا توجد صور في المعرض بعد. ارفع لقطات الشاشة الحقيقية هنا وستظهر تلقائيًا داخل معرض صفحة المشروع بخاصية التكبير (Lightbox).
                    </div>
                  ) : (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {form.gallery.map((item, idx) => {
                        const isCover = form.image === item.url
                        return (
                          <div
                            key={item.id}
                            draggable
                            onDragStart={() => handleGalleryDragStart(idx)}
                            onDragOver={handleGalleryDragOver}
                            onDrop={() => handleGalleryDrop(idx)}
                            className={`rounded-xl border p-3 space-y-2.5 bg-white transition-all ${
                              dragIndex === idx
                                ? 'opacity-50 border-sky-400'
                                : isCover
                                  ? 'border-sky-500 ring-2 ring-sky-200'
                                  : 'border-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                              <span className="inline-flex items-center gap-1 font-bold cursor-grab active:cursor-grabbing">
                                <GripVertical size={14} />
                                <span>صورة #{idx + 1}</span>
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => moveGalleryItem(idx, -1)}
                                  className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                                  title="نقل لأعلى"
                                >
                                  <ArrowUp size={13} />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === form.gallery.length - 1}
                                  onClick={() => moveGalleryItem(idx, 1)}
                                  className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                                  title="نقل لأسفل"
                                >
                                  <ArrowDown size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setForm((f) => ({
                                      ...f,
                                      gallery: f.gallery.filter((g) => g.id !== item.id),
                                    }))
                                  }
                                  className="p-1 rounded text-red-600 hover:bg-red-50 cursor-pointer"
                                  title="حذف الصورة"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>

                            <div className="aspect-[16/10] rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
                              <img src={item.url} alt={item.captionAr || ''} className="w-full h-full object-cover" />
                            </div>

                            <input
                              type="text"
                              placeholder="وصف الصورة (عربي)"
                              value={item.captionAr || ''}
                              onChange={(e) =>
                                setForm((f) => ({
                                  ...f,
                                  gallery: f.gallery.map((g) =>
                                    g.id === item.id ? { ...g, captionAr: e.target.value } : g
                                  ),
                                }))
                              }
                              className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                            />

                            <div className="flex items-center justify-between gap-2">
                              <select
                                value={item.kind || 'desktop'}
                                onChange={(e) =>
                                  setForm((f) => ({
                                    ...f,
                                    gallery: f.gallery.map((g) =>
                                      g.id === item.id
                                        ? { ...g, kind: e.target.value as ProjectGalleryItem['kind'] }
                                        : g
                                    ),
                                  }))
                                }
                                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-700"
                              >
                                {DEVICE_OPTIONS.map((d) => (
                                  <option key={d.value} value={d.value}>
                                    {d.label}
                                  </option>
                                ))}
                              </select>

                              <button
                                type="button"
                                onClick={() => setForm((f) => ({ ...f, image: item.url }))}
                                className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold cursor-pointer ${
                                  isCover
                                    ? 'bg-sky-600 text-white'
                                    : 'bg-slate-100 text-slate-700 hover:bg-sky-50 hover:text-sky-700'
                                }`}
                              >
                                {isCover ? 'الصورة الرئيسية ✓' : 'تعيين كغلاف'}
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: LINKS & RELATED PROJECTS */}
            {editorTab === 'links' && (
              <div className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-extrabold text-slate-700">رابط الموقع المباشر (يُخفى الزر تلقائيًا إذا كان فارغًا)</span>
                    <input
                      dir="ltr"
                      type="url"
                      className={inputClass}
                      value={form.link}
                      onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))}
                      placeholder="https://example.com"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-extrabold text-slate-700">رابط النسخة التجريبية / Demo (اختياري)</span>
                    <input
                      dir="ltr"
                      type="url"
                      className={inputClass}
                      value={form.demoLink}
                      onChange={(e) => setForm((f) => ({ ...f, demoLink: e.target.value }))}
                      placeholder="https://demo.example.com"
                    />
                  </label>
                </div>

                {/* Extra Links */}
                <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                      <Link2 size={14} className="text-sky-600" />
                      <span>روابط إضافية اختيارية</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          extraLinks: [...f.extraLinks, { labelAr: '', labelEn: '', url: '' }],
                        }))
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 cursor-pointer"
                    >
                      <Plus size={13} />
                      <span>إضافة رابط</span>
                    </button>
                  </div>
                  {form.extraLinks.map((lnk, idx) => (
                    <div key={idx} className="grid sm:grid-cols-3 gap-2 items-center">
                      <input
                        placeholder="تسمية الرابط (عربي)"
                        className={inputClass}
                        value={lnk.labelAr}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            extraLinks: f.extraLinks.map((x, i) => (i === idx ? { ...x, labelAr: e.target.value } : x)),
                          }))
                        }
                      />
                      <input
                        dir="ltr"
                        placeholder="Label (EN)"
                        className={inputClass}
                        value={lnk.labelEn || ''}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            extraLinks: f.extraLinks.map((x, i) => (i === idx ? { ...x, labelEn: e.target.value } : x)),
                          }))
                        }
                      />
                      <div className="flex gap-2">
                        <input
                          dir="ltr"
                          type="url"
                          placeholder="https://..."
                          className={inputClass}
                          value={lnk.url}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              extraLinks: f.extraLinks.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x)),
                            }))
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              extraLinks: f.extraLinks.filter((_, i) => i !== idx),
                            }))
                          }
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Related Projects */}
                <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                  <div>
                    <h4 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                      <Layers size={14} className="text-sky-600" />
                      <span>المشاريع المرتبطة (نفس العميل أو نفس المنظومة)</span>
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      مثال: اربط موقع الساحة ترافل بتطبيق سطح المكتب، واربط موقع Spark بنظام Spark ERP.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {projects
                      .filter((p) => p.id !== form.id)
                      .map((other) => {
                        const selected = form.relatedIds.includes(other.id) || form.relatedIds.includes(other.slug)
                        return (
                          <button
                            key={other.id}
                            type="button"
                            onClick={() =>
                              setForm((f) => ({
                                ...f,
                                relatedIds: selected
                                  ? f.relatedIds.filter((id) => id !== other.id && id !== other.slug)
                                  : [...f.relatedIds, other.id],
                              }))
                            }
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-sky-600 text-white border-sky-600'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-sky-400'
                            }`}
                          >
                            {selected && <Check size={12} />}
                            <span>{other.titleAr}</span>
                          </button>
                        )
                      })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: SEO & SLUG */}
            {editorTab === 'seo' && (
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5 sm:col-span-2">
                  <span className="text-xs font-extrabold text-slate-700">رابط المشروع (Slug) — يظهر كـ /ar/portfolio/slug</span>
                  <input
                    dir="ltr"
                    className={inputClass}
                    value={form.slug}
                    onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                    placeholder="al-saha-travel-web"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">SEO Title (عربي)</span>
                  <input
                    className={inputClass}
                    maxLength={180}
                    value={form.seoTitleAr}
                    onChange={(e) => setForm((f) => ({ ...f, seoTitleAr: e.target.value }))}
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">SEO Title (EN)</span>
                  <input
                    dir="ltr"
                    className={inputClass}
                    maxLength={180}
                    value={form.seoTitleEn}
                    onChange={(e) => setForm((f) => ({ ...f, seoTitleEn: e.target.value }))}
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">SEO Description (عربي)</span>
                  <textarea
                    className={inputClass}
                    rows={3}
                    maxLength={320}
                    value={form.seoDescriptionAr}
                    onChange={(e) => setForm((f) => ({ ...f, seoDescriptionAr: e.target.value }))}
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700">SEO Description (EN)</span>
                  <textarea
                    dir="ltr"
                    className={inputClass}
                    rows={3}
                    maxLength={320}
                    value={form.seoDescriptionEn}
                    onChange={(e) => setForm((f) => ({ ...f, seoDescriptionEn: e.target.value }))}
                  />
                </label>
              </div>
            )}

            {/* Form Footer Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white px-6 py-3 text-sm font-black shadow-sm cursor-pointer disabled:opacity-50"
              >
                <Check size={16} />
                <span>{busy ? 'جارٍ الحفظ…' : 'حفظ التغييرات'}</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={(e) => void saveProject(e as unknown as FormEvent, 'draft')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 px-4 py-3 text-xs font-extrabold cursor-pointer disabled:opacity-50"
              >
                <EyeOff size={15} />
                <span>حفظ كمسودة</span>
              </button>

              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-4 py-3 text-xs font-extrabold cursor-pointer"
              >
                <Eye size={15} />
                <span>معاينة</span>
              </button>

              <button
                type="button"
                onClick={() => setShowEditor(false)}
                className="ms-auto rounded-xl px-4 py-2.5 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Search & Filter Bar */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search size={16} className="absolute top-1/2 -translate-y-1/2 right-3.5 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث باسم المشروع أو العميل أو الرابط…"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pr-10 pl-4 py-2.5 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'الكل'],
                ['published', 'المنشورة'],
                ['draft', 'المسودات'],
                ['archived', 'المؤرشفة'],
              ] as const
            ).map(([st, label]) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                  statusFilter === st
                    ? 'bg-[#081525] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Projects List */}
        {loading ? (
          <p className="py-10 text-center text-sm text-slate-500">جارٍ تحميل المشاريع…</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-500">
            لا توجد مشاريع مطابقة لخيارات البحث الحالية.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((project) => {
              const globalIdx = projects.findIndex((x) => x.id === project.id)
              const hasMedia = Boolean(project.image || (project.gallery && project.gallery.length > 0))
              return (
                <article
                  key={project.id}
                  className={`rounded-2xl border p-4 flex flex-wrap items-center gap-4 transition-colors ${
                    project.status === 'published'
                      ? 'border-slate-200 bg-white'
                      : project.status === 'draft'
                        ? 'border-amber-200 bg-amber-50/35'
                        : 'border-slate-200 bg-slate-50/75 opacity-80'
                  }`}
                >
                  {/* Order Arrows */}
                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={busy || globalIdx <= 0}
                      onClick={() => void moveOrder(globalIdx, -1)}
                      className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                      title="تقديم لأعلى"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      disabled={busy || globalIdx === projects.length - 1}
                      onClick={() => void moveOrder(globalIdx, 1)}
                      className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                      title="تأخير لأسفل"
                    >
                      <ArrowDown size={13} />
                    </button>
                  </div>

                  {/* Thumbnail (Admin-only neutral placeholder when missing) */}
                  <div className="w-24 h-16 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0 grid place-items-center">
                    {project.image ? (
                      <img src={project.image} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="text-center px-1">
                        <ImageIcon size={16} className="mx-auto text-slate-400" />
                        <span className="block text-[9px] font-bold text-slate-400 mt-0.5">بدون صورة</span>
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-[220px] space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm sm:text-base font-black text-slate-900">{project.titleAr}</h3>
                      {project.featured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 text-[10px] font-extrabold">
                          <Star size={11} className="fill-amber-500 text-amber-500" />
                          مميز
                        </span>
                      )}
                      {project.isOwnProduct && (
                        <span className="rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 text-[10px] font-extrabold">
                          منتج دعيدر
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold border ${
                          project.status === 'published'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : project.status === 'draft'
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : 'bg-slate-200 text-slate-700 border-slate-300'
                        }`}
                      >
                        {project.status === 'published' ? 'منشور' : project.status === 'draft' ? 'مسودة' : 'مؤرشف'}
                      </span>
                      {!hasMedia && (
                        <span className="rounded-full bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 text-[10px] font-bold">
                          ينقصه لقطات شاشة
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span>{CATEGORY_OPTIONS.find((c) => c.value === project.category)?.label || project.category}</span>
                      {project.clientNameAr && <span>• العميل: {project.clientNameAr}</span>}
                      <span dir="ltr" className="font-mono text-[11px] text-slate-400">
                        /ar/portfolio/{project.slug}
                      </span>
                      <span>• {project.gallery?.length || 0} صور بالمعرض</span>
                    </div>
                  </div>

                  {/* Row Actions */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => openEdit(project)}
                      className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3 py-2 text-xs font-extrabold text-sky-800 cursor-pointer"
                    >
                      <Edit3 size={13} />
                      <span>تعديل</span>
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void toggleFeatured(project)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold cursor-pointer ${
                        project.featured
                          ? 'border-amber-300 bg-amber-50 text-amber-800'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                      title="تمييز بالصفحة الرئيسية"
                    >
                      <Star size={13} className={project.featured ? 'fill-amber-500 text-amber-500' : ''} />
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void quickUpdateStatus(project, project.status === 'published' ? 'draft' : 'published')
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-700 cursor-pointer"
                      title={project.status === 'published' ? 'إلغاء النشر (مسودة)' : 'نشر المشروع'}
                    >
                      {project.status === 'published' ? <EyeOff size={13} /> : <Eye size={13} />}
                      <span>{project.status === 'published' ? 'إخفاء' : 'نشر'}</span>
                    </button>

                    {project.status !== 'archived' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void quickUpdateStatus(project, 'archived')}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-600 cursor-pointer"
                        title="أرشفة"
                      >
                        <Archive size={13} />
                      </button>
                    )}

                    <a
                      href={`/ar/portfolio/${project.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-600"
                      title="فتح صفحة المشروع"
                    >
                      <ExternalLink size={13} />
                    </a>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void deleteProject(project)}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-2.5 py-2 text-xs font-bold text-red-700 cursor-pointer"
                      title="حذف"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {/* Live Preview Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm p-4 grid place-items-center overflow-y-auto"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden my-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-[#081525] text-white">
              <div className="font-black text-sm">معاينة الكارت قبل النشر</div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-[#081525] aspect-[16/10] grid place-items-center">
                {form.image ? (
                  <img src={form.image} alt={form.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center text-sky-200/80 p-6 space-y-2">
                    <Monitor size={36} className="mx-auto text-[#08bde1]" />
                    <div className="text-sm font-bold">{form.title || 'اسم المشروع'}</div>
                    <div className="text-xs opacity-75">
                      سيُعرض إطار توضيحي أنيق وفق نوع المشروع ({SHOWCASE_OPTIONS.find((s) => s.value === form.showcaseType)?.label}) لحين رفع لقطات شاشة حقيقية.
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3">
                {form.logo && (
                  <img src={form.logo} alt="" className="h-10 w-10 rounded-xl object-contain border border-slate-200 p-1 bg-white" />
                )}
                <div>
                  <span className="inline-block rounded-full bg-[#edf8fc] text-[#0088c2] px-3 py-0.5 text-[11px] font-extrabold mb-1">
                    {CATEGORY_OPTIONS.find((c) => c.value === form.category)?.label}
                  </span>
                  <h4 className="text-lg font-black text-[#081525]">{form.title || 'عنوان المشروع'}</h4>
                </div>
              </div>

              {form.description && (
                <p className="text-sm text-[#64768a] leading-relaxed">{form.description}</p>
              )}

              {linesToArray(form.featuresArText).length > 0 && (
                <ul className="space-y-1.5">
                  {linesToArray(form.featuresArText)
                    .slice(0, 3)
                    .map((feat) => (
                      <li key={feat} className="flex items-center gap-2 text-xs font-bold text-[#11263c]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#08bde1]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                </ul>
              )}

              <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
                <span className="rounded-xl bg-[#081525] text-white px-4 py-2 text-xs font-extrabold">
                  استكشف المشروع
                </span>
                {form.link && (
                  <span className="rounded-xl border border-slate-300 text-[#081525] px-4 py-2 text-xs font-extrabold">
                    زيارة الموقع
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
