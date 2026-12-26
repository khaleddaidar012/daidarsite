'use client';

import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FileText,
  Headphones,
  Laptop,
  Monitor,
  Package,
  Receipt,
  ShieldCheck,
  ShoppingCart,
  Users,
} from 'lucide-react';
import HubPortal from '@/components/hub/HubPortal';
import { PageSectionHeader, StatusBadge } from '../../../shared/DaidarPrimitives';
import { buildDaidarSupportWhatsAppUrl } from '../../../shared/whatsapp';

interface HubSystemsLandingProps {
  locale: 'ar' | 'en';
  authenticated: boolean;
  loginHref: string;
}

export function HubSystemsLanding({ locale, authenticated, loginHref }: HubSystemsLandingProps) {
  const ar = locale === 'ar';
  const text = (a: string, e: string) => (ar ? a : e);
  const Arrow = ar ? ArrowLeft : ArrowRight;

  const features = [
    {
      icon: Receipt,
      title: text('نقطة البيع والفواتير السريعة', 'Fast POS & Thermal Billing'),
      desc: text('إصدار فواتير البيع والطباعة الحرارية وحساب الخصومات والمدفوعات الجزئية بسهولة.', 'Issue sales receipts, thermal prints, discounts, and partial payments rapidly.'),
    },
    {
      icon: Package,
      title: text('إدارة المخزون والأصناف', 'Inventory & Stock Tracking'),
      desc: text('متابعة الكميات المتاحة، تنبيهات نقص المخزون، وتسجيل الوارد والمنصرف بدقة.', 'Monitor stock quantities, low-stock alerts, and stock movements accurately.'),
    },
    {
      icon: ShoppingCart,
      title: text('إدارة المشتريات والموردين', 'Purchases & Suppliers'),
      desc: text('تسجيل فواتير المشتريات وتحديث تكلفة الصنف وحسابات الموردين المستحقة.', 'Record supplier purchase invoices, update costs, and track supplier balances.'),
    },
    {
      icon: Users,
      title: text('حسابات العملاء والآجل', 'Customer Accounts & Balances'),
      desc: text('ملفات واضحة للعملاء وسجل تعاملاتهم والدفعات المسددة والمتبقية.', 'Clear customer profiles, transaction histories, and settled/due amounts.'),
    },
    {
      icon: BarChart3,
      title: text('تقارير المبيعات والأرباح', 'Sales & Profit Reports'),
      desc: text('ملخصات يومية وشهرية للمبيعات والمصروفات وصافي الأداء الفعلي للنشاط.', 'Daily and monthly summaries of sales, expenses, and net store performance.'),
    },
    {
      icon: ShieldCheck,
      title: text('صلاحيات واضحة وتشغيل مستقر', 'Clear Roles & Reliable Operation'),
      desc: text('يعمل محليًا على جهازك دون توقف عند انقطاع الإنترنت مع ربط الاشتراك بحساب D_hub هب.', 'Runs reliably on your local Windows machine even offline, synced with Hub billing.'),
    },
  ];

  const targetActivities = ar
    ? ['محلات الملابس والأحذية', 'السوبر ماركت والمواد الغذائية', 'الأدوات الكهربائية والسباكة', 'قطع الغيار والمستلزمات', 'محلات الأدوات المنزلية', 'المكتبات ومستلزمات المدارس']
    : ['Apparel & Footwear Shops', 'Supermarkets & Groceries', 'Electrical & Hardware', 'Spare Parts & Supplies', 'Homeware Stores', 'Stationery & Bookshops'];

  return (
    <div className="space-y-8">
      {/* ── HERO ── */}
      <section className="rounded-[24px] border border-slate-200/80 dark:border-[#1E3A5F] bg-gradient-to-br from-[#081525] via-[#0C2034] to-[#102A40] text-white p-6 sm:p-8 lg:p-10 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge label={text('متاح الآن · دعيدر فلو', 'Available · D Flow')} tone="info" withDot />
              <span className="text-xs text-slate-300">{text('إدارة المبيعات والمخزون والفواتير', 'Sales, Inventory & Invoicing')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-bold leading-[1.35]">
              {text(
                'نظّم نشاطك التجاري بدقة مع منظومة دعيدر فلو',
                'Organize your retail business accurately with Daidar Flow'
              )}
            </h1>
            <p className="text-sm sm:text-base text-slate-200/90 leading-relaxed max-w-2xl">
              {text(
                'نظام عملي للمبيعات والمشتريات والمخزون والفواتير مصمّم لأصحاب المحلات والأنشطة التجارية في مصر والوطن العربي، مع تشغيل سريع ومستقر على جهازك ومتابعة اشتراكك عبر دعيدر هب.',
                'A practical sales, purchasing, inventory, and invoicing system built for retail shops — fast desktop reliability with unified Hub subscription management.'
              )}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={authenticated ? '#dflow-order' : loginHref}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-6 text-sm font-bold text-[#081525] transition-colors"
              >
                <span>{authenticated ? text('اختر نشاطك واطلب النظام', 'Choose Activity & Order') : text('سجّل الدخول لاختيار النظام', 'Sign In to Choose System')}</span>
                <Arrow className="w-4 h-4" />
              </a>
              <a
                href={buildDaidarSupportWhatsAppUrl(text('مرحبًا، أريد الاستفسار عن نظام دعيدر فلو (D Flow)', 'Hello, I have a question about Daidar Flow'))}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] hover:bg-white/[0.12] px-5 text-sm font-semibold text-white transition-colors"
              >
                <Headphones className="w-4 h-4 text-[#4DD8E8]" />
                <span>{text('تواصل مع الدعم الفني', 'Contact Technical Support')}</span>
              </a>
            </div>
          </div>

          {/* Operating Requirements & Target Summary Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/15 bg-[#071426]/85 p-5 space-y-4">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#08BCD4]/20 text-[#4DD8E8]">
                  <Laptop className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-white">{text('بيئة التشغيل المدعومة', 'Supported Environment')}</p>
                  <p className="text-xs text-slate-400">{text('أجهزة كمبيوتر Windows 10 / 11 + طابعات الفواتير', 'Windows 10 / 11 PCs + Thermal Printers')}</p>
                </div>
              </div>
              <div className="space-y-2 text-xs text-slate-200 border-t border-white/10 pt-3">
                <p className="font-semibold text-[#4DD8E8]">{text('الأنشطة التجارية المناسبة:', 'Ideal business activities:')}</p>
                <div className="flex flex-wrap gap-1.5">
                  {targetActivities.map((act) => (
                    <span key={act} className="rounded-lg border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px]">
                      {act}
                    </span>
                  ))}
                </div>
              </div>
              <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3 flex items-center gap-2.5 text-xs text-slate-300">
                <FileText className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  {text('التثبيت والتفعيل والمتابعة الفنية بالكامل عبر فريق دعيدر.', 'Installation, activation, and onboarding supported by the Daidar team.')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CAPABILITIES GRID ── */}
      <section className="space-y-4">
        <PageSectionHeader
          title={text('ماذا يقدم دعيدر فلو لنشاطك؟', 'What Daidar Flow delivers for your business')}
          subtitle={text(
            'وظائف حقيقية مصمّمة لتشغيل المحل اليومي بوضوح وسرعة دون تعقيد.',
            'Real capabilities built for fast, accurate day-to-day shop operations.'
          )}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((f, idx) => (
            <article
              key={idx}
              className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-5 space-y-2.5 shadow-xs"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-50 dark:bg-[#08BCD4]/15 text-[#066C7F] dark:text-[#4DD8E8]">
                <f.icon className="w-5 h-5" />
              </span>
              <h3 className="text-base font-bold text-[#081525] dark:text-white">{f.title}</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{f.desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── HOW TO START + EXISTING HUBPORTAL SUBSCRIPTION FLOW ── */}
      <section id="dflow-order" className="space-y-4">
        <PageSectionHeader
          title={text('خطوات البدء وطلب الاشتراك', 'How to Start & Subscribe')}
          subtitle={text(
            'اختر نوع نشاطك التجاري والمدة المناسبة (شهري أو سنوي) وتابع حالة التفعيل مباشرة من حسابك.',
            'Select your business activity and billing period, then track activation directly in your account.'
          )}
        />

        {authenticated ? (
          <div className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-4 sm:p-6 shadow-xs">
            <HubPortal locale={locale} entry="systems" embedded />
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200/90 dark:border-[#1E3A5F] bg-white dark:bg-[#0D1E33] p-6 shadow-xs space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { n: '1', title: text('سجّل الدخول بحساب D_hub', 'Sign in to Daidar Hub'), desc: text('بحسابك الموحد أو عبر Google في ثوانٍ.', 'Use your unified account or Google in seconds.') },
                { n: '2', title: text('اشترك في D_hub','Subscribe to D_hub'), desc: text('٤٥٠ جنيه شهريًا لكل خدمات هب. ادفع إلكترونيًا عبر Kashier.', 'EGP 450 per month for all Hub services. Pay online with Kashier.') },
                { n: '3', title: text('التثبيت والتشغيل', 'Install & Go Live'), desc: text('يُفعّل اشتراكك وتبدأ التشغيل بدعم فني من فريق دعيدر.', 'Activation completes with guided setup from Daidar support.') },
              ].map((step) => (
                <div key={step.n} className="rounded-xl border border-slate-200/80 dark:border-[#1E3A5F] bg-[#F5F8FA] dark:bg-[#081525] p-4 space-y-1.5">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#081525] text-[#4DD8E8] text-xs font-bold">
                    {step.n}
                  </span>
                  <h3 className="text-sm font-bold text-[#081525] dark:text-white">{step.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={loginHref}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#08BCD4] hover:bg-[#4DD8E8] px-6 text-sm font-bold text-[#081525]"
              >
                <Monitor className="w-4 h-4" />
                <span>{text('متابعة اختيار النظام وطلب الاشتراك', 'Sign In to Choose Your System')}</span>
                <Arrow className="w-4 h-4" />
              </a>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                {text('تُحفظ طلباتك واشتراكاتك داخل قسم «خدماتي»', 'Your orders and licenses stay synced in My Services')}
              </span>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
