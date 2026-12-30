'use client'

import { useState } from 'react'
import { CheckCircle2, Clock3, CreditCard, Link2, Moon, Settings, Sun } from 'lucide-react'
import { StatusBadge } from '../../../shared/DaidarPrimitives'
import { HUB_SERVICE_REGISTRY, type HubServiceKey } from '../../../shared/hub-service-registry'
import { HubAppIcon, HubCounter, HubSearch, HubSwitch, HubViewToggle } from '@/components/ecosystem/hub-ui/HubControls'
import { useTheme } from '@/components/providers/ThemeProvider'
import ui from '@/components/ecosystem/hub-ui/hub.module.css'
import styles from './gallery.module.css'

const groups = [
  ['التجارة والمبيعات', 'Commerce', ['d_store', 'd_flow', 'd_ship', 'd_pay']],
  ['العملاء والتشغيل', 'Customers & operations', ['d_crm', 'd_booking', 'd_inbox']],
  ['التسويق والنمو', 'Marketing & growth', ['d_marketing', 'd_social', 'd_ads', 'd_analytics']],
  ['الأدوات والمعرفة', 'Tools & learning', ['d_tools', 'd_academy', 'd_ai', 'd_community']],
] as const
const services = groups.flatMap(([, , keys]) => keys.map(key => HUB_SERVICE_REGISTRY.find(app => app.key === key)!))
const names: Partial<Record<HubServiceKey, string>> = {
  d_marketing: 'التسويق', d_social: 'المحتوى', d_inbox: 'المحادثات', d_academy: 'الأكاديمية', d_community: 'المجتمع',
}
const colors = ['081525', '0B2033', '08BCD4', '4DD8E8', 'F6F9FC']
const initial = { favorite: false, labels: true, grouped: false }

