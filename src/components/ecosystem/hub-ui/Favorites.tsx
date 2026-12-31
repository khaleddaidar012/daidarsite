'use client'

import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, GripVertical, Minus, Plus, SlidersHorizontal, Star, X } from 'lucide-react'
import type { HubServiceKey } from '../../../../shared/hub-service-registry'
import { HubAppIcon } from './HubControls'
import type { FavoritesController } from './useFavorites'
import { FolderDialog } from './FolderDialog'
import s from './favorites.module.css'
import ui from './hub.module.css'

type App = { id: HubServiceKey; label: string; href: string }

export function FavoriteNotice({ model, ar }: { model: FavoritesController; ar: boolean }) {
  const t = (a:string,e:string) => ar ? a : e
  if (model.busy) return <p role="status" className={s.message}>{t('جارٍ حفظ المفضلة…','Saving favorites…')}</p>
  if (!model.failure) return null
  return <p role="alert" className={s.message}>
    {{
      load:t('تعذّر تحميل المفضلة.','Could not load favorites.'),
      save:t('تعذّر الحفظ. رجعنا للترتيب السابق.','Save failed. Your previous favorites have been restored.'),
      conflict:t('تغيّرت المفضلة على جهاز آخر. عرضنا أحدث ترتيب.','Favorites changed on another device. Showing the latest order.'),
      access:t('تغيّرت صلاحيات الحساب.','Your access has changed.'),
    }[model.failure]}
    {(model.failure === 'load' || (model.failure === 'access' && !model.ready)) && <button type="button" onClick={model.retry}>{t('إعادة المحاولة','Retry')}</button>}
  </p>
}

export function FavoriteStar({ app, ar, model, pinned, onToggle }: {
  app: App; ar: boolean; model: FavoritesController; pinned: boolean; onToggle: () => void
}) {
  const verb = pinned ? (ar ? 'إزالة من المفضلة' : 'Unpin') : (ar ? 'تثبيت في المفضلة' : 'Pin')
  return <button type="button" className={s.star} data-pin={app.id} aria-pressed={pinned}
    aria-label={verb + ' ' + app.label} title={verb} disabled={model.busy || !model.ready} onClick={onToggle}>
    <Star size={17} aria-hidden fill={pinned ? 'currentColor' : 'none'}/>
  </button>
}

