'use client'

import { useEffect, useRef } from 'react'
import s from './folders.module.css'

export function FolderDialog({ title, trigger, dismiss, children }: {
  title: string; trigger: HTMLButtonElement; dismiss: () => void; children: React.ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    const main = dialog.closest<HTMLElement>('[data-daidar-main]') ?? document.documentElement
    const previous = main.style.overflow
    main.style.overflow = 'hidden'
    dialog.showModal()
    return () => {
      dialog.close()
      main.style.overflow = previous
      if (trigger.isConnected) trigger.focus({ preventScroll: true })
    }
  }, [trigger])

  return <dialog ref={ref} className={s.dialog} aria-label={title}
    onKeyDown={event => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.stopPropagation()
        event.preventDefault()
      }
    }}
    onCancel={event => { event.preventDefault(); dismiss() }}
    onClick={event => { if (event.target === event.currentTarget) dismiss() }}>
    <div className={s.surface}>{children}</div>
  </dialog>
}
