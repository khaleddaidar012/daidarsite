import { useEffect, useState } from 'react';
import { STORE_THEMES } from '../../../shared/store-themes';
import type { ReactNode } from 'react';
import { Check, ChevronDown, Eye, Headphones, LayoutDashboard, MessageCircle, Monitor, Palette, QrCode, ShoppingBag, SlidersHorizontal, Store as StoreIcon, UserPlus } from 'lucide-react';
import { STORE_PLANS } from '../../lib/subscription-plans';
import { TRIAL_DURATION_DAYS } from '../../lib/store-status';
import { buildDaidarSupportWhatsAppUrl } from '../../../shared/whatsapp';

type Text = (ar: string, en: string) => string;

function SectionTitle({ kicker, children }: { kicker?: string; children: ReactNode }) {
  return (
    <div className="ml-section-title">
      {kicker && <span className="ml-eyebrow">{kicker}</span>}
      <h2>{children}</h2>
    </div>
  );
}

export function LandingFeatures({ text }: { text: Text }) {
  const quick = [
    [Monitor, text('على الموبايل والكمبيوتر', 'On phone and desktop')],
    [LayoutDashboard, text('لوحة تحكم بسيطة', 'Easy to manage')],
    [MessageCircle, text('التواصل عبر واتساب', 'WhatsApp contact')],
    [QrCode, text('رابط قصير + QR', 'Short link + QR')],
  ] as const;
  const features = [
    [ShoppingBag, text('متجر جاهز باحترافية', 'A storefront ready to sell'), text('اختار من خمس تصميمات جاهزة تناسب نشاطك.', 'Choose from five ready storefront themes.')],
    [SlidersHorizontal, text('إدارة سهلة ومنظمة', 'Organized store management'), text('عدّل المنتجات والأسعار وتابع الطلبات من لوحة واحدة.', 'Edit products and prices and track orders from one dashboard.')],
    [MessageCircle, text('استقبال الطلبات بسهولة', 'Easy order handling'), text('يتسجل الطلب في لوحة التحكم، ويقدر العميل يتواصل معك عبر واتساب.', 'Orders go to your dashboard, and customers can reach you on WhatsApp.')],
    [Monitor, text('يعمل على كل الأجهزة', 'Works across devices'), text('متجرك يفتح من الرابط على الموبايل والتابلت والكمبيوتر.', 'Customers can open your store link on a phone, tablet or computer.')],
  ] as const;
  return (
    <>
      <ul className="ml-wrap ml-highlights" aria-label={text('مميزات سريعة', 'Key benefits')}>
        {quick.map(([Icon, title]) => <li key={title}><Icon size={25} aria-hidden="true" /><span>{title}</span></li>)}
      </ul>
      <section className="ml-wrap ml-section" id="features">
        <SectionTitle kicker={text('مميزات متجرك من دعيدر', 'Matjari features')}>
          {text('كل ما تحتاجه للبيع أونلاين في مكان واحد', 'Everything you need to sell online in one place')}
        </SectionTitle>
        <div className="ml-feature-grid">
          {features.map(([Icon, title, description]) => (
            <article key={title} className="ml-content-card">
              <span className="ml-icon-round"><Icon size={24} aria-hidden="true" /></span>
              <h3>{title}</h3><p>{description}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

export function LandingPricing({ text, onStart, signedIn }: { text: Text; onStart: () => void; signedIn: boolean }) {
  const orderedPlans = [STORE_PLANS.basic, STORE_PLANS.silver, STORE_PLANS.gold] as const;

  return (
    <section className="ml-wrap ml-section" id="pricing">
      <SectionTitle kicker={text('الأسعار والباقات', 'Plans & Pricing')}>
        {text('باقات واضحة وبدون أي عمولة على مبيعاتك', 'Transparent plans with 0% commission on sales')}
      </SectionTitle>
      <p className="text-center text-sm text-slate-600 max-w-2xl mx-auto -mt-4 mb-6">
        {text(
          `ابدأ بتجربة مجانية لمدة ${TRIAL_DURATION_DAYS} يومًا بدون دفع مقدم أو تجديد تلقائي، واختر الباقة الأنسب لحجم متجرك.`,
          `Start with a ${TRIAL_DURATION_DAYS}-day free trial with no upfront payment or auto-renewal, then choose the plan that fits your store.`
        )}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {orderedPlans.map((plan) => {
          const isFeatured = plan.id === 'silver';
          const lines = [
            text(`حتى ${plan.activeProductLimit} منتج نشط`, `Up to ${plan.activeProductLimit} active products`),
            text(`${plan.themeLimit} تصميمات احترافية + PWA وQR`, `${plan.themeLimit} themes + PWA & QR code`),
            plan.nonOwnerStaffLimit > 0
              ? text(`${plan.nonOwnerStaffLimit} مقعد موظف بصلاحيات`, `${plan.nonOwnerStaffLimit} staff seat(s) with RBAC`)
              : text('إدارة كاملة لمالك المتجر', 'Full owner dashboard access'),
            ...(plan.csvImport ? [text('استيراد المنتجات من CSV', 'Bulk CSV product import')] : []),
            ...(plan.salesReports ? [text('تقارير المبيعات وتصدير الطلبات CSV', 'Sales reports & CSV order export')] : []),
            ...(plan.removeBranding ? [text('إخفاء علامة دعيدر من واجهة المشتري', 'Remove Daidar branding from storefront')] : []),
          ];

          return (
            <article
              key={plan.id}
              className={`rounded-2xl border p-6 flex flex-col justify-between gap-5 bg-white shadow-xs transition-shadow hover:shadow-md ${
                isFeatured ? 'border-[#08BCD4] ring-2 ring-[#08BCD4]/20' : 'border-slate-200'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#081525]">
                    <StoreIcon size={18} className="text-[#08BCD4]" aria-hidden="true" />
                    <span>
                      {text(
                        plan.id === 'basic'
                          ? 'الباقة الأساسية'
                          : plan.id === 'silver'
                          ? 'الباقة الفضية'
                          : 'الباقة الذهبية',
                        `${plan.nameEn} Plan`
                      )}
                    </span>
                  </span>
                  {isFeatured && (
                    <span className="rounded-full bg-cyan-50 border border-cyan-200 px-2.5 py-0.5 text-[11px] font-bold text-[#066C7F]">
                      {text('الأكثر اختيارًا', 'Most Popular')}
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-1.5">
                  <strong className="text-3xl font-extrabold text-[#081525]">{plan.monthlyPrice}</strong>
                  <span className="text-sm font-semibold text-slate-600">{text('ج.م / شهريًا', `${plan.currency} / mo`)}</span>
                </div>

                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 border-t border-slate-100 pt-4">
                  {lines.map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <Check size={16} className="text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={onStart}
                className={`w-full min-h-[44px] rounded-xl font-bold text-sm transition-colors cursor-pointer ${
                  isFeatured
                    ? 'bg-[#08BCD4] hover:bg-[#4DD8E8] text-[#081525]'
                    : 'bg-[#081525] hover:bg-[#102A40] text-white'
                }`}
              >
                {signedIn ? text('افتح مساحة متجري', 'Open workspace') : text('ابدأ مجانًا 14 يومًا', 'Start 14-day free trial')}
              </button>
            </article>
          );
        })}
      </div>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white border border-slate-200 text-[#066C7F] shrink-0">
            <Headphones size={20} aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-bold text-[#081525]">{text('تحتاج مساعدة في اختيار الباقة الأنسب؟', 'Need help choosing the right plan?')}</p>
            <p className="text-xs text-slate-600">{text('فريق دعيدر يجاوبك على واتساب ويساعدك في الإعداد.', 'Daidar support is ready on WhatsApp to help you get started.')}</p>
          </div>
        </div>
        <a
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white border border-slate-200 hover:border-[#08BCD4] px-4 text-xs font-bold text-[#081525]"
          href={buildDaidarSupportWhatsAppUrl(text('مرحبًا، أريد الاستفسار عن باقات متجري.', 'Hello, I would like help with Matjari plans.'))}
          target="_blank"
          rel="noreferrer"
        >
          <MessageCircle size={16} aria-hidden="true" />
          <span>{text('تواصل مع الدعم', 'Contact support')}</span>
        </a>
      </div>
    </section>
  );
}

export function LandingLaunchSteps({ text }: { text: Text }) {
  const steps = [
    [UserPlus, text('أنشئ حسابك', 'Create your account'), text('سجّل دخولك أو أنشئ حسابًا على دعيدر هب.', 'Sign in or create an account in Daidar Hub.')],
    [Palette, text('جهّز متجرك', 'Set up your store'), text('اختار التصميم وأضف بيانات المتجر وأول منتج.', 'Choose a theme and add your store details and first product.')],
    [StoreIcon, text('انشر وابدأ البيع', 'Publish and start selling'), text('انشر متجرك وشارك رابطه مع عملائك.', 'Publish your store and share its link with customers.')],
  ] as const;
  return (
    <section className="ml-wrap ml-section" id="launch">
      <SectionTitle>{text('٣ خطوات بسيطة لإطلاق متجرك', '3 steps to launch your store')}</SectionTitle>
      <ol className="ml-steps">
        {steps.map(([Icon, title, description], index) => (
          <li key={title} className="ml-content-card">
            <span aria-hidden="true" className="ml-step-number">{index + 1}</span>
            <span className="ml-icon-round"><Icon size={22} aria-hidden="true" /></span>
            <div><h3>{title}</h3><p>{description}</p></div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function LandingFaq({ text }: { text: Text }) {
  const basic = STORE_PLANS.basic;
  const faq = [
    [text('ماذا يشمل الاشتراك الأساسي؟', 'What is included in the Basic plan?'), text('بسعر ' + basic.monthlyPrice + ' ج.م شهريًا، تشمل الباقة إدارة المنتجات والطلبات، رابطًا قصيرًا وQR، و' + basic.themeLimit + ' تصميمات جاهزة.', 'At ' + basic.monthlyPrice + ' EGP per month, Basic includes product and order management, a short link and QR code, and ' + basic.themeLimit + ' storefront themes.')],
    [text('هل توجد عمولة على الطلبات؟', 'Does Matjari charge per order?'), text('منصة متجري لا تخصم نسبة من مبيعاتك. الدومين المخصص والإضافات اختيارية وتُسعّر بشكل منفصل.', 'Matjari takes no percentage of your sales. Custom domains and optional add-ons are priced separately.')],
    [text('هل يمكنني تغيير تصميم المتجر؟', 'Can I change my store theme?'), text('تقدر تبدّل بين ' + basic.themeLimit + ' تصميمات من إعدادات متجرك.', 'You can switch between ' + basic.themeLimit + ' themes in your store settings.')],
    [text('كيف تعمل التجربة المجانية؟', 'How does the free trial work?'), text('المتاجر المؤهلة تبدأ تجربة ' + TRIAL_DURATION_DAYS + ' يومًا بعد تجهيز أول منتج ونشر المتجر، من غير دفع مقدم أو تجديد تلقائي.', 'Eligible stores receive a ' + TRIAL_DURATION_DAYS + '-day trial when they publish with their first product, with no upfront payment or automatic renewal.')],
  ];
  return (
    <section className="ml-wrap ml-section" id="faq">
      <SectionTitle kicker={text('الأسئلة الشائعة', 'FAQs')}>{text('إجابات واضحة على أهم الأسئلة', 'Answers to common questions')}</SectionTitle>
      <div className="ml-faq">
        {faq.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}<ChevronDown size={18} aria-hidden="true" /></summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function LandingFinalCall({ text, signedIn, onStart, onDemo }: { text: Text; signedIn: boolean; onStart: () => void; onDemo?: () => void }) {
  return (
    <section className="ml-wrap ml-section ml-closing">
      <div className="ml-final">
        <div>
          <h2>{signedIn ? text('ارجع لمساحة متجرك', 'Back to your workspace') : text('ابدأ متجرك الآن مجانًا', 'Start your store free today')}</h2>
          <p>{text('جهّز منتجاتك وشارك متجرك برابط واحد.', 'Set up your products and share your store with one link.')}</p>
        </div>
        <div className="ml-final-actions">
          <button type="button" className="ml-button ml-button-light" onClick={onStart}><StoreIcon size={18} aria-hidden="true" />{signedIn ? text('اذهب إلى مساحة متجري', 'Open workspace') : text('ابدأ مجانًا', 'Start free')}</button>
          {onDemo && <button type="button" className="ml-button ml-button-ghost" onClick={onDemo}><Eye size={18} aria-hidden="true" />{text('شوف متجر تجريبي', 'See the demo store')}</button>}
        </div>
      </div>
    </section>
  );
}

interface Review { id:string; client_name:string; client_role:string; comment:string; rating:number }

export function LandingProof({ text, onDemo }: { text: Text; onDemo?: () => void }) {
  const [reviews,setReviews] = useState<Review[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    void fetch('/api/reviews',{signal:controller.signal})
      .then(response => response.ok ? response.json() : {reviews:[]})
      .then(data => {
        const results: Review[] = Array.isArray(data.reviews) ? data.reviews : [];
        setReviews(results.filter(review => /(?:متجري|matjari)/i.test(review.client_role+' '+review.comment)).slice(0,3));
      }).catch(() => {});
    return () => controller.abort();
  }, []);
  return <section className="ml-wrap ml-section" aria-label={text('تصميمات متجري','Matjari designs')}>
    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
      <h2 className="ml-proof-title m-0">{text('خمسة تصميمات احترافية لمتجرك','Five professional designs for your store')}</h2>
      {onDemo && (
        <button
          type="button"
          onClick={onDemo}
          className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border border-slate-200 bg-white hover:border-[#08BCD4] px-3.5 text-xs font-bold text-[#081525] cursor-pointer"
        >
          <Eye size={15} aria-hidden="true" />
          <span>{text('افتح معاينة حية لمتجر تجريبي', 'Open live demo storefront')}</span>
        </button>
      )}
    </div>
    <ul className="ml-theme-list">
      {STORE_THEMES.map(theme => <li key={theme.id}>
        <div className="ml-swatches" aria-hidden="true">{theme.swatches.map(color => <i key={color} style={{backgroundColor:color}} />)}</div>
        <strong>{text(theme.nameAr,theme.nameEn)}</strong>
        <p>{text(theme.taglineAr,theme.taglineEn)}</p>
      </li>)}
    </ul>
    {!!reviews.length && <>
      <h2 className="ml-proof-title">{text('آراء عملاء متجري','Matjari customer reviews')}</h2>
      <div className="ml-theme-list">
        {reviews.map(review => <figure key={review.id}>
          <blockquote>{review.comment}</blockquote>
          <figcaption>{review.client_name} · {review.rating}/5</figcaption>
        </figure>)}
      </div>
    </>}
  </section>;
}
