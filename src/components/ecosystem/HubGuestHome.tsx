"use client";
import { useState, useEffect } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  CircleUserRound,
  CreditCard,
  Globe,
  Layers,
  Menu,
  Monitor,
  Moon,
  Sun,
  X,
  MessagesSquare,
  Facebook,
} from "lucide-react";
import { HUB_SERVICE_REGISTRY } from "../../../shared/hub-service-registry";
import { HUB_SERVICE_UI_META } from "./HubServiceIcons";
import { migratedReviews } from "@/data/reviews";
import "./HubTour.css";

type Props = {
  locale: "ar" | "en";
  expired?: boolean;
  dark: boolean;
  toggleTheme: () => void;
  switchLanguage: () => void;
};
const groups = [
  ["stores", "systems", "payments", "shipping"],
  ["booking"],
  ["analytics", "marketing", "social", "ads"],
  ["crm", "inbox"],
  ["academy", "tools", "ai", "community"],
];
const slugs = [
  "stores",
  "systems",
  "payments",
  "shipping",
  "analytics",
  "booking",
  "marketing",
  "crm",
  "inbox",
  "social",
  "ads",
  "tools",
  "academy",
  "ai",
  "community",
];
const services = slugs.map((slug) =>
  HUB_SERVICE_REGISTRY.find((s) => s.slug === slug)!,
);
const support = "https://wa.me/201061532875";

