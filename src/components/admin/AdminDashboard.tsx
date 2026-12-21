'use client'
import { useEffect, useState, type FormEvent } from 'react'
import CrmManager from '@/components/shared/CrmManager'
import StaffChat from '@/components/shared/StaffChat'
import ChatUnreadBadge from '@/components/shared/ChatUnreadBadge'
import EmployeesManager from './EmployeesManager'
import ProjectTracker from '@/components/shared/ProjectTracker'
import AdminClock from './AdminClock'
import { LayoutDashboard, FolderKanban, Users, Mail, ArrowUpLeft, LogOut, ExternalLink, ShieldCheck, Sparkles, Blocks, Database, MessageCircle, Newspaper, Star, Search } from 'lucide-react'
import './admin.css'
import HubAdminManager from './HubAdminManager'
import D1UsageDashboard from './D1UsageDashboard'
import PasswordVault from './PasswordVault'
import { ChartPie, KeyRound } from 'lucide-react'
import { readToolFilters, toolReportHref } from '@/lib/free-tool-report'
import AdminNotifications from './AdminNotifications'
import { CalmPreloader } from '@/components/ui/CalmPreloader'
import ArticleEditorManager from '@/components/shared/ArticleEditorManager'
import ReviewsManager, { AdminReviewLinkBanner } from './ReviewsManager'
import ProjectsManager from './ProjectsManager'
import SeoCenterManager from './SeoCenterManager'

import { FreeToolNotifications, FreeToolReport } from './FreeToolAnalytics'

const sections = [
  { id: 'free-tools', label: 'إحصائيات الخدمات المجانية', icon: ChartPie, detail: 'زيارات الأدوات واستخدامها والضغطات التسويقية' },
  {id:'crm',label:'CRM · متابعة العملاء',icon:Users,detail:'العملاء المحتملون والتعاقدات وصلاحيات الفريق'},
  { id: 'passwords', label: 'كلمات مرور', icon: KeyRound, detail: 'حسابات المشاريع وكلمات المرور' },
  { id: 'chat', label: 'شات الموظفين', icon: MessageCircle, detail: 'المحادثات الخاصة ومجموعات الفريق' },
  { id: 'tracking', label: 'تتبع المشاريع', icon: FolderKanban, detail: 'الجدول الشهري ومتابعة العملاء' },
  { id: 'overview', label: 'نظرة عامة', icon: LayoutDashboard, detail: 'متابعة أداء الموقع' },
  { id: 'seo', label: 'محركات البحث والتسويق بالمحتوى', icon: Search, detail: 'الزيارات العضوية، المقالات، الأنشطة، الكلمات المفتاحية، وتكاملات Search Console وGA4' },
  { id: 'projects', label: 'إدارة المشاريع', icon: FolderKanban, detail: 'إدارة معرض الأعمال والصور والترتيب' },
  { id: 'articles', label: 'المقالات', icon: Newspaper, detail: 'إدارة مقالات الموقع والتصنيفات' },
  { id: 'reviews', label: 'إدارة تقييمات العملاء', icon: Star, detail: 'إدارة التقييمات والربط بالمشاريع والرابط المخفي' },
  { id: 'employees', label: 'فريق العمل', icon: Users, detail: 'الحضور والإجازات' },
  { id: 'messages', label: 'رسائل العملاء', icon: Mail, detail: 'كل الطلبات في مكان واحد' },
  { id: 'hub', label: 'دعيدر هب', icon: Blocks, detail: 'الطلبات والاشتراكات والإصدارات' },
  { id: 'databases', label: 'قواعد البيانات', icon: Database, detail: 'سعة قواعد D1 والتنبيهات' },
] as const
type Section = typeof sections[number]['id']