export function Favorites({ ar, apps, pinned, model, toggle, counts }: {
  ar: boolean; apps: App[]; pinned: App[]; model: FavoritesController
  toggle: (key: HubServiceKey) => void; counts: Partial<Record<HubServiceKey,number>>
}) {
  const t = (a:string,e:string) => ar ? a : e
  const [editing,setEditing] = useState(false)
  const [picker,setPicker] = useState<HTMLButtonElement | null>(null)
  const [target,setTarget] = useState<HubServiceKey>()
  const list = useRef<HTMLDivElement>(null)
  const ids = pinned.map(app => app.id)
  const Prev = ar ? ArrowRight : ArrowLeft
  const Next = ar ? ArrowLeft : ArrowRight
  const add = t('إضافة تطبيق','Add app')
  function move(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || to >= ids.length) return
    const order = [...ids]
    const [key] = order.splice(from,1)
    order.splice(to,0,key)
    void model.save(order)
  }
  function destination(event: React.PointerEvent) {
    const tile = document.elementFromPoint(event.clientX,event.clientY)?.closest<HTMLElement>('[data-favorite-id]')
    return tile && list.current?.contains(tile) ? tile.dataset.favoriteId as HubServiceKey : undefined
  }
  return <section aria-labelledby="hub-pins-title" className={s.favorites} data-favorites=""
    data-ready={model.ready} aria-busy={model.busy}>
    <div className={s.heading}>
      <h2 id="hub-pins-title">{t('تطبيقاتي المفضلة','My favorites')}</h2>
      {!!pinned.length && <button type="button" className={ui.secondary} aria-pressed={editing}
        onClick={()=>setEditing(!editing)} disabled={!model.ready || model.busy}>
        {editing ? <Check size={16}/> : <SlidersHorizontal size={16}/>}
        {editing ? t('تم','Done') : t('ترتيب المفضلة','Reorder')}
      </button>}
    </div>
    {editing && !!pinned.length && <p className={s.help}>{t('اسحب من المقبض أو استخدم السهمين لتغيير الترتيب. تُحفظ التغييرات تلقائيًا.','Drag the grip or use the arrows to reorder. Changes save automatically.')}</p>}
    <div ref={list} className={ui.panel + ' ' + s.list} data-edit={editing}>
      {pinned.map((app,index) => {
        const name = app.label.split(' (')[0]
        const count = counts[app.id]
        return <div key={app.id} className={s.item} data-favorite-id={app.id} data-target={target === app.id}>
          <a href={app.href} className={s.launch} draggable={false}>
            <span className={s.icon}><HubAppIcon app={app.id} favorite/>
              {!!count && <bdi className={s.count}>{count}</bdi>}
            </span>
            <strong>{name}</strong>
          </a>
          {editing && <>
            <button className={s.remove} type="button" disabled={model.busy}
              aria-label={t('إزالة ','Remove ') + name} onClick={()=>{toggle(app.id); if (ids.length === 1) setEditing(false)}}>
              <Minus size={15}/>
            </button>
            <div className={s.moves}>
              <button type="button" data-move="earlier" aria-label={t('تقديم ','Move earlier ') + name}
                disabled={!index || model.busy} onClick={()=>move(index,index-1)}><Prev size={17}/></button>
              <span className={s.handle} data-grip="" aria-hidden="true"
                onPointerDown={e=>{
                  if (model.busy || e.button !== 0 || !e.isPrimary) return
                  e.currentTarget.setPointerCapture(e.pointerId)
                  setTarget(app.id)
                }}
                onPointerMove={e=>{ if (e.currentTarget.hasPointerCapture(e.pointerId)) setTarget(destination(e)) }}
                onPointerUp={e=>{
                  if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
                  const end = destination(e)
                  setTarget(undefined)
                  if (end) move(index,ids.indexOf(end))
                }}
                onLostPointerCapture={()=>setTarget(undefined)}>
                <GripVertical size={19}/>
              </span>
              <button type="button" data-move="later" aria-label={t('تأخير ','Move later ') + name}
                disabled={index === ids.length-1 || model.busy} onClick={()=>move(index,index+1)}><Next size={17}/></button>
            </div>
          </>}
        </div>
      })}
      <button type="button" className={s.launch} data-add-favorite="" aria-haspopup="dialog"
        disabled={!model.ready || model.busy} onClick={e=>setPicker(e.currentTarget)}>
        <span className={s.add}><Plus size={20}/></span><strong>{add}</strong>
      </button>
    </div>
    <FavoriteNotice ar={ar} model={model}/>
    {picker && <FolderDialog title={add} trigger={picker} dismiss={()=>setPicker(null)}>
      <div className={s.heading}>
        <h3>{t('اختار تطبيقاتك المفضلة','Choose your favorite apps')}</h3>
        <button type="button" className={ui.secondary} aria-label={t('إغلاق','Close')} onClick={()=>setPicker(null)}><X size={17}/></button>
      </div>
      <FavoriteNotice ar={ar} model={model}/>
      <div className={s.picker}>
        {apps.map(app => <button key={app.id} type="button" data-choice={app.id}
          disabled={model.busy} aria-pressed={ids.includes(app.id)} onClick={()=>toggle(app.id)}>
          <HubAppIcon app={app.id}/>{app.label.split(' (')[0]}
          {ids.includes(app.id) ? <Check size={18}/> : <Plus size={18}/>}
        </button>)}
      </div>
    </FolderDialog>}
  </section>
}
