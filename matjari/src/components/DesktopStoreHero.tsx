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
    <section aria-labelledby="desktop-store-intro-title" className="px-3.5 pt-3 sm:px-6 lg:px-8 lg:pt-5 xl:px-10">
      <div className="relative isolate mx-auto grid max-w-[1360px] grid-cols-1 min-[360px]:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] sm:grid-cols-2 lg:min-h-[330px] items-center overflow-hidden rounded-[24px] bg-[#092e24] text-white shadow-sm [background-image:linear-gradient(120deg,#092e24_32%,#165440_72%,#247057)] rtl:[background-image:linear-gradient(240deg,#092e24_32%,#165440_72%,#247057)]">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_24%_80%,#c3e5cd35,transparent_55%)] rtl:bg-[radial-gradient(ellipse_at_24%_80%,#c3e5cd55,transparent_55%)]" />
        <div className="min-w-0 px-4 py-4 sm:py-6 sm:ps-7 lg:py-7 lg:ps-11 lg:pe-4 xl:ps-14">
          <h2 id="desktop-store-intro-title" className="max-w-[24ch] break-words text-xl font-black leading-[1.24] sm:text-3xl lg:text-[42px] tracking-tight xl:text-[44px]">
            {title}
          </h2>
          {description && <p className="mt-2 max-w-[54ch] line-clamp-3 whitespace-pre-line text-[13px] leading-6 md:line-clamp-none lg:text-sm lg:mt-4 lg:text-base lg:leading-8 text-emerald-50/90">{description}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2 lg:mt-6 lg:gap-3">
            <button type="button" onClick={onBrowse} className="inline-flex min-h-10 items-center gap-2 rounded-full lg:min-h-12 bg-[#d3f2e1] px-3.5 text-xs font-black lg:px-6 lg:text-sm text-[#0a3a2a] transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
              {isArabic ? 'تسوّق التشكيلة' : 'Shop the collection'}
              <ArrowLeft size={18} aria-hidden="true" className={isArabic ? undefined : 'rotate-180'} />
            </button>
            {whatsapp && (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-full lg:min-h-12 border border-white/30 px-3 text-xs font-bold lg:px-4 lg:text-sm hover:bg-white/10">
                <MessageCircle size={17} aria-hidden="true" />
                <span className="sr-only md:not-sr-only">{isArabic ? 'واتساب' : 'WhatsApp'}</span>
              </a>
            )}
            {phone && (
              <a href={'tel:' + phone.replace(/[^\d+]/g, '')} className="inline-flex min-h-10 items-center gap-2 rounded-full lg:min-h-12 border border-white/30 px-3 text-xs font-bold lg:px-4 lg:text-sm hover:bg-white/10">
                <Phone size={16} aria-hidden="true" />
                <span dir="ltr" className="sr-only md:not-sr-only">{displayPhone}</span>
              </a>
            )}
          </div>
        </div>
        <div className={image || logo ? 'relative flex min-h-0 items-center justify-center px-5 pb-4 min-[360px]:px-2 min-[360px]:pb-0 sm:h-full sm:p-5 lg:min-h-[330px] lg:px-8' : 'relative hidden sm:block'}>
          <div aria-hidden="true" className="pointer-events-none absolute aspect-square w-[70%] rounded-full border border-emerald-100/20 bg-gradient-to-br from-white/15 to-transparent" />
          {image ? (
            <img src={image.src} alt={image.alt} fetchPriority="high" onError={(event) => { event.currentTarget.hidden = true; }} className="relative h-auto max-h-[132px] sm:max-h-[225px] lg:max-h-[286px] w-auto max-w-[82%] rounded-2xl object-contain drop-shadow-xl" />
          ) : logo && (
            <img src={logo} alt="" className="relative h-16 w-16 rounded-2xl sm:h-24 sm:w-24 lg:h-32 lg:w-32 bg-white/10 object-contain p-2 shadow-xl" />
          )}
        </div>
      </div>
    </section>
  );
}
