'use client'
import { useEffect, useState } from 'react'
import { Layers, CheckCircle2, ArrowUpRight } from 'lucide-react'

import { MonthlyPrice } from '../ecosystem/hub-ui/Welcome'
import type { HubOffer } from '../../../shared/dhub-plan'

type State = {
  services?: { key: string; route: string; label: string }[]
  hasStore?: boolean
  enabled?: boolean
  active?: boolean
  pending?: boolean
  until?: number
  checkout?: string
}
export default function Membership({ ar, offer, verifiedUntil }: { ar: boolean; offer?: HubOffer; verifiedUntil?: number | null }) {
  const t = (a: string, b: string) => (ar ? a : b)
  const [state, setState] = useState<State>({})
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState(false)
  async function check(pay = false) {
    setBusy(true)
    setError(false)
    try {
      const r = await fetch('/api/hub/membership?lang=' + (ar ? 'ar' : 'en'), {
        method: pay ? 'POST' : 'GET',
        cache: 'no-store',
      })
      if (!r.ok) throw Error()
      const next: State = await r.json()
      if (pay && next.checkout) {
        location.assign(next.checkout)
        return
      }
      setState(next)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    void check()
  }, [ar])
  // The account entitlement can also be a manual grant. Never prompt it to pay again.
  const entitled = !!verifiedUntil && verifiedUntil > Date.now()
  const active = state.active || entitled
  const until = state.active && state.until ? state.until : verifiedUntil
  return (
    <section className="rounded-2xl bg-gradient-to-bl from-sky-900 to-slate-950 p-6 text-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 font-bold text-cyan-200">
            <Layers size={18} />
            {t('حساب D_hub', 'D_hub account')}
          </div>
          <h2 className="mt-3 text-xl font-black">
            {t(
              'اشتراك واحد لكل خدمات هب',
              'One membership for all Hub services',
            )}
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-200">
            {t(
              'متجري وفلو وكل خدمات هب المتاحة لحسابك. يشمل متجرًا واحدًا وجهاز فلو واحدًا.',
              'Includes one store, one Flow device and all Hub services available to your account.',
            )}
          </p>
        </div>
        <div className="space-y-2">
          <strong className="block text-xl">
            <MonthlyPrice offer={offer} ar={ar}/>
          </strong>
          {active ? (
            <div className="flex items-center gap-2 text-emerald-200">
              <CheckCircle2 size={18} />
              {until ? t('فعّال حتى ', 'Active until ') + new Date(until).toLocaleDateString(ar ? 'ar-EG-u-nu-latn' : 'en-GB') : t('اشتراك نشط','Active membership')}
            </div>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => void check(!error && !!state.enabled)}
              className="flex items-center gap-2 rounded-xl bg-cyan-300 px-5 py-3 font-bold text-slate-950 hover:bg-cyan-200 disabled:opacity-60"
            >
              {busy
                ? t('جارٍ التحقق…', 'Checking…')
                : error || !state.enabled
                  ? t('إعادة التحقق', 'Check again')
                  : state.pending
                    ? t('متابعة الدفع', 'Resume payment')
                    : t('ادفع عبر Kashier', 'Pay via Kashier')}
              <ArrowUpRight size={17} />
            </button>
          )}
          <small className="block text-slate-200">
            {t(
              'تجديد يدوي بدون خصم تلقائي',
              'Manual renewal. No automatic charges.',
            )}
          </small>
        </div>
      </div>
      <div role="status" className="mt-2 text-sm text-amber-200">
        {error
          ? t(
              'تعذّر التحقق. راجع حالة الدفع قبل المحاولة مجددًا.',
              'Unable to verify. Check payment before retrying.',
            )
          : !busy && !active && !state.enabled
            ? t(
                'الدفع الإلكتروني غير متاح حاليًا.',
                'Online payment currently unavailable.',
              )
            : state.pending
              ? t('في انتظار تأكيد الدفع.', 'Waiting for payment confirmation.')
              : null}
      </div>
      {state.pending && (
        <button
          className="mt-2 underline"
          disabled={busy}
          onClick={() => void check()}
        >
          {t('تحديث حالة الدفع', 'Refresh payment status')}
        </button>
      )}
      {state.active && state.services && (
        <nav
          aria-label={t('الخدمات المشمولة', 'Included services')}
          className="mt-5 border-t border-white/20 pt-4"
        >
          {!state.hasStore && (
            <p className="mb-3 text-sm text-amber-100">
              {t(
                'أنشئ متجرك أو اربطه من متجري لفتح خدمات المتجر والحجوزات.',
                'Create or link your store to open store services and bookings.',
              )}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-4">
            {state.services.map((service) => (
              <a
                className="flex items-center justify-between gap-2 rounded-xl bg-white/10 p-3 text-sm font-bold hover:bg-white/20"
                key={service.key}
                href={service.route}
              >
                {service.label}
                <ArrowUpRight className="shrink-0 text-cyan-200" size={16} />
              </a>
            ))}
          </div>
        </nav>
      )}
      {active && (
        <a
          className="inline-block mt-3 font-bold text-cyan-200"
          href={'/' + (ar ? 'ar' : 'en') + '/hub/my-services'}
        >
          {t('فتح خدماتي', 'Open my services')}
        </a>
      )}
    </section>
  )
}
