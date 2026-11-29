import Script from 'next/script'

export default function MatjariHubPage() {
  const assetVersion = process.env.MATJARI_ASSET_VERSION || 'local'
  return (
    <>
      <link rel="manifest" href="/matjari.webmanifest" data-matjari-manifest="true" />
      <link rel="apple-touch-icon" href="/matjari/icons/apple-touch-icon.png" data-matjari-touch-icon="true" />
      <meta name="theme-color" content="#0084d6" data-matjari-theme-color="true" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      <link rel="stylesheet" href={`/matjari/assets/matjari.css?v=${assetVersion}`} />
      <div id="root" className="min-h-[70vh] w-full" />
      <Script src={`/matjari/assets/matjari.js?v=${assetVersion}`} strategy="afterInteractive" type="module" />
    </>
  )
}
