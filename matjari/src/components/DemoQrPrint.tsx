import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function DemoQrPrint({ isArabic }: { isArabic: boolean }) {
  const [image, setImage] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const url = location.origin + (isArabic ? '/ar' : '/en') + '/hub/stores?view=demo';

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, { width: 640, margin: 4 })
      .then(value => { if (active) setImage(value); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [url]);

  return <main dir={isArabic ? 'rtl' : 'ltr'} className="mx-auto grid min-h-screen max-w-xl content-center justify-items-center gap-6 bg-white p-8 text-center text-slate-950">
    <h1 className="text-2xl font-black">{isArabic ? 'متجر سِمت التجريبي' : 'SIMT Demo Store'}</h1>
    {image && <img src={image} width={260} height={260} alt={isArabic ? 'رمز متجر سِمت التجريبي' : 'SIMT demo store QR code'} onLoad={() => setLoaded(true)} />}
    {failed && <p role="alert">{isArabic ? 'تعذر إنشاء رمز QR' : 'Could not generate the QR code'}</p>}
    <a dir="ltr" href={url} className="break-all font-mono text-sm underline">{url}</a>
    <button disabled={!loaded} className="rounded-xl bg-sky-700 px-6 py-3 font-bold text-white print:hidden" type="button" onClick={() => window.print()}>
      {isArabic ? 'طباعة رمز QR' : 'Print QR code'}
    </button>
    <style>{'@media print { body { background: white !important; } }'}</style>
  </main>;
}
