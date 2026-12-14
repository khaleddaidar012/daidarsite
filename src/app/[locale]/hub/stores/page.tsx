import Script from 'next/script'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const PWA_BOOTSTRAP_SCRIPT = `(function(){try{var w=window;w.__MATJARI_DEFERRED_PROMPT__=w.__MATJARI_DEFERRED_PROMPT__||null;w.__MATJARI_APP_INSTALLED__=false;var ref=document.referrer||'';w.__MATJARI_INITIAL_REFERRER__=ref;if(ref&&/^android-app:\\/\\//i.test(ref)){try{sessionStorage.setItem('matjari:inapp-referrer',ref);}catch(e){}}w.addEventListener('beforeinstallprompt',function(e){e.preventDefault();w.__MATJARI_DEFERRED_PROMPT__=e;try{w.dispatchEvent(new CustomEvent('matjari:deferred-prompt'));}catch(err){}});w.addEventListener('appinstalled',function(){w.__MATJARI_DEFERRED_PROMPT__=null;w.__MATJARI_APP_INSTALLED__=true;});var qs=new URLSearchParams(w.location.search);var sid=(qs.get('store_id')||'').trim();if(qs.get('view')==='storefront'&&sid){var lang=w.location.pathname.indexOf('/en/')===0?'en':'ar';var link=document.querySelector('link[rel="manifest"]');if(link){link.setAttribute('href','/api/store/manifest?store_id='+encodeURIComponent(sid)+'&lang='+lang);}}}catch(e){}})();`

export default function MatjariHubPage() {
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
      <link rel="stylesheet" href={`/matjari/assets/matjari.css?v=${assetVersion}`} />
      <div id="root" className="min-h-[70vh] w-full" />
      {entry && <Script src={`/matjari/${entry}`} strategy="afterInteractive" type="module" />}
    </>
  )
}
