# نقطة مرجعية لاستكمال متجري

آخر تحديث في 14 ديسمبر 2026. النطاق هو صفحة منصة متجري، مسار التسجيل، وديمو سِمت، وربط Google وMeta.

## حالة الكود والنشر

- النسخة البرمجية `d18de73` وصلت إلى `main` ونجح نشرها على Cloudflare Pages في مشروع `daidarsite2`. الإصدار `cb227c32` كان الإصدار المرتبط بالنطاق الرئيسي عند التحقق.
- تأكدنا من تحميل صفحة المنصة والملف البرمجي الجديد من النطاق الرئيسي. [صفحة متجري](https://daidarsoluations.com/ar/hub/stores/)
- فرع المعاينة `codex/matjari-growth-cro` يحتوي نفس النسخة البرمجية، ويستخدم قواعد بيانات وأسرار معاينة منفصلة. [المعاينة](https://codex-matjari-growth-cro.daidarsite2.pages.dev/ar/hub/stores/)
- طُبّقت migration المتاجر `0017_growth_measurement.sql` على قاعدة الإنتاج المرتبطة بالمشروع. تأكدنا من وجود `growth_event_context` و`growth_campaign_spend` و`growth_meta_delivery` بعد التنفيذ.

## الاختبارات التي تمت

- على المعاينة المستضافة، نجح تسجيل البريد، ثم إنشاء متجر بالاسم الذي أدخله المستخدم، وحفظ أول منتج بصورته وسعره. ظهرت أحداث التسجيل وإنشاء المتجر ونشره وإضافة أول منتج في قياس المعاينة.
- متجر سِمت هو الديمو المعتمد. ظهر 17 منتجًا من كتالوجه العام على الموقع الرئيسي. نجحت محاكاة السلة وإنهاء الطلب على المعاينة بدون إرسال طلب أو دفع حقيقي.
- على الموقع الرئيسي، Google مفعّل بمفاتيح الإنتاج الحالية، وصفحة اختيار الحساب تفتح ورابط الرجوع هو [`/api/hub/google/callback`](https://daidarsoluations.com/api/hub/google/callback). ما زال مطلوبًا إكمال تسجيل دخول فعلي بحساب اختبار والتأكد من وصول المالك الجديد إلى متجره مباشرة.
- اجتازت النسخة اختبارات المصادقة الموحدة وقياس التحويل وTypeScript. اختبار وصول أحداث Meta الحقيقية واختبار التسجيل من داخل Facebook وInstagram على أجهزة فعلية ما زالا معلقين.

## آخر خطوة في Meta

- مجموعة بيانات الويب `Daidar Matjari` موجودة في حافظة أعمال `Code Wave`. رقمها `985387181071238`. [إعدادات المجموعة في مدير الأحداث](https://eventsmanager.facebook.com/events_manager2/list/dataset/985387181071238/settings?business_id=1044780528724092)
- زر **إنشاء رمز وصول** ظاهر تحت **إعداد الدمج المباشر**، لكن Meta تعرض **متطلب أساسي غير موجود**. يلزم ربط بريد إلكتروني بالنشاط التجاري. من إعدادات أعمال Meta افتح **Code Wave → معلومات النشاط التجاري** وأضف أو حدّث البريد، وأكمل التحقق إذا طلبته Meta. بعدها ارجع إلى المجموعة واختر **الإعداد دون Dataset Quality API → إنشاء رمز وصول**. [إعدادات أعمال Meta](https://business.facebook.com/settings/)
- من تبويب **اختبار الأحداث → اختبار أحداث الخادم** انسخ الكود الذي يبدأ بـ `TEST`.
- حالة Meta وقت آخر تحقق ناجح من Cloudflare كانت غير مفعّلة. لم نتلقَّ تأكيدًا بإصدار التوكن أو حفظه، ولم نتحقق من حدث في Events Manager.

## إعداد Cloudflare ثم الاختبار

في مشروع `daidarsite2` اختر **Production → Variables and Secrets**. [إعدادات المشروع على Cloudflare](https://dash.cloudflare.com/0e1b46396c9817c2563c6875112fa99b/pages/view/daidarsite2/settings)

| الاسم | القيمة أو المصدر |
| --- | --- |
| `MATJARI_META_PIXEL_ID` | `985387181071238` |
| `MATJARI_META_CAPI_TOKEN` | رمز Meta. احفظه كـ **Secret** داخل Cloudflare وخارج GitHub والشات. |
| `MATJARI_META_GRAPH_VERSION` | `v25.0` |
| `MATJARI_META_TEST_EVENT_CODE` | كود Test Events المؤقت للمعاينة أو الاختبار المعزول. |
| `MATJARI_META_ENABLED` | `0` أثناء تجهيز القيم. فعّله بعد اختبار الإرسال والاتفاق على تشغيل القياس للزوار. |

ابدأ بتأكيد وصول حدث CAPI واحد مثل `PageView` في **Test Events** باستخدام إعداد اختبار معزول. كود الاختبار وحده لا يعزل أحداث الإنتاج، لذلك لا تستخدمه مع تفعيل إرسال عام للزوار. احذف كود الاختبار من إعداد الإنتاج عند تشغيل الإرسال الحقيقي. [توثيق Meta لاختبار الأحداث](https://developers.facebook.com/documentation/ads-commerce/conversions-api/using-the-api#testEvents)

أعد نشر إصدار Cloudflare بعد تعديل متغيرات البيئة حتى تدخل القيم حيّز التنفيذ. اختبر بعدها تسجيل Google بحساب اختبار، وتحقق من وصوله مباشرةً لمتجره. [مرجع Cloudflare لإعدادات البيئة](https://developers.cloudflare.com/pages/configuration/build-configuration/#environment-variables)

## الاستكمال من جهاز تاني

افتح المستودع `khaleddaidar012/daidarsite` على فرع `main`. من نسخة محلية نظيفة على `main` حدّثها بـ `git pull --ff-only origin main`. اقرأ نقطة الاستكمال دي و[تقرير التنفيذ والاختبارات](../docs/MATJARI_GROWTH_CONVERSION_REPORT.md)، ثم ابدأ بحل متطلب البريد في Meta.
