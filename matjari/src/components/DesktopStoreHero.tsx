import { ArrowLeft, MessageCircle, Phone } from 'lucide-react';

interface DesktopStoreHeroProps {
  isArabic: boolean;
  title: string;
  description: string;
  image?: { src: string; alt: string };
  logo?: string;
  phone: string;
  displayPhone: string;
  whatsapp?: string | null;
  onBrowse: () => void;
}

export function DesktopStoreHero({
  isArabic, title, description, image, logo, phone, displayPhone, whatsapp, onBrowse,
}: DesktopStoreHeroProps) {
  return (
    <section aria-labelledby="desktop-store-intro-title" className="hidden px-8 pt-5 lg:block xl:px-10">
      <div className="relative isolate mx-auto grid min-h-[330px] max-w-[1360px] grid-cols-2 items-center overflow-hidden rounded-[24px] bg-[#092e24] text-white shadow-sm [background-image:linear-gradient(120deg,#092e24_32%,#165440_72%,#247057)] rtl:[background-image:linear-gradient(240deg,#092e24_32%,#165440_72%,#247057)]">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_24%_80%,#c3e5cd35,transparent_55%)] rtl:bg-[radial-gradient(ellipse_at_24%_80%,#c3e5cd55,transparent_55%)]" />
        <div className="min-w-0 py-7 ps-11 pe-4 xl:ps-14">
          <h2 id="desktop-store-intro-title" className="max-w-[24ch] break-words text-[42px] font-black leading-[1.24] tracking-tight xl:text-[44px]">
            {title}
          </h2>
          {description && <p className="mt-4 max-w-[54ch] whitespace-pre-line text-base leading-8 text-emerald-50/90">{description}</p>}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button type="button" onClick={onBrowse} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#d3f2e1] px-6 text-sm font-black text-[#0a3a2a] transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
              {isArabic ? 'تسوّق التشكيلة' : 'Shop the collection'}
              <ArrowLeft size={18} aria-hidden="true" className={isArabic ? undefined : 'rotate-180'} />
            </button>
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/30 px-4 text-sm font-bold hover:bg-white/10">
                <MessageCircle size={17} aria-hidden="true" />
                {isArabic ? 'واتساب' : 'WhatsApp'}
              </a>
            )}
            {phone && (
              <a href={'tel:' + phone.replace(/[^\d+]/g, '')} className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/30 px-4 text-sm font-bold hover:bg-white/10">
                <Phone size={16} aria-hidden="true" />
                <span dir="ltr">{displayPhone}</span>
              </a>
            )}
          </div>
        </div>
        <div className="relative flex h-full min-h-[330px] items-center justify-center px-8 py-5">
          <div aria-hidden="true" className="pointer-events-none absolute aspect-square w-[70%] rounded-full border border-emerald-100/20 bg-gradient-to-br from-white/15 to-transparent" />
          {image ? (
            <img src={image.src} alt={image.alt} fetchPriority="high" onError={(event) => { event.currentTarget.hidden = true; }} className="relative h-auto max-h-[286px] w-auto max-w-[82%] rounded-2xl object-contain drop-shadow-xl" />
          ) : logo && (
            <img src={logo} alt="" className="relative h-32 w-32 rounded-[26px] bg-white/10 object-contain p-2 shadow-xl" />
          )}
        </div>
      </div>
    </section>
  );
}
