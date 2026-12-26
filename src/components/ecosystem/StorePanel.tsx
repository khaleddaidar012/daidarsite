'use client'
import {
  createContext,
  memo,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
} from 'react'
import { StoreOwnerDashboard } from '../../../matjari/src/components/StoreOwnerDashboard'
import { LanguageProvider } from '../../../matjari/src/context/LanguageContext'
import { ThemeContext } from '../../../matjari/src/context/ThemeContext'
import { api } from '../../../matjari/src/services/api'
import type { DaidarAppShellProps } from '../../../shared/DaidarAppShell'
import { useTheme } from '../providers/ThemeProvider'

type Props = {
  locale: 'ar' | 'en'
  storeId: string
  tab: string
  publish: (p: DaidarAppShellProps) => void
  fallback: string
}
const Bridge = createContext<Props['publish']>(() => {})
function Surface(props: DaidarAppShellProps) {
  const publish = useContext(Bridge)
  useLayoutEffect(() => {
    publish(props)
  }, [publish, props])
  return <>{props.children}</>
}
export default memo(function StorePanel({
  locale,
  storeId,
  tab,
  publish,
  fallback,
}: Props) {
  const [session, setSession] =
    useState<Awaited<ReturnType<typeof api.session>>>()
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'
  useEffect(() => {
    let alive = true
    api
      .session()
      .then((s) => {
        if (alive)
          setSession(
            s?.store?.id === storeId && s.user.role === 'merchant' ? s : null,
          )
      })
      .catch(() => {
        if (alive) setSession(null)
      })
    return () => {
      alive = false
    }
  }, [storeId])
  if (session === undefined)
    return (
      <div role="status" className="h-1 animate-pulse rounded bg-cyan-500" />
    )
  if (!session)
    return (
      <a
        href={fallback}
        className="inline-flex rounded-xl bg-cyan-400 px-5 py-3 font-bold text-slate-950"
      >
        {locale === 'ar'
          ? 'متابعة الدخول إلى متجري'
          : 'Continue to store sign-in'}
      </a>
    )
  return (
    <ThemeContext.Provider
      value={{
        theme: isDark ? 'dark' : 'light',
        isDark,
        toggleTheme,
        setTheme: (mode) => {
          if (mode !== theme) toggleTheme()
        },
      }}
    >
      <LanguageProvider initialLanguage={locale}>
        <Bridge.Provider value={publish}>
          <StoreOwnerDashboard
            shell={Surface}
            user={session.user}
            initialStore={session.store}
            subscription={session.subscription}
            initialTab={
              tab as React.ComponentProps<
                typeof StoreOwnerDashboard
              >['initialTab']
            }
            onLogout={() =>
              void api
                .logout()
                .then(() => location.assign('/' + locale + '/hub/login'))
            }
            onPreviewStore={(id) =>
              window.open(
                '/' +
                  locale +
                  '/hub/stores?view=storefront&preview=1&store_id=' +
                  encodeURIComponent(id),
                '_blank',
                'noopener',
              )
            }
          />
        </Bridge.Provider>
      </LanguageProvider>
    </ThemeContext.Provider>
  )
})
