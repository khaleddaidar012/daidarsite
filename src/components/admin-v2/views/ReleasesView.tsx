'use client'

import React, { useEffect, useState } from 'react'
import {
  CheckCircle2,
  CloudUpload,
  FileArchive,
  HardDrive,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Upload,
} from 'lucide-react'
import type { AdminLocale, HubRelease } from '../types'
import { adminApi } from '../api'
import { formatBytes, formatDate } from '../i18n'
import { DataTable, type DataTableColumn } from '../ui/DataTable'
import {
  ConfirmDialog,
  ErrorBanner,
  FormModal,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../ui/Primitives'

export function ReleasesView({
  locale,
  initialAction,
  onClearAction,
  onDataChanged,
  notify,
}: {
  locale: AdminLocale
  initialAction?: string
  onClearAction?: () => void
  onDataChanged: () => void
  notify: (type: 'success' | 'error' | 'info' | 'warning', title: string, description?: string) => void
}) {
  const ar = locale === 'ar'
  const [releases, setReleases] = useState<HubRelease[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Upload modal state
  const [uploadOpen, setUploadOpen] = useState(false)
  const [version, setVersion] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadErr, setUploadErr] = useState('')
  const [progress, setProgress] = useState<{ loaded: number; total: number; percent: number; bytesPerSec: number } | null>(null)

  // Publish confirm
  const [publishTarget, setPublishTarget] = useState<{ row: HubRelease; nextPublished: boolean } | null>(null)
  const [publishBusy, setPublishBusy] = useState(false)

  const loadReleases = async () => {
    setLoading(true)
    setError('')
    try {
      setReleases(await adminApi.getHubReleases())
    } catch (e) {
      setError(e instanceof Error ? e.message : ar ? 'تعذر تحميل الإصدارات' : 'Failed to load releases')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadReleases()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (initialAction === 'upload') {
      setUploadOpen(true)
      onClearAction?.()
    }
  }, [initialAction, onClearAction])

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    setUploadErr('')
    if (!version.trim() || !/^[\w.-]{1,40}$/.test(version.trim())) {
      setUploadErr(ar ? 'أدخل رقم إصدار صحيح (مثل 1.2.0).' : 'Enter a valid version (e.g. 1.2.0).')
      return
    }
    if (!file) {
      setUploadErr(ar ? 'اختر ملف حزمة التثبيت أولًا.' : 'Select a release installer file.')
      return
    }
    if (file.size > 80 * 1024 * 1024) {
      setUploadErr(ar ? 'الحد الأقصى لحجم الملف هو 80 ميجابايت.' : 'Maximum file size is 80 MB.')
      return
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setUploadErr(ar ? 'أنت غير متصل بالإنترنت حاليًا.' : 'You appear to be offline.')
      return
    }

    setUploading(true)
    setProgress({ loaded: 0, total: file.size, percent: 0, bytesPerSec: 0 })
    try {
      await adminApi.uploadHubReleaseWithProgress(version.trim(), file, (info) => setProgress(info))
      notify(
        'success',
        ar ? `تم رفع الإصدار v${version.trim()} كمسودة في التخزين الخاص` : `Uploaded v${version.trim()} as private draft`,
        ar ? 'يمكنك الآن مراجعته ثم الضغط على «نشر الإصدار» لإتاحته للعملاء.' : 'Click Publish when ready to deliver to licensed customers.'
      )
      setUploadOpen(false)
      setVersion('')
      setFile(null)
      setProgress(null)
      await loadReleases()
      onDataChanged()
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : ar ? 'فشل رفع الملف' : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const confirmPublishToggle = async () => {
    if (!publishTarget) return
    setPublishBusy(true)
    try {
      await adminApi.publishHubRelease(publishTarget.row.id, publishTarget.nextPublished)
      notify(
        'success',
        publishTarget.nextPublished
          ? ar
            ? `تم نشر الإصدار v${publishTarget.row.version} للتسليم`
            : `Published v${publishTarget.row.version}`
          : ar
            ? `تم إلغاء نشر الإصدار v${publishTarget.row.version}`
            : `Unpublished v${publishTarget.row.version}`
      )
      setPublishTarget(null)
      await loadReleases()
      onDataChanged()
    } catch (err) {
      notify('error', ar ? 'تعذر تحديث حالة النشر' : 'Publish update failed', err instanceof Error ? err.message : undefined)
    } finally {
      setPublishBusy(false)
    }
  }

  const publishedRelease = releases.find((r) => r.published === 1)

  const columns: DataTableColumn<HubRelease>[] = [
    {
      id: 'version',
      header: ar ? 'الإصدار' : 'Version',
      sortValue: (r) => r.version,
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-[#008CCF] dark:bg-sky-950/50 dark:text-[#38BDF8]">
            <FileArchive className="h-4 w-4" />
          </span>
          <div>
            <p className="font-mono text-sm font-black text-slate-900 dark:text-white" dir="ltr">
              v{r.version}
            </p>
            <p className="max-w-[260px] truncate text-xs text-slate-500" dir="ltr">
              {r.filename}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: 'status',
      header: ar ? 'حالة النشر' : 'Status',
      sortValue: (r) => r.published,
      render: (r) => <StatusBadge status={r.published === 1 ? 'published' : 'unpublished'} locale={locale} />,
    },
    {
      id: 'date',
      header: ar ? 'تاريخ الرفع' : 'Uploaded At',
      sortValue: (r) => r.created_at,
      render: (r) => <span className="whitespace-nowrap text-xs text-slate-500">{formatDate(r.created_at, locale, true)}</span>,
    },
    {
      id: 'actions',
      header: ar ? 'النشر والتحكم' : 'Publish Control',
      align: 'end',
      render: (r) => (
        <button
          type="button"
          onClick={() => setPublishTarget({ row: r, nextPublished: r.published !== 1 })}
          className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition ${
            r.published === 1
              ? 'border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
              : 'bg-[#008CCF] text-white hover:bg-[#0073AC]'
          }`}
        >
          {r.published === 1 ? (ar ? 'إلغاء النشر' : 'Unpublish') : ar ? 'نشر كإصدار رسمي' : 'Publish Release'}
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title={ar ? 'إدارة الإصدارات (تخزين R2 الخاص)' : 'Release Management (Private R2)'}
        description={
          ar
            ? 'رفع حزم تثبيت الأنظمة البرمجية مع شريط تقدم حقيقي وفصل كامل بين الرفع كمسودة والنشر للعملاء.'
            : 'Upload private software installers with real upload progress and explicit publish control.'
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => void loadReleases()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0D1D33] dark:text-slate-200"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{ar ? 'تحديث' : 'Refresh'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setUploadErr('')
                setProgress(null)
                setUploadOpen(true)
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#008CCF] px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#0073AC]"
            >
              <Upload className="h-4 w-4" />
              <span>{ar ? 'رفع إصدار جديد' : 'Upload Release'}</span>
            </button>
          </>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void loadReleases()} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title={ar ? 'إجمالي الإصدارات المرفوعة' : 'Total Releases'}
          value={releases.length}
          icon={<HardDrive className="h-5 w-5" />}
          tone="brand"
        />
        <StatCard
          title={ar ? 'الإصدار المنشور حاليًا' : 'Currently Published'}
          value={publishedRelease ? `v${publishedRelease.version}` : ar ? 'لا يوجد' : 'None'}
          subtitle={publishedRelease ? publishedRelease.filename : ar ? 'يلزم نشر إصدار قبل اعتماد الطلبات التجارية' : 'Publish a release before approving commercial orders'}
          icon={<Rocket className="h-5 w-5" />}
          tone={publishedRelease ? 'success' : 'warning'}
        />
        <StatCard
          title={ar ? 'حماية التحميل' : 'Download Security'}
          value="R2 Private"
          subtitle={ar ? 'التنزيل متاح لأصحاب الاشتراكات المفعلة فقط' : 'Licensed accounts only'}
          icon={<ShieldCheck className="h-5 w-5" />}
          tone="neutral"
        />
      </div>

      <DataTable
        rows={releases}
        columns={columns}
        rowKey={(r) => r.id}
        locale={locale}
        loading={loading}
        searchPlaceholder={ar ? 'ابحث برقم الإصدار أو اسم الملف...' : 'Search version or filename...'}
        searchFilter={(r, q) => r.version.toLowerCase().includes(q) || r.filename.toLowerCase().includes(q)}
        emptyTitle={ar ? 'لم يتم رفع أي إصدار بعد' : 'No releases uploaded yet'}
        emptyDescription={ar ? 'اضغط «رفع إصدار جديد» لرفع أول حزمة تثبيت إلى التخزين الخاص.' : 'Click "Upload Release" to upload your first installer.'}
        emptyIcon={<HardDrive className="h-6 w-6" />}
      />

      {/* Upload Release Modal with real XHR progress bar */}
      <FormModal
        open={uploadOpen}
        onClose={() => !uploading && setUploadOpen(false)}
        title={ar ? 'رفع إصدار جديد إلى التخزين الخاص' : 'Upload New Private Release'}
        subtitle={ar ? 'يُرفع الإصدار كمسودة أولًا ولا يظهر للعملاء حتى تنشره صراحةً.' : 'Uploaded as draft first; not visible to customers until published.'}
        maxWidth="max-w-lg"
        footer={
          <>
            <button
              type="button"
              disabled={uploading}
              onClick={() => setUploadOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              {ar ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              form="upload-release-form"
              disabled={uploading || !file || !version.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#008CCF] px-5 py-2 text-sm font-bold text-white hover:bg-[#0073AC] disabled:opacity-50"
            >
              <CloudUpload className="h-4 w-4" />
              <span>{uploading ? (ar ? 'جارٍ الرفع...' : 'Uploading...') : ar ? 'بدء الرفع' : 'Start Upload'}</span>
            </button>
          </>
        }
      >
        <form id="upload-release-form" onSubmit={handleUpload} className="space-y-4">
          {uploadErr && <ErrorBanner message={uploadErr} />}

          <label className="block text-sm font-bold">
            {ar ? 'رقم الإصدار (Version) *' : 'Version *'}
            <input
              required
              dir="ltr"
              disabled={uploading}
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              placeholder="1.0.0"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal dark:border-slate-700 dark:bg-slate-900"
            />
          </label>

          <label className="block text-sm font-bold">
            {ar ? 'ملف الحزمة (حتى 80 ميجابايت) *' : 'Installer File (max 80 MB) *'}
            <div className="mt-1.5 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center transition hover:border-[#008CCF] dark:border-slate-700 dark:bg-slate-900/60">
              <CloudUpload className="h-8 w-8 text-[#008CCF]" />
              <p className="mt-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                {file ? `${file.name} (${formatBytes(file.size)})` : ar ? 'اختر ملف التثبيت (.exe / .msi / .zip / .bin)' : 'Choose installer file'}
              </p>
              <input
                type="file"
                disabled={uploading}
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="mt-3 text-xs"
              />
            </div>
          </label>

          {progress && (
            <div className="space-y-2 rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 dark:border-sky-900 dark:bg-sky-950/30">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span className="text-[#008CCF] dark:text-[#38BDF8]">
                  {progress.percent}% · {formatBytes(progress.loaded)} / {formatBytes(progress.total)}
                </span>
                <span dir="ltr" className="font-mono text-slate-600 dark:text-slate-300">
                  {formatBytes(progress.bytesPerSec)}/s
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  style={{ width: `${progress.percent}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-[#008CCF] to-[#38BDF8] transition-all"
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            <span>
              {ar
                ? 'بعد اكتمال الرفع، يمكنك نشر الإصدار بنقرة واحدة من جدول الإصدارات.'
                : 'After upload completes, publish explicitly from the releases table.'}
            </span>
          </div>
        </form>
      </FormModal>

      <ConfirmDialog
        open={!!publishTarget}
        onClose={() => setPublishTarget(null)}
        onConfirm={confirmPublishToggle}
        busy={publishBusy}
        danger={!publishTarget?.nextPublished}
        title={
          publishTarget?.nextPublished
            ? ar
              ? `نشر الإصدار v${publishTarget.row.version}`
              : `Publish v${publishTarget?.row.version}`
            : ar
              ? `إلغاء نشر الإصدار v${publishTarget?.row.version}`
              : `Unpublish v${publishTarget?.row.version}`
        }
        message={
          publishTarget?.nextPublished
            ? ar
              ? 'سيصبح هذا الإصدار هو النسخة الرسمية المتاحة للتنزيل لأصحاب الاشتراكات المفعلة، وسيتم استبدال أي إصدار منشور سابقًا.'
              : 'This version will become the official published release for licensed customers.'
            : ar
              ? 'إلغاء نشر الإصدار يمنع تنزيله مؤقتًا ويمنع اعتماد الطلبات التجارية حتى نشر إصدار بديل.'
              : 'Unpublishing temporarily halts downloads and commercial order approvals until another release is published.'
        }
        confirmLabel={publishTarget?.nextPublished ? (ar ? 'نشر الآن' : 'Publish Now') : ar ? 'إلغاء النشر' : 'Unpublish'}
        cancelLabel={ar ? 'إلغاء' : 'Cancel'}
      />
    </div>
  )
}