type Message = { id: string; name: string; email: string; phone: string; service: string; description: string; created_at: number; status: string }
type Stat = { days: number; visitors: number; emails: number }
async function api(path: string, method = 'GET', body?: unknown) {
  const res = await fetch(`/api/admin/${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store' })
  const data = await res.json().catch(() => ({ error: 'تعذر الاتصال بخدمة الإدارة' }))
  if (!res.ok) throw Object.assign(new Error(data.error || 'تعذر تنفيذ الطلب'), { status: res.status })
  return data
}
export default function AdminDashboard() {
  const [session, setSession] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [stats, setStats] = useState<Stat[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [days, setDays] = useState(7)
  const [limited, setLimited] = useState(false)
  const [unreadMessages, setUnreadMessages] = useState(0)
  const [unreadMessageIds, setUnreadMessageIds] = useState<Set<string>>(new Set())
  const [openMessageIds, setOpenMessageIds] = useState<Set<string>>(new Set())
  const [activeSection, setActiveSection] = useState<Section>('overview')
  const [filters, setFilters] = useState({ tool: '', days: 7 })
  const [reportVersion, setReportVersion] = useState(0)
  function syncLocation() {
    const params = new URLSearchParams(window.location.search)
    const section = sections.find(({ id }) => id === params.get('section'))?.id ?? 'overview'
    setActiveSection(section)
    if (section === 'free-tools') setFilters(readToolFilters(params))
    setError('')
    setNotice('')
  }
  useEffect(() => {
    syncLocation()
    window.addEventListener('popstate', syncLocation)
    return () => window.removeEventListener('popstate', syncLocation)
  }, [])
  function navigate(section: Section, tool = '', period = 7) {
    const url = new URL(window.location.href)
    if (section === 'free-tools') {
      url.search = new URL(toolReportHref(tool, period), url).search
    } else {
      if (activeSection === 'free-tools') {
        url.searchParams.delete('tool')
        url.searchParams.delete('days')
      }
      url.searchParams.set('section', section)
    }
    url.hash = ''
    if (url.href !== window.location.href) {
      if (section === 'free-tools' || activeSection === 'free-tools') window.history.pushState({}, '', url)
      else window.history.replaceState({}, '', url)
    }
    syncLocation()
    if (activeSection !== section || section !== 'free-tools') window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  function openToolNotification(slug: string) {
    // The inbox covers seven days, even if the previous report showed only today.
    navigate('free-tools', slug)
    if (activeSection === 'free-tools') window.scrollTo({ top: 0 })
    setReportVersion(version => version + 1)
  }
  const handleError = (e: Error & { status?: number }) => { setError(e.message); if (e.status === 401) setSession(null) }
  useEffect(() => { api('session').then(data => setSession(data.email)).catch(e => { if (e.status !== 401) setError(e.message) }).finally(() => setLoading(false)) }, [])
  useEffect(() => {
    if (!session) return
    let active = true
    Promise.all([api('stats'), api(`messages?days=${days}`)]).then(([s, m]) => { if (active) { setStats(s.stats); setMessages(m.messages); setLimited(m.limited) } }).catch(e => { if (active) handleError(e) })
    return () => { active = false }
  }, [session, days])
  useEffect(() => {
    if (!session) { setUnreadMessages(0); return }
    let active = true
    const refresh = () => api('notifications').then(data => {
      if (active) {
        const ids = new Set<string>(data.unreadMessageIds || [])
        setUnreadMessageIds(ids)
        setUnreadMessages(ids.size)
      }
    }).catch(() => {})
    refresh()
    const timer = window.setInterval(refresh, 12000)
    return () => { active = false; window.clearInterval(timer) }
  }, [session, activeSection])
  async function openMessage(message: Message) {
    const expanded = new Set(openMessageIds)
    const opening = !expanded.has(message.id)
    if (opening) expanded.add(message.id); else expanded.delete(message.id)
    setOpenMessageIds(expanded)
    if (opening && unreadMessageIds.has(message.id)) {
      setUnreadMessageIds(current => { const next = new Set(current); next.delete(message.id); return next })
      setUnreadMessages(count => Math.max(0, count - 1))
      try { await api('notifications', 'POST', { messageId: message.id }) }
      catch (e) { setError((e as Error).message); setUnreadMessageIds(current => new Set(current).add(message.id)); setUnreadMessages(count => count + 1) }
    }
  }
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError('')
    const data = new FormData(e.currentTarget)
    try { await api('login', 'POST', { email: data.get('email'), password: data.get('password') }); syncLocation(); setSession(String(data.get('email'))) } catch (e) { handleError(e as Error) } finally { setBusy(false) }
  }
  const input = 'w-full rounded-xl border border-slate-300 bg-white text-slate-900 p-3 focus:outline-none focus:ring-2 focus:ring-sky-500'
  const button = 'rounded-xl bg-sky-600 text-white px-5 py-3 font-bold disabled:opacity-50 hover:bg-sky-700'
  if (loading) return <CalmPreloader locale="ar" brand="daidar" fullScreen title="جارٍ تحميل لوحة الإدارة" subtitle="يتم تجهيز إحصائياتك وأدواتك…" />
  return <main dir="rtl" className="admin-workspace min-h-screen text-slate-900">
    <header className="admin-topbar"><div className="admin-topbar-inner"><a href="/admin" className="admin-brand"><img src="/logo.png" alt="دعيدر" /><span>دعيدر<span className="admin-brand-caption">مساحة الإدارة</span></span></a>{session && <nav aria-label="أقسام لوحة الإدارة" className="admin-nav">{sections.map(({ id, label, icon: Icon }) => <button key={id} type="button" data-tooltip={label} aria-label={label} aria-current={activeSection === id ? 'page' : undefined} onClick={() => navigate(id)} className={[activeSection === id ? 'active' : '',id==='crm'?'crm-nav-button':''].join(' ')}><Icon size={19} /><span className="admin-nav-label">{label}</span>{id === 'chat' && <ChatUnreadBadge className="admin-unread-badge"/>}{id === 'messages' && unreadMessages > 0 && <span className="admin-unread-badge" aria-label={`${unreadMessages} رسالة غير مقروءة`}>{unreadMessages > 99 ? '99+' : unreadMessages.toLocaleString('ar-EG')}</span>}</button>)}</nav>}<div className="admin-header-actions"><a href="/ar/hub/admin" className="admin-hub-link"><Blocks size={17} /><span>إدارة Hub</span></a><a href="/ar" target="_blank" rel="noreferrer" title="عرض الموقع" aria-label="عرض الموقع"><ExternalLink size={18} /></a>{session && <AdminNotifications onNavigate={navigate} />}{session && <FreeToolNotifications onOpen={openToolNotification} />}{session && <button title="تسجيل الخروج" aria-label="تسجيل الخروج" disabled={busy} onClick={async () => { setBusy(true); try { await api('logout', 'POST'); setSession(null); setActiveSection('overview'); setStats([]); setMessages([]) } catch (e) { handleError(e as Error) } finally { setBusy(false) } }}><LogOut size={18} /></button>}</div></div></header>
    <div className="admin-content max-w-6xl mx-auto">
      {error && <p role="alert" className="p-4 rounded-xl bg-red-50 text-red-700 mb-5">{error}</p>}
      {notice && <p role="status" className="p-4 rounded-xl bg-green-50 text-green-700 mb-5">{notice}</p>}
      {!session ? <form onSubmit={login} className="max-w-md mx-auto rounded-2xl bg-white border p-6 space-y-5"><h2 className="text-xl font-bold">تسجيل دخول الإدارة</h2><label className="block">البريد الإلكتروني<input className={input} name="email" type="email" dir="ltr" autoComplete="username" required /></label><label className="block">كلمة المرور<input className={input} name="password" type="password" autoComplete="current-password" required maxLength={256} /></label><button className={`${button} w-full`} disabled={busy}>{busy ? 'جارٍ تسجيل الدخول…' : 'دخول'}</button></form> : <>
        <section className="admin-welcome"><div><span className="admin-eyebrow"><Sparkles size={15} /> مساحة لكل تفاصيل شغلك</span><h1>{activeSection === 'overview' ? 'أهلًا بيك في دعيدر' : sections.find(s => s.id === activeSection)?.label}<span className="text-sky-300">.</span></h1><p>{activeSection === 'overview' ? 'نظرة على أداء موقعك، ومشاريعك، وفريقك. كل حاجة قدامك بوضوح.' : sections.find(s => s.id === activeSection)?.detail}</p><span className="admin-account"><ShieldCheck size={14} /><bdi>{session}</bdi></span></div><AdminClock /></section>
        <div hidden={activeSection !== 'overview'}>
        <div className="admin-section-heading"><div><span className="admin-eyebrow">الموقع بالأرقام</span><h2>إحصائيات الزيارات والبريد</h2></div><span className="admin-timezone">بتوقيت القاهرة</span></div>
        <section aria-label="الإحصائيات" className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">{stats.map(s => <div key={s.days} className="bg-white border rounded-2xl p-5"><h2 className="text-slate-500 font-bold">{s.days === 0 ? 'اليوم بتوقيت القاهرة' : `آخر ${s.days} يوم`}</h2><p className="text-3xl font-extrabold text-sky-600 mt-4">{s.visitors.toLocaleString('ar-EG')}</p><p className="text-sm text-slate-500">زائر فريد</p><p className="text-xl font-bold mt-4">{s.emails.toLocaleString('ar-EG')} <span className="text-sm font-normal">إيميل مُرسل</span></p></div>)}</section>
        <p className="text-sm text-slate-500 mb-8">الإحصائيات تبدأ من تفعيل النظام. الزائر الفريد يُحسب لكل متصفح؛ تغيير الجهاز أو حذف بيانات المتصفح قد يحسبه مرة أخرى. الإيميل المُرسل يعني قبول خدمة البريد للإرسال، وليس تأكيد وصوله.</p>
        <div className="admin-section-heading"><h2>ابدأ من هنا</h2><span className="text-sm text-slate-500">اختصارات للشغل اليومي</span></div><div className="admin-shortcuts">{sections.filter(s => s.id !== 'overview').map(({ id, label, icon: Icon, detail }) => <button key={id} onClick={() => navigate(id)}><span className={`admin-shortcut-icon ${id}`}><Icon size={24} /></span><span><strong>{label}</strong><small>{detail}</small></span><ArrowUpLeft size={19} /></button>)}</div>
        <AdminReviewLinkBanner onOpenReviews={() => navigate('reviews')} />
        <div className="admin-overview-note"><ShieldCheck size={20} /><div><strong>مساحة خاصة لإدارة شغلك</strong><p>حسابات الموظفين منفصلة عن الإدارة، وكل موظف يشوف سجله وطلباته فقط.</p></div><a href="/employee" target="_blank" rel="noreferrer">صفحة الموظفين <ExternalLink size={14} /></a></div>
        </div>
        <div hidden={activeSection !== 'employees'}><div className="admin-local-nav"><a href="#employee-accounts"><Users size={16} /> الحسابات</a><a href="#employee-report"><LayoutDashboard size={16} /> تقرير الحضور</a><a href="#employee-requests"><Mail size={16} /> الإجازات والاستئذان</a></div><EmployeesManager onUnauthorized={() => setSession(null)} /></div>
        {activeSection === 'projects' && <ProjectsManager onUnauthorized={() => setSession(null)} />}
        <div hidden={activeSection !== 'messages'}>
        <section className="bg-white border rounded-2xl p-5 sm:p-7"><div className="flex flex-wrap gap-4 justify-between items-center mb-5"><h2 className="text-xl font-bold">طلبات العملاء والإيميلات</h2><label>الفترة<select className={`${input} mt-1`} value={days} onChange={e => setDays(Number(e.target.value))}><option value={1}>آخر ٢٤ ساعة</option><option value={7}>آخر أسبوع</option><option value={30}>آخر شهر (٣٠ يوم)</option><option value={365}>آخر سنة (٣٦٥ يوم)</option></select></label></div>{limited && <p>تُعرض أحدث ٥٠٠ رسالة في هذه الفترة.</p>}{!messages.length && <p className="text-slate-500 py-6">لا توجد رسائل مسجلة في هذه الفترة.</p>}<div className="space-y-4">{messages.map(m => { const isOpen = openMessageIds.has(m.id); const isUnread = unreadMessageIds.has(m.id); return <article key={m.id} className={`border rounded-xl p-4 ${isUnread ? 'border-red-200 bg-red-50/30' : ''}`}><div className="flex flex-wrap gap-3 justify-between items-center"><div className="flex items-center gap-2"><h3 className="font-bold">{m.name} — {m.service}</h3>{isUnread && <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white">جديد</span>}</div><div className="flex items-center gap-3"><span className="text-sm">{m.status === 'sent' ? 'تم الإرسال' : m.status === 'failed' ? 'فشل الإرسال' : 'قيد الإرسال'} · {new Date(m.created_at).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' })}</span><button type="button" className="text-sky-700 font-bold" aria-expanded={isOpen} onClick={() => void openMessage(m)}>{isOpen ? 'إغلاق الرسالة' : 'فتح الرسالة'}</button></div></div>{isOpen && <><p className="mt-2"><a href={`mailto:${m.email}`}>{m.email}</a> · <span dir="ltr">{m.phone}</span></p><p className="whitespace-pre-wrap break-words text-slate-600 mt-3">{m.description}</p></>}</article> })}</div></section>
        </div>
        <div hidden={activeSection !== 'hub'}><HubAdminManager /></div>
        {activeSection === 'chat' && <StaffChat/>}
        {activeSection === 'passwords' && <PasswordVault />}
        {activeSection === 'crm' && <CrmManager scope="admin"/>}
        {activeSection === 'free-tools' && <FreeToolReport key={reportVersion} selected={filters.tool} days={filters.days}
          onSelect={(slug, period) => navigate('free-tools', slug, period)} />}
        {activeSection === 'articles' && <ArticleEditorManager scope="admin" onUnauthorized={() => setSession(null)} />}
        {activeSection === 'reviews' && <ReviewsManager onUnauthorized={() => setSession(null)} />}
        {activeSection === 'seo' && <SeoCenterManager onUnauthorized={() => setSession(null)} onOpenArticles={() => navigate('articles')} />}
        <div hidden={activeSection !== 'tracking'}><ProjectTracker /></div><div hidden={activeSection !== 'databases'}><D1UsageDashboard /></div>
        <footer className="admin-footer"><span>دعيدر للحلول البرمجية</span><span>لوحة الإدارة · كل التفاصيل في مكان واحد</span></footer>
      </>}
    </div>
  </main>
}