export default function Gallery() {
  const [ar, setAr] = useState(true)
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState(initial)
  const [saved, setSaved] = useState(initial)
  const changed = draft.favorite !== saved.favorite || draft.labels !== saved.labels || draft.grouped !== saved.grouped
  const { theme, toggleTheme } = useTheme()
  const t = (a: string, e: string) => ar ? a : e
  const filtered = services.filter(app => [app.labelAr, app.labelEn, names[app.key]].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const states = [
    [CheckCircle2, t('جاهزة للفتح', 'Ready'), t('فتح التطبيق', 'Open app')],
    [Settings, t('تحتاج إعدادًا', 'Setup needed'), t('إعداد الخدمة', 'Set up service')],
    [Link2, t('تحتاج ربطًا خارجيًا', 'Connection needed'), t('ربط الحساب', 'Connect account')],
    [Clock3, t('قريبًا', 'Coming soon'), t('أبلغني', 'Notify me')],
    [CreditCard, t('الاشتراك منتهي', 'Expired'), t('تجديد الاشتراك', 'Renew plan')],
  ] as const
  function icons(items: typeof services) {
    return <ul className={styles.grid}>
      {items.map(app => {
        const name = names[app.key] || app.labelAr.split(' (')[0]
        const en = app.labelEn.split(' (')[0]
        return <li key={app.key}>
          <HubAppIcon app={app.key} favorite={draft.favorite} />
          <strong>{ar ? name : en}</strong>
          {draft.labels && <bdi className={styles.muted}>{ar ? en : app.taglineEn}</bdi>}
        </li>
      })}
    </ul>
  }
  const Mode = theme === 'dark' ? Sun : Moon
  return <main className={ui.root + ' ' + styles.page} dir={ar ? 'rtl' : 'ltr'} lang={ar ? 'ar' : 'en'}>
    <div className={styles.wrap}>
      <header className={styles.row}>
        <div className={styles.brand}>
          <img src="/daidar-logo.png" width="40" height="40" alt="" />
          <div className={ui.heading}>{t('دعيدر هب', 'Daidar Hub')}<small>DAIDAR HUB</small></div>
        </div>
        <h1>{t('مكتبة الأيقونات وعناصر الواجهة', 'App icons and controls')}</h1>
        <div className={styles.tools}>
          <button className={ui.secondary} onClick={toggleTheme} aria-label={t('تغيير المظهر', 'Toggle theme')}><Mode size={18}/></button>
          <button className={ui.secondary} onClick={() => setAr(!ar)}>{t('English', 'عربي')}</button>
        </div>
      </header>
      <section className={ui.panel}>
        <div className={styles.row}>
          <h2>{t('أيقونات التطبيقات', 'App icons')}</h2>
          <span className={styles.muted} role="status">{filtered.length} {t('تطبيقًا', 'apps')}</span>
        </div>
        {!filtered.length ? <p className={styles.empty}>{t('لا توجد نتائج. جرّب اسم تطبيق آخر.', 'No matches. Try another name.')}</p>
          : !draft.grouped ? icons(filtered) : groups.map(([name, en, keys]) => {
            const items = filtered.filter(app => keys.some(key => key === app.key))
            return items.length ? <div key={en}><h3>{ar ? name : en}</h3>{icons(items)}</div> : null
          })}
      </section>
      <div className={styles.columns}>
        <section className={ui.panel}>
          <h2>{t('حالات الخدمة', 'Service states')}</h2>
          {states.map(([Icon, state, action]) => <div className={styles.line} key={state}>
            <span className={styles.tools}><Icon size={18} aria-hidden />{state}</span><strong>{action}</strong>
          </div>)}
        </section>
        <section className={ui.panel}>
          <h2>{t('الأزرار والتحكم', 'Controls')}</h2>
          <div className={styles.line}>
            <HubViewToggle ar={ar} grouped={draft.grouped} onChange={grouped => setDraft({ ...draft, grouped })} />
          </div>
          <div className={styles.line}>
            <div className={styles.tools}>
              <HubSwitch label={t('أيقونات المفضلة', 'Favorite style')} checked={draft.favorite} onChange={favorite => setDraft({ ...draft, favorite })} />
              {t('المفضلة', 'Favorites')}
            </div>
            <div className={styles.tools}>
              <HubSwitch label={t('عرض التفاصيل', 'Show details')} checked={draft.labels} onChange={labels => setDraft({ ...draft, labels })} />
              {t('التفاصيل', 'Details')}
            </div>
          </div>
          <div className={styles.row}>
            <StatusBadge withDot tone="success" label={t('اشتراك نشط', 'Active plan')} />
            <HubCounter count={3} />
          </div>
          <HubSearch label={t('ابحث عن تطبيق…', 'Search apps…')} value={query} onChange={setQuery} />
          <div className={styles.tools}>
            <button className={ui.action} onClick={() => setSaved(draft)}>{t('حفظ التغييرات', 'Save changes')}</button>
            <button className={ui.secondary} onClick={() => { setDraft(saved); setQuery('') }}>{t('إلغاء', 'Cancel')}</button>
          </div>
          <small role="status" className={styles.muted}>{!changed ? t('إعدادات للمعاينة فقط', 'Preview settings only') : t('تغييرات غير محفوظة', 'Unsaved changes')}</small>
        </section>
        <section className={ui.panel}>
          <h2>{t('الألوان والخطوط', 'Colors and typography')}</h2>
          <div className={styles.palette} dir="ltr">
            {colors.map(color => <span key={color}><i style={{ backgroundColor: '#' + color }} />{color}</span>)}
          </div>
          <div className={styles.line}><h2 lang="ar">دعيدر هب</h2><span className={styles.muted}>Alexandria</span></div>
          <div className={styles.row}><span lang="ar">كل أدوات شغلك في مكان واحد</span><span className={styles.muted}>IBM Plex Sans Arabic</span></div>
          <div className={styles.row}><bdi dir="ltr"><b>4,850</b></bdi><span className={styles.muted}>Inter</span></div>
        </section>
      </div>
    </div>
  </main>
}
