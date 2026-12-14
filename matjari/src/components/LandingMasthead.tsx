import { STORE_PLANS } from '../../lib/subscription-plans';
import { ArrowLeft, ArrowRight, ChevronDown, Download, Eye, Globe, LogOut, Menu, Store as StoreIcon } from 'lucide-react';

type Translate = (ar: string, en: string) => string;

interface LandingHeaderProps {
  isArabic: boolean;
  signedIn: boolean;
  onStart: () => void;
  onWorkspace: () => void;
  onLanguage: () => void;
  onInstall?: () => void;
  onLogout?: () => void;
}

export function LandingHeader({ isArabic, signedIn, onStart, onWorkspace, onLanguage, onInstall, onLogout }: LandingHeaderProps) {
  const text: Translate = (ar, en) => isArabic ? ar : en;
  const links = [
    ['home', text('الرئيسية', 'Home')],
    ['features', text('المميزات', 'Features')],
    ['pricing', text('الأسعار', 'Pricing')],
    ['faq', text('الأسئلة الشائعة', 'FAQs')],
  ];
  return (
    <header className="ml-header">
      <div className="ml-wrap ml-header-row">
        <a className="ml-brand" href="#home" aria-label={text('دعيدر، الرئيسية', 'Daidar home')}>
          <img src={import.meta.env.BASE_URL + 'logo.png'} alt="" width="40" height="40" />
          <strong>{text('دعيدر', 'Daidar')}</strong>
        </a>
        <nav className="ml-nav" aria-label={text('أقسام صفحة متجري', 'Matjari page sections')}>
          {links.map(([id, label]) => <a key={id} href={'#' + id}>{label}</a>)}
        </nav>
        <div className="ml-header-actions">
          <button className="ml-button ml-button-ink ml-header-workspace" onClick={onWorkspace} type="button">
            <StoreIcon size={17} aria-hidden="true" />{text('مساحة متجري', 'My workspace')}
          </button>
          <button className="ml-button ml-button-quiet ml-language" onClick={onLanguage} type="button" aria-label={text('English', 'العربية')}>
            <Globe size={16} aria-hidden="true" /><span>{text('English', 'العربية')}</span>
          </button>
          <button className="ml-button ml-button-primary ml-header-start" onClick={onStart} type="button">
            {signedIn ? text('لوحة التحكم', 'Dashboard') : text('ابدأ مجانًا', 'Start free')}
          </button>
          <details className="ml-menu" onKeyDown={(event) => {
            if (event.key === 'Escape' && event.currentTarget.open) {
              event.currentTarget.open = false;
              event.currentTarget.querySelector('summary')?.focus();
            }
          }}>
            <summary className="ml-button ml-button-quiet" aria-label={text('فتح القائمة', 'Open menu')}>
              <Menu className="ml-menu-mobile" size={21} aria-hidden="true" />
              <ChevronDown className="ml-menu-desktop" size={18} aria-hidden="true" />
            </summary>
            <div className="ml-menu-panel" onClick={(event) => {
              if ((event.target as HTMLElement).closest('a, button')) {
                const panel = event.currentTarget.closest('details');
                if (panel) panel.open = false;
              }
            }}>
              {links.map(([id, label]) => <a key={id} href={'#' + id}>{label}</a>)}
              <button type="button" onClick={onWorkspace}><StoreIcon size={16} aria-hidden="true" />{text('مساحة متجري', 'My workspace')}</button>
              {onInstall && <button type="button" onClick={onInstall}><Download size={16} aria-hidden="true" />{text('تثبيت التطبيق', 'Install app')}</button>}
              {signedIn && onLogout && <button type="button" onClick={onLogout}><LogOut size={16} aria-hidden="true" />{text('تسجيل الخروج', 'Sign out')}</button>}
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

interface LandingHeroProps {
  isArabic: boolean;
  signedIn: boolean;
  trialDays: number;
  onStart: () => void;
  onDemo?: () => void;
}

export function LandingHero({ isArabic, signedIn, trialDays, onStart, onDemo }: LandingHeroProps) {
  const text: Translate = (ar, en) => isArabic ? ar : en;
  const Arrow = isArabic ? ArrowLeft : ArrowRight;
  const preview = import.meta.env.BASE_URL + 'landing/';
  const locale = isArabic ? 'ar' : 'en';
  return (
    <section className="ml-wrap ml-hero" aria-labelledby="matjari-page-title">
      <div className="ml-hero-copy">
        <p className="ml-eyebrow"><StoreIcon size={16} aria-hidden="true" />{text('منصة المتجر الإلكتروني من دعيدر', 'Daidar’s ecommerce platform')}</p>
        <h1 id="matjari-page-title">
          {text('ابدأ متجرك الإلكتروني', 'Start your online store')}<br />
          <mark>{text('مجانًا', 'for free')}</mark> {text('خلال دقائق', 'in minutes')}
        </h1>
        <p className="ml-hero-lead">{text('اعرض منتجاتك واستقبل الطلبات من الموبايل والكمبيوتر.', 'Showcase your products and take orders from a storefront built for phones and computers.')}</p>
        <p className="ml-hero-offer">{text(
          `بدون دفع مقدم · بعد التجربة: ${STORE_PLANS.basic.monthlyPrice} ج.م شهريًا للباقة الأساسية · بدون عمولة على المبيعات`,
          `No upfront payment · Basic: EGP ${STORE_PLANS.basic.monthlyPrice}/month after trial · No sales commission`,
        )}</p>
        <div className="ml-hero-actions">
          <button type="button" className="ml-button ml-button-primary ml-hero-cta" onClick={onStart}>
            <span>
              <strong>{signedIn ? text('افتح مساحة متجري', 'Open my workspace') : text('ابدأ مجانًا الآن', 'Start free now')}</strong>
              {!signedIn && <small>{text('تجربة مجانية لمدة ' + trialDays + ' يومًا', trialDays + '-day free trial')}</small>}
            </span>
            <Arrow size={20} aria-hidden="true" />
          </button>
          {onDemo && (
            <button type="button" className="ml-button ml-button-quiet" onClick={onDemo}>
              <Eye size={19} aria-hidden="true" />{text('شوف متجر تجريبي', 'See the demo store')}
            </button>
          )}
        </div>
      </div>
      <figure className="ml-device-showcase" aria-label={text('معاينة فعلية لمتجر سِمت التجريبي على الكمبيوتر والموبايل', 'Real SIMT storefront on desktop and mobile')}>
        <div className="ml-device-glow" />
        <div className="ml-laptop">
          <div className="ml-laptop-screen">
            <img src={preview + 'platform-demo-desktop-' + locale + '.jpg'} alt={text('واجهة متجر سِمت على الكمبيوتر', 'SIMT storefront on desktop')} width="1350" height="844" fetchPriority="high" />
          </div>
          <div className="ml-laptop-keyboard" aria-hidden="true" />
        </div>
        <div className="ml-phone">
          <img src={preview + 'platform-demo-phone-' + locale + '.jpg'} alt={text('واجهة متجر سِمت على الموبايل', 'SIMT storefront on mobile')} width="390" height="760" />
        </div>
      </figure>
    </section>
  );
}
