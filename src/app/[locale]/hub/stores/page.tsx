import type { Metadata } from 'next'
import Script from 'next/script'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { Locale } from '@/types'
import { buildAlternates, buildMatjariSoftwareJsonLd } from '@/lib/seo'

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
      <div id="root" className="min-h-[70vh] w-full" />
      {entry && <Script src={`/matjari/${entry}`} strategy="afterInteractive" type="module" />}
    </>
  )
}
