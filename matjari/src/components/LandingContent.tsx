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
  const basic = STORE_PLANS.basic;
  const benefitLines = [
    text(basic.themeLimit + ' تصميمات احترافية جاهزة', basic.themeLimit + ' ready storefront themes'),
    text('إدارة المنتجات والطلبات من لوحة واحدة', 'Manage products and orders in one place'),
    text('رابط قصير وQR لمشاركة متجرك', 'A short link and QR code for sharing'),
  ];
  return (
    <section className="ml-wrap ml-section" id="pricing">
      <SectionTitle kicker={text('الأسعار', 'Pricing')}>{text('باقات واضحة وبدون عمولة على الطلبات', 'Clear pricing with no order commission')}</SectionTitle>
      <div className="ml-price-grid">
        <article className="ml-plan">
          <div>
            <span className="ml-eyebrow">{text('الباقة الأساسية', 'Basic plan')}</span>
            <h3><StoreIcon size={23} aria-hidden="true" />{text('متجر إلكتروني متكامل', 'A complete online store')}</h3>
            <ul className="ml-check-list">
              {benefitLines.map(line => <li key={line}><Check size={16} aria-hidden="true" /><span>{line}</span></li>)}
            </ul>
          </div>
          <div className="ml-plan-price">
            <p><strong>{basic.monthlyPrice}</strong> {text('ج.م', basic.currency)}</p>
            <span>{text('شهريًا', 'per month')}</span>
            <button type="button" className="ml-button ml-button-quiet" onClick={onStart}>
              {signedIn ? text('افتح مساحة متجري', 'Open workspace') : text('ابدأ مجانًا', 'Start free')}
            </button>
          </div>
        </article>
        <aside className="ml-support">
          <h3><span className="ml-icon-round"><Headphones size={22} aria-hidden="true" /></span>{text('الدعم والباقات الأعلى', 'Support and more plans')}</h3>
          <p>{text('تواصل مع دعم دعيدر على واتساب لو محتاج مساعدة تختار الباقة.', 'Message Daidar support on WhatsApp for help choosing a plan.')}</p>
          <ul className="ml-check-list">
            <li><Check size={16} aria-hidden="true" />{text('الفضية', 'Silver')} <bdi>{STORE_PLANS.silver.monthlyPrice} {text('ج.م', 'EGP')}</bdi> {text('شهريًا', '/ month')}</li>
            <li><Check size={16} aria-hidden="true" />{text('الذهبية', 'Gold')} <bdi>{STORE_PLANS.gold.monthlyPrice} {text('ج.م', 'EGP')}</bdi> {text('شهريًا', '/ month')}</li>
          </ul>
          <a className="ml-support-link" href={buildDaidarSupportWhatsAppUrl(text('مرحبًا، أريد الاستفسار عن باقات متجري.', 'Hello, I would like help with Matjari plans.'))} target="_blank" rel="noreferrer">
            <MessageCircle size={16} aria-hidden="true" />{text('تواصل مع الدعم', 'Contact support')}
          </a>
        </aside>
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

export function LandingProof({ text }: { text: Text }) {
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
    <h2 className="ml-proof-title">{text('خمسة تصميمات لمتجرك','Five designs for your store')}</h2>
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