export function HubGuestHome({
  locale,
  expired,
  dark,
  toggleTheme,
  switchLanguage,
}: Props) {
  const ar = locale === "ar";
  const t = (a: string, b: string) => (ar ? a : b);
  const list = (a: string, b: string) => t(a, b).split("|");
  const home = "/" + locale,
    hub = home + "/hub/",
    signup = hub + "login?mode=signup";
  const [menu, setMenu] = useState(false);
  const [filter, setFilter] = useState(0);
  const [all, setAll] = useState(false);
  const [industry, select] = useState(0);
  const [reviews, setReviews] = useState(migratedReviews);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/reviews", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.reviews) && data.reviews.length)
          setReviews(data.reviews);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const nav = list(
    "الرئيسية|المنظومة|الخدمات|المميزات|الأسعار|الأسئلة الشائعة",
    "Home|Ecosystem|Services|Features|Pricing|FAQ",
  );
  const ids = ["top", "ecosystem", "services", "features", "pricing", "faq"];
  const brand = (
    <a className="ht-brand" href="#top">
      <img src="/daidar-logo.png" width="42" height="42" alt="" />
      <b>
        {t("دعيدر هب", "Daidar Hub")}
        <small>DAIDAR HUB</small>
      </b>
    </a>
  );
  const create = (
    <a className="ht-btn" href={signup}>
      {t("أنشئ حسابك مجانًا", "Create free account")}
    </a>
  );
  const title = (tag: string, h: string) => (
    <>
      <strong>{tag}</strong>
      <h2>{h}</h2>
    </>
  );
  const checks = (items: string[]) =>
    items.map((x) => (
      <div className="ht-check" key={x}>
        <CheckCircle2 />
        {x}
      </div>
    ));
  const names = list(
    "المتجر الإلكتروني|الكاشير وإدارة المبيعات|المدفوعات|الشحن|التحليلات|الحجوزات|التسويق|إدارة العملاء|المحادثات|النشر المتزامن|الإعلانات|الأدوات المجانية|الأكاديمية|المساعد الذكي|المجتمع",
    "Online store|POS & sales|Payments|Shipping|Analytics|Booking|Marketing|Customers|Inbox|Social|Ads|Free tools|Academy|AI assistant|Community",
  );
  function card(i: number, mini = false) {
    const s = services[i],
      Icon = HUB_SERVICE_UI_META[s.key].icon;
    const pending = s.integrationRequirements.status === "pending_provider";
    return (
      <a
        key={s.slug}
        className={"ht-card " + (pending ? "pending" : "")}
        href={hub + s.slug}
      >
        <div>
          <i>
            <Icon />
          </i>
          <b>
            {names[i]}
            <small dir="ltr">{s.labelEn.split(" (")[0]}</small>
          </b>
          <em>
            {pending
              ? t("يتطلب ربطًا خارجيًا", "Integration needed")
              : s.availabilityStatus === "available"
                ? t("متاح الآن", "Available")
                : t("إصدار تجريبي", "Beta")}
          </em>
        </div>
        {!mini && <p>{ar ? s.taglineAr : s.taglineEn}</p>}
      </a>
    );
  }
  const industries = list(
    "محلات الملابس|السوبر ماركت|المتاجر الإلكترونية|المطاعم والكافيهات|الأنشطة الخدمية|الشركات الصغيرة",
    "Fashion|Supermarkets|Online stores|Restaurants & cafés|Services|Small businesses",
  );
  const examples = [
    list(
      "قميص قطن|حقيبة جلد|ساعة كلاسيك",
      "Cotton shirt|Leather bag|Classic watch",
    ),
    list("أرز|زيت|لبن", "Rice|Oil|Milk"),
    list("سماعة|شاحن|كابل", "Headset|Charger|Cable"),
    list("قهوة|عصير|وجبة", "Coffee|Juice|Meal"),
    list("استشارة|جلسة|زيارة", "Consultation|Session|Visit"),
    list("تجهيز|صيانة|دعم", "Setup|Maintenance|Support"),
  ];
  const faq = [
    [
      t("ما هو دعيدر هب؟", "What is Daidar Hub?"),
      t(
        "منظومة موحّدة من دعيدر لإدارة نشاطك من أول البيع لحد متابعة الأرباح، بحساب واحد واشتراك واحد.",
        "One workspace for selling and managing your business.",
      ),
    ],
    [
      t("هل أحتاج إلى اشتراك لكل خدمة؟", "Do I subscribe separately?"),
      t(
        "اشتراك واحد للخدمات المشمولة. بعض الخدمات تحتاج إعدادًا أو ربطًا بمزوّد خارجي.",
        "One plan covers included services. Some require provider setup.",
      ),
    ],
    [
      t("هل أقدر أستخدم المنصة من الموبايل؟", "Can I use my phone?"),
      t(
        "أيوه، افتح دعيدر هب من متصفح الموبايل وسجّل دخولك بنفس الحساب.",
        "Yes, sign in using your mobile browser.",
      ),
    ],
    [
      t(
        "هل يمكنني إدارة المتجر والكاشير من نفس الحساب؟",
        "Can I manage my store and POS together?",
      ),
      t(
        "أيوه، افتح متجري ودعيدر فلو من «خدماتي» بنفس الحساب.",
        "Yes, open both from My services.",
      ),
    ],
    [
      t("هل توجد عمولة على المبيعات؟", "Are there sales commissions?"),
      t(
        "متجري لا يخصم عمولة على البيع. قد يفرض مزوّد الدفع رسومًا منفصلة.",
        "D Store takes no commission. Payment providers may charge fees.",
      ),
    ],
    [
      t("هل أحتاج إلى خبرة تقنية؟", "Do I need technical experience?"),
      t(
        "تقدر تضيف منتجاتك وتتابع طلباتك من لوحة التحكم من غير برمجة.",
        "Manage products and orders without coding.",
      ),
    ],
    [
      t("كيف يمكنني التواصل مع الدعم الفني؟", "How can I contact support?"),
      <a href={support}>
        {t("تواصل مع فريق دعيدر على واتساب", "Message us on WhatsApp")}
      </a>,
    ],
    [
      t(
        "ما الخدمات التي تحتاج إلى ربط خارجي؟",
        "What needs an external connection?",
      ),
      t(
        "النشر والإعلانات والرسائل الخارجية والتتبع مع شركات الشحن والدفع بالبطاقات وتوليد المحتوى تحتاج ربطًا بالمزوّد المعني.",
        "External messaging, publishing, ads, shipping carriers, card processing and AI generation require providers.",
      ),
    ],
  ];
  return (
    <div
      className={"ht " + (dark ? "ht-dark" : "")}
      dir={ar ? "rtl" : "ltr"}
      id="top"
    >
      <div className="ht-strip">
        <div>
          <a href={home}>{t("موقع دعيدر الرئيسي", "Daidar Solutions")} ←</a>
          {t("منظومة واحدة لكل أعمالك", "One platform for your business")}
        </div>
      </div>
      <header>
        <div>
          {brand}
          <nav className={menu ? "opened" : ""} onClick={() => setMenu(false)}>
            {nav.map((x, i) => (
              <a key={x} href={"#" + ids[i]}>
                {x}
              </a>
            ))}
            <a href={hub + "login"}>{t("تسجيل الدخول", "Sign in")}</a>
          </nav>
          <div className="ht-actions">
            <button onClick={switchLanguage}>
              <Globe />
              {ar ? "EN" : "عربي"}
            </button>
            <button
              aria-label={t("تغيير المظهر", "Toggle theme")}
              onClick={toggleTheme}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <a href={hub + "login"}>{t("تسجيل الدخول", "Sign in")}</a>
            {create}
            <button
              aria-label={t("القائمة", "Menu")}
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      {expired && (
        <p role="alert">
          {t(
            "انتهت جلستك. سجّل الدخول للمتابعة.",
            "Session expired. Sign in again.",
          )}
        </p>
      )}
      <main>
        <section className="ht-hero">
          <div className="ht-pair">
            <div>
              <strong>
                ●　{t("منظومة دعيدر الموحّدة للأعمال", "Daidar business suite")}
              </strong>
              <h1>
                {t("منظومة ", "One platform ")}
                <span>{t("تنمّي شغلك", "to grow")}</span>
                <br />
                {t("بجد", "your business")}
              </h1>
              <p>
                {t(
                  "من أول بيع لحد متابعة أرباحك، أدِر متجرك ومبيعاتك وعملاءك وتسويقك من مكان واحد، بحساب واحد واشتراك واحد.",
                  "Manage your store, sales, customers and marketing from one account with one subscription.",
                )}
              </p>
              <div className="ht-row">
                {create}
                <a className="ht-btn outline" href="#ecosystem">
                  {t("استكشف المنظومة", "Explore the platform")}
                </a>
              </div>
              <div className="ht-trust">
                <span>
                  <CircleUserRound />
                  {t("حساب واحد لكل خدماتك", "One account")}
                </span>
                <span>
                  <CreditCard />
                  {t("اشتراك شهري موحّد", "One monthly plan")}
                </span>
                <span>
                  <MessagesSquare />
                  {t("دعم فني مستمر", "Ongoing support")}
                </span>
              </div>
            </div>
            <img
              src="/hub-tour/overview.webp"
              alt={t(
                "معاينة توضيحية للوحة المبيعات والطلبات",
                "Illustrative sales dashboard",
              )}
              width="1096"
              height="1138"
            />
          </div>
        </section>
        <section>
          <div className="ht-benefits">
            {/* benefits */}
            <div>
              {title(
                t("لماذا دعيدر هب؟", "Why Daidar Hub?"),
                t(
                  "كل اللي محتاجه مشروعك في مكان واحد",
                  "Everything your business needs in one place",
                ),
              )}
              <p>
                {t(
                  "وفّر وقتك ومجهودك، وخلّي أدوات شغلك تشتغل مع بعض.",
                  "Save time with tools that work together.",
                )}
              </p>
            </div>
            <div>
              {[CircleUserRound, Layers, CreditCard, Monitor].map((Icon, i) => (
                <article key={i}>
                  <i>
                    <Icon />
                  </i>
                  <div>
                    0{i + 1}
                    <h3>
                      {
                        list(
                          "حساب واحد لكل خدماتك|بيانات مترابطة بين الأنظمة|اشتراك واحد بتكلفة واضحة|إدارة أسهل من أي جهاز",
                          "One account|Connected data|Clear pricing|Manage from any device",
                        )[i]
                      }
                    </h3>
                    <p>
                      {
                        list(
                          "سجّل دخولك مرة واحدة وافتح كل أدوات المنظومة من نفس المكان.|المبيعات والمخزون والعملاء يشتغلوا مع بعض من غير إدخال مكرر.|اشتراك شهري موحّد والتكلفة معروفة من أول يوم.|تابع شغلك من الكمبيوتر أو الموبايل بنفس التجربة.",
                          "Sign in once to access your tools.|Connect sales, stock and customers.|Know your monthly cost from day one.|Work from desktop or mobile.",
                        )[i]
                      }
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section id="ecosystem">
          <div>
            {title(
              nav[1],
              t("كل خدمة بتكمّل التانية", "Every service works together"),
            )}
            <p>
              {t(
                "الخدمات المتاحة بخط متصل، والمخطط لها أو اللي بتحتاج ربط خارجي بخط متقطع.",
                "Solid lines show internal tools. Dashed lines indicate external connections.",
              )}
            </p>
            <div className="ht-map">
              <svg viewBox="0 0 600 340" aria-hidden="true">
                <path d="M300 20V320M300 170Q400 170 460 60M300 170H550" />
                <path
                  strokeDasharray="5 5"
                  d="M300 170H50M300 170Q200 170 140 60M300 170Q200 170 140 280"
                />
              </svg>
              <b>
                د<small>DAIDAR HUB</small>
              </b>
              {[0, 1, 7, 6, 4, 8, 3, 2].map((i) => card(i, true))}
            </div>
            <strong>{t("رحلة العمل", "Workflow")}</strong>
            <div className="ht-steps">
              {list(
                "استلام الطلب|إدارة المخزون|متابعة العميل|مراجعة الأداء",
                "Receive order|Manage stock|Follow up|Review performance",
              ).map((x, i) => (
                <article key={x}>
                  <i>{i + 1}</i>
                  <h3>{x}</h3>
                  <p>
                    {
                      list(
                        "الطلب يوصل من المتجر لحظيًا|تابع الكمية بعد كل بيع|سجل كامل لكل عميل وتفاعلاته|تقارير واضحة تساعدك تختار الخطوة الجاية",
                        "See store orders|Check quantities after sales|View customer history|Plan with reports",
                      )[i]
                    }
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section id="features">
          <div>
            {title(
              t("الأدوات", "Tools"),
              t(
                "ابدأ بالأدوات اللي بتشغّل مشروعك",
                "Start with the essentials",
              ),
            )}
            {[0, 1, 4].map((i, k) => (
              <article key={i} className="ht-pair">
                <div>
                  <strong>
                    {ar ? services[i].labelAr : services[i].labelEn}
                  </strong>
                  <h2>
                    {
                      list(
                        "متجرك الإلكتروني جاهز يستقبل عملاءك|خليك متحكم في كل عملية بيع|افهم أرقامك وخد قرارات أوضح",
                        "Welcome customers online|Stay in control of each sale|Make informed decisions",
                      )[k]
                    }
                  </h2>
                  {k === 2 ? (
                    <p>
                      {t(
                        "تقارير مبيعات تفاعلية، ومسار التحويل من الزيارة لحد الطلب، وملخص للزيارات.",
                        "Review sales, conversion funnels and visits.",
                      )}
                    </p>
                  ) : (
                    checks(
                      k === 0
                        ? list(
                            "متجر باسم نشاطك وهويتك|خمسة تصميمات قابلة للتبديل|إدارة المنتجات والطلبات|رابط خاص وQR Code|إمكانية تثبيت المتجر على الأجهزة",
                            "Branded store|Five themes|Products and orders|Custom link and QR code|Installable storefront",
                          )
                        : list(
                            "نقطة البيع والكاشير|إدارة المخزون والجرد|تسجيل المبيعات|الورديات والفواتير|ربط النشاط بالمتجر الإلكتروني",
                            "Point of sale|Stock counts|Sales records|Shifts and receipts|Store connection",
                          ),
                    )
                  )}
                  <a href={hub + services[i].slug}>
                    {t("استكشف ", "Explore ")}
                    {ar ? services[i].labelAr.split(" (")[0] : names[i]}{" "}
                    <ArrowLeft />
                  </a>
                </div>
                <img
                  loading="lazy"
                  src={"/hub-tour/" + services[i].slug + ".webp"}
                  alt={names[i]}
                />
              </article>
            ))}
          </div>
        </section>
        <section id="services">
          <div>
            {title(nav[2], t("اكتشف إمكانيات دعيدر هب", "Explore Daidar Hub"))}
            <div className="ht-tabs">
              {list(
                "الكل|التجارة والمبيعات|الإدارة والتشغيل|التسويق والنمو|التواصل مع العملاء|الأدوات والمعرفة",
                "All|Commerce|Operations|Growth|Customer relations|Tools and learning",
              ).map((x, i) => (
                <button
                  key={x}
                  aria-pressed={filter === i}
                  onClick={() => {
                    setFilter(i);
                    setAll(false);
                  }}
                >
                  {x}
                </button>
              ))}
            </div>
            <div className="ht-grid">
              {services.map((s, i) =>
                (filter ? groups[filter - 1].includes(s.slug) : all || i < 6)
                  ? card(i)
                  : null,
              )}
            </div>
            {!filter && (
              <button
                className="ht-btn outline"
                aria-expanded={all}
                onClick={() => setAll(!all)}
              >
                {all
                  ? t("عرض أقل", "Show less")
                  : t("عرض جميع الخدمات", "Show all services")}
              </button>
            )}
          </div>
        </section>
        <section>
          <div>
            {title(
              t("لكل نشاط", "Industries"),
              t(
                "مهما كان نشاطك، هتلاقي اللي يناسبك",
                "Built for your industry",
              ),
            )}
            <div className="ht-ind">
              <div>
                {industries.map((x, i) => (
                  <button
                    key={x}
                    aria-pressed={industry === i}
                    onClick={() => select(i)}
                  >
                    <Layers />
                    {x}
                  </button>
                ))}
              </div>
              <article aria-live="polite">
                <small>{t("بيانات توضيحية", "Sample data")}</small>
                <h3>{industries[industry]}</h3>
                <p>{t("الخدمات المقترحة", "Suggested services")}</p>
                {[
                  [7, 1, 0],
                  [4, 1, 0],
                  [6, 4, 0],
                  [5, 1, 0],
                  [7, 5, 4],
                  [7, 4, 1],
                ][industry].map((i) => (
                  <a key={i} href={hub + services[i].slug}>
                    {services[i].labelEn.split(" (")[0]}
                  </a>
                ))}
                <p>{t("معاينة سريعة", "Quick preview")}</p>
                {examples[industry].map((x, i) => (
                  <div key={x}>
                    {x}
                    <span>
                      {
                        [
                          [450, 800, 1200],
                          [35, 80, 40],
                          [650, 240, 100],
                          [50, 45, 160],
                          [300, 500, 750],
                          [450, 800, 1200],
                        ][industry][i]
                      }{" "}
                      {t("ج.م", "EGP")}
                    </span>
                  </div>
                ))}
              </article>
            </div>
          </div>
        </section>
        <section>
          <div>
            {title(
              t("طريقة البدء", "Getting started"),
              t("ابدأ شغلك في 3 خطوات", "Start in three steps"),
            )}
            <div className="ht-start">
              {list(
                "أنشئ حسابك|جهّز نشاطك|ابدأ الإدارة والبيع",
                "Create your account|Set up your business|Manage and sell",
              ).map((x, i) => (
                <article key={x}>
                  <i>0{i + 1}</i>
                  <div aria-hidden="true">
                    {i === 2 ? (
                      <>
                        {t("مبيعات اليوم", "Today")} 3,240
                        <svg viewBox="0 0 160 20">
                          <path d="M0 19L30 13L62 15L100 6L130 9L160 2" />
                        </svg>
                      </>
                    ) : (
                      <>
                        <small>
                          {i
                            ? t("اسم النشاط", "Business")
                            : t("البريد الإلكتروني", "Email")}
                        </small>
                        <b>{i ? "D Store　 D Flow" : x}</b>
                      </>
                    )}
                  </div>
                  <h3>{x}</h3>
                  <p>
                    {
                      list(
                        "سجّل بياناتك وأنشئ مساحة عملك.|أضف بيانات مشروعك واختَر الأدوات المناسبة.|تابع شغلك من لوحة تحكم واحدة.",
                        "Create a workspace.|Choose your tools.|Work from one dashboard.",
                      )[i]
                    }
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section id="pricing">
          <div>
            {title(
              nav[4],
              t("اشتراك واحد. منظومة كاملة.", "One plan. One platform."),
            )}
            <div className="ht-price">
              <div>
                <strong>D_hub</strong>
                <h2>
                  450 <small>{t("جنيه / شهريًا", "EGP / month")}</small>
                </h2>
                <p>
                  {t(
                    "حساب واحد واشتراك واحد للمنظومة كلها.",
                    "One subscription for your business.",
                  )}
                </p>
                <a href={signup} className="ht-btn">
                  {t("ابدأ مع دعيدر هب", "Get started")}
                </a>
              </div>
              <div>
                {t("يشمل الاشتراك", "Included")}
                <article>
                  {checks(
                    list(
                      "حساب موحّد|متجر إلكتروني واحد|دعيدر فلو واحد|الوصول إلى خدمات المنظومة المشمولة|إدارة الخدمات من لوحة واحدة|التحديثات والدعم الفني",
                      "One account|One online store|One D Flow|Included services|One dashboard|Updates and support",
                    ),
                  )}
                </article>
                <p>
                  {t(
                    "بعض الخدمات تحتاج إعدادًا أوليًا أو ربطًا مع مزوّدين خارجيين أو رسومًا مستقلة من طرف ثالث، ويتم توضيحها حسب كل خدمة.",
                    "Some services require setup, provider connections or third-party fees.",
                  )}
                </p>
              </div>
            </div>
          </div>
        </section>
        <section>
          <div>
            {title(
              t("آراء عملاء دعيدر", "Daidar client reviews"),
              t("شركاء نجاحنا بيقولوا إيه؟", "What our clients say"),
            )}
            <div className="ht-reviews">
              {reviews.slice(0, 2).map((r) => (
                <article key={r.id}>
                  <p>{ar ? r.comment : r.comment_en || r.comment}</p>
                  <b>{r.client_name}</b>
                  <small>{r.client_company}</small>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section id="faq">
          <div>
            {title(nav[5], t("إجابات واضحة قبل ما تبدأ", "Before you start"))}
            {faq.map(([q, a], i) => (
              <details key={i} open={i === 0}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="ht-end">
          <div>
            <h2>{t("جاهز تنمّي شغلك بجد؟", "Ready to grow?")}</h2>
            <p>
              {t(
                "ابدأ النهارده وخلّي إدارة مشروعك أبسط وأوضح.",
                "Start managing your business today.",
              )}
            </p>
            <div className="ht-row">
              {create}
              <a className="ht-btn outline" href={support}>
                {t("تواصل معنا", "Contact us")}
              </a>
            </div>
          </div>
        </section>
      </main>
      <footer>
        <div>
          <div>
            {brand}
            <p>
              {t(
                "منظومة دعيدر هب تجمع أدوات إدارة نشاطك في حساب واحد واشتراك واحد.",
                "Your business tools in one place.",
              )}
            </p>
            <a
              aria-label="Facebook"
              href="https://www.facebook.com/daidarsoluations/"
            >
              <Facebook />
            </a>
          </div>
          {[
            [0, 1, 4],
            [11, 12, 6, 7],
          ].map((items, i) => (
            <div key={i}>
              <b>{i ? nav[2] : t("المنتجات", "Products")}</b>
              {items.map((j) => (
                <a key={j} href={hub + services[j].slug}>
                  {services[j].labelEn.split(" (")[0]}
                </a>
              ))}
            </div>
          ))}
          <div>
            <b>{t("الدعم", "Support")}</b>
            <a href="#faq">{nav[5]}</a>
            <a href={support}>{t("تواصل معنا", "Contact")}</a>
          </div>
          <div>
            <b>{t("عن دعيدر", "Daidar")}</b>
            <a href={home}>{t("موقع دعيدر الرئيسي", "Main site")}</a>
            <a href={home + "/request"}>
              {t("اطلب مشروعك", "Request project")}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
