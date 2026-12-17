import type { Metadata } from 'next'
import Script from 'next/script'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { Locale } from '@/types'
import { buildAlternates, buildMatjariSoftwareJsonLd } from '@/lib/seo'
import { CalmPreloader } from '@/components/ui/CalmPreloader'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const isArabic = locale === 'ar'
  return {
    title: isArabic
      ? 'متجري — أنشئ متجرك الإلكتروني الاحترافي خلال دقائق'
      : 'Matjari — Launch Your Online Store in Minutes',
    description: isArabic
      ? 'منصة متجري من دعيدر لإنشاء متجر إلكتروني متكامل في مصر مع 5 ثيمات احترافية، تجربة مجانية 14 يومًا، وإدارة طلبات ومنتجات سهلة بدون عمولة على المبيعات.'
      : 'Matjari by Daidar lets you launch a complete online store in Egypt with 5 storefront themes, a 14-day free trial, and zero sales commission.',
    alternates: buildAlternates(locale, '/hub/stores'),
  }
}

const PWA_BOOTSTRAP_SCRIPT = `(function(){try{var w=window;w.__MATJARI_DEFERRED_PROMPT__=w.__MATJARI_DEFERRED_PROMPT__||null;w.__MATJARI_APP_INSTALLED__=false;var ref=document.referrer||'';w.__MATJARI_INITIAL_REFERRER__=ref;if(ref&&/^android-app:\\/\\//i.test(ref)){try{sessionStorage.setItem('matjari:inapp-referrer',ref);}catch(e){}}w.addEventListener('beforeinstallprompt',function(e){e.preventDefault();w.__MATJARI_DEFERRED_PROMPT__=e;try{w.dispatchEvent(new CustomEvent('matjari:deferred-prompt'));}catch(err){}});w.addEventListener('appinstalled',function(){w.__MATJARI_DEFERRED_PROMPT__=null;w.__MATJARI_APP_INSTALLED__=true;});var qs=new URLSearchParams(w.location.search);var sid=(qs.get('store_id')||'').trim();if(qs.get('view')==='storefront'&&sid){var lang=w.location.pathname.indexOf('/en/')===0?'en':'ar';var link=document.querySelector('link[rel="manifest"]');if(link){link.setAttribute('href','/api/store/manifest?store_id='+encodeURIComponent(sid)+'&lang='+lang);}}}catch(e){}})();`

export default async function MatjariHubPage({ params }: Props) {
  const { locale: rawLocale } = await params
  const locale = (rawLocale === 'en' ? 'en' : 'ar') as Locale
  const jsonLd = buildMatjariSoftwareJsonLd(locale)
  const assetVersion = process.env.MATJARI_ASSET_VERSION || 'local'
  let entry = process.env.MATJARI_ENTRY_ASSET
  if (!entry) {
    try {
      const html = readFileSync(path.join(process.cwd(), 'public/matjari/index.html'), 'utf8')
      entry = html.match(/src="\/matjari\/(assets\/matjari-[\w-]+\.js)"/)?.[1]
    } catch {}
  }
  return (
    <>
      <link rel="manifest" href="/matjari.webmanifest" data-matjari-manifest="true" />
      <link rel="apple-touch-icon" href="/matjari/icons/apple-touch-icon.png" data-matjari-touch-icon="true" />
      <meta name="theme-color" content="#0084d6" data-matjari-theme-color="true" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      <script dangerouslySetInnerHTML={{ __html: PWA_BOOTSTRAP_SCRIPT }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <link rel="stylesheet" href={`/matjari/assets/matjari.css?v=${assetVersion}`} />
      {entry && <link rel="modulepreload" href={`/matjari/${entry}`} />}
      <div id="root" className="min-h-[70vh] w-full">
        <CalmPreloader
          locale={locale}
          brand="matjari"
          title={locale === 'en' ? 'Preparing Matjari' : 'جارٍ تجهيز منصة متجري'}
          subtitle={locale === 'en' ? 'Loading your storefront experience…' : 'لحظات بسيطة وتكون جاهزًا…'}
        />
        <main className="sr-only">
          {locale === 'en' ? (
            <>
              <h1 className="text-3xl font-extrabold tracking-tight">
                Matjari by Daidar — Launch Your Online Store in Egypt
              </h1>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                Create a fast, mobile-ready online store in minutes with 5 professional storefront themes, a 14-day free trial, product and order management, and zero sales commission. Paid plans start from 200 EGP/month.
              </p>
              <ul className="mt-6 list-disc space-y-2 ps-5 text-sm text-slate-700">
                <li>Five responsive Arabic &amp; English storefront themes tailored for retail businesses.</li>
                <li>Instant store creation with an automatic 14-day free trial to test products and orders.</li>
                <li>Direct order management, custom short links, and optional custom domain linking.</li>
              </ul>
              <div className="mt-8 flex flex-wrap gap-4 text-sm font-semibold">
                <a href="/en/services/ecommerce-stores" className="text-sky-700 underline">
                  Compare Matjari vs Custom E-Commerce
                </a>
                <a href="/en/hub" className="text-sky-700 underline">
                  Explore Daidar Hub
                </a>
              </div>
            </>
          ) : (
            <>
              <h1 className="text-3xl font-extrabold tracking-tight">
                متجري من دعيدر — أنشئ متجرك الإلكتروني الاحترافي في مصر خلال دقائق
              </h1>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                ابدأ بيع منتجاتك أونلاين بمتجر إلكتروني سريع ومتجاوب مع الموبايل يضم 5 ثيمات احترافية، وتجربة مجانية لمدة 14 يومًا، ولوحة سهلة لإدارة المنتجات والطلبات بدون عمولة على المبيعات وبباقات تبدأ من 200 جنيه شهريًا.
              </p>
              <ul className="mt-6 list-disc space-y-2 ps-5 text-sm text-slate-700">
                <li>خمسة ثيمات احترافية متجاوبة للعرض على الموبايل والكمبيوتر باللغتين العربية والإنجليزية.</li>
                <li>إنشاء فوري للمتجر مع تجربة مجانية 14 يومًا لتجربة إضافة المنتجات واستقبال الطلبات.</li>
                <li>إدارة الطلبات ورابط مختصر للمتجر وإمكانية ربط دومين خاص لمتجرك.</li>
              </ul>
              <div className="mt-8 flex flex-wrap gap-4 text-sm font-semibold">
                <a href="/ar/services/ecommerce-stores" className="text-sky-700 underline">
                  تعرّف على خدمة إنشاء المتاجر الإلكترونية
                </a>
                <a href="/ar/hub" className="text-sky-700 underline">
                  تصفّح دعيدر هب
                </a>
              </div>
            </>
          )}
        </main>
      </div>
      {entry && <Script src={`/matjari/${entry}`} strategy="afterInteractive" type="module" />}
    </>
  )
}
