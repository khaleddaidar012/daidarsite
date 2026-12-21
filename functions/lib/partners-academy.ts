import {
  ACADEMY_30_DAY_CHECKLIST,
  ACADEMY_ARTICLES_SEED,
  ACADEMY_QUIZZES_SEED,
  ACADEMY_SCRIPTS_SEED,
  ACADEMY_TRACKS_SEED,
} from '../../shared/partners-academy-seed';
import { academyPublication, academyResult } from './partner-notifications';
import { ensureAcademyLibrary } from './academy-library';
import type { Database } from './store';
import { STORE_PLANS } from '../../matjari/lib/subscription-plans';
import { ensurePartnersLevelsSchema, getPartnerSystemSettings, listPartnerLevels } from './partners-levels';


const internalScriptExamples = [
  {
    id: 'script-guided-intake', channel: 'whatsapp', stage: 'first_contact', industry: 'general',
    title_ar: 'واتساب بعد طلب التفاصيل — سؤال يغيّر طريقة عرضك',
    title_en: 'WhatsApp after an enquiry — qualify before pitching',
    body_ar: 'أهلًا [الاسم]، معاك [اسمك] من دعيدر. فهمت إنك مهتم بمتجر لمشروع [النشاط]. دلوقتي العميل عندك بيطلب من خلال رسائل واتساب ولا عندكم كتالوج؟ وإيه الأصعب: تكرار إرسال الأسعار أو متابعة تفاصيل كل طلب؟ لو مناسب أبعتلك متجر تجريبي، وبعدها تقدر تبدأ من هنا: [رابط_الإحالة]',
    body_en: 'Hi [name], this is [your name] from Daidar. Are you taking orders over WhatsApp or using a catalogue? What takes longer: sharing prices or collecting the full order details? I can send a demo first. You can then start here: [REFERRAL_LINK]',
    wrong_example_ar: 'ملاحظة للفريق فقط: مينفعش تعد بتوفير وقت أو زيادة مبيعات بنِسَب محددة. استخدم الإجابة لاختيار مثال مناسب، وسجّل قناة الطلب الحالية والخطوة التالية.',
    wrong_example_en: 'Internal note: do not promise a specific sales lift or time saving. Record the current ordering channel and agree on one next action.',
  },
  {
    id: 'script-guided-demo', channel: 'whatsapp', stage: 'demo', industry: 'general',
    title_ar: 'عرض سِمت في 3 خطوات — من اختيار المنتج للطلب',
    title_en: 'SIMT walkthrough — from browsing to ordering',
    body_ar: 'جرّب المتجر التجريبي على موبايلك: افتح قسم واحد، اختَر منتج، وشوف طريقة تجميع الطلب. لو فيه خطوة تحب تشوفها بنفس منتجاتك، اختار منتج عليه طلب متكرر ونبدأ به. رابط البدء: [رابط_الإحالة]',
    body_en: 'Try the demo on your phone: open one category, choose a product, and see how the order comes together. If you want to test with your catalogue, start with a product customers often request: [REFERRAL_LINK]',
    wrong_example_ar: 'ملاحظة للفريق فقط: اشرح رحلة طلب واحدة مرتبطة باحتياجه. لو طلب اختبار دفع أو شحن، وضّح إن تجربة العرض لا تثبت تفعيل بوابات الدفع أو شركات الشحن.',
    wrong_example_en: 'Internal note: demonstrate one relevant journey. A demo does not verify the merchant’s own payment or shipping integration.',
  },
  {
    id: 'script-inactive-trial', channel: 'whatsapp', stage: 'follow_up', industry: 'general',
    title_ar: 'متابعة تجربة ما اكتملتش — مساعدة عملية بدل تكرار العرض',
    title_en: 'Follow-up on an incomplete trial',
    body_ar: 'أهلًا [الاسم]، لو وقفت في خطوة إعداد المتجر، نقدر نكملها مع بعض. إيه اللي عطّلك: تجهيز صور وأسعار أول منتج، ولا فتح لوحة المتجر، ولا اختيار شكل العرض؟ ابعتلي اسم الخطوة بس، وأنا أبعتلك طريقة تنفيذها. رابط المنصة: [رابط_الإحالة]',
    body_en: 'Hi [name], if you got stuck setting up the store, which step was it: preparing a first product, opening the dashboard, or choosing a theme? Tell me the step and I’ll send the instructions. Platform: [REFERRAL_LINK]',
    wrong_example_ar: 'ملاحظة للفريق فقط: اسأل قبل أي متابعة جديدة، ومتطلبش كلمة مرور أو كود وصول. لو قال إنه مش مهتم اقفل المتابعة.',
    wrong_example_en: 'Internal note: ask before following up again. Never ask for a password or verification code, and stop if asked.',
  },
]

type D1Stmt = {
  bind: (...args: any[]) => D1Stmt;
  first: <T = any>() => Promise<T | null>;
  all: <T = any>() => Promise<{ results: T[] }>;
  run: () => Promise<any>;
};

type D1Like = {
  prepare: (sql: string) => D1Stmt;
  batch: (stmts: any[]) => Promise<any>;
};

let academySchemaReady = false;

export async function ensurePartnersAcademySchema(db: D1Like): Promise<void> {
  if (academySchemaReady) return;
  await ensurePartnersLevelsSchema(db);
  await ensureAcademyLibrary(db as Database);
  await db.batch([
    db.prepare(`
      CREATE TABLE IF NOT EXISTS academy_tracks (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        track_number INTEGER NOT NULL UNIQUE,
        title_ar TEXT NOT NULL,
        title_en TEXT NOT NULL,
        description_ar TEXT NOT NULL,
        description_en TEXT NOT NULL,
        icon_key TEXT NOT NULL DEFAULT 'book',
        difficulty TEXT NOT NULL DEFAULT 'beginner',
        estimated_minutes INTEGER NOT NULL DEFAULT 15,
        is_published INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT DEFAULT (datetime('now'))
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS academy_articles (
        id TEXT PRIMARY KEY,
        track_id TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        title_ar TEXT NOT NULL,
        title_en TEXT NOT NULL,
        summary_ar TEXT NOT NULL,
        summary_en TEXT NOT NULL,
        content_ar TEXT NOT NULL,
        content_en TEXT NOT NULL,
        reading_minutes INTEGER NOT NULL DEFAULT 5,
        difficulty TEXT NOT NULL DEFAULT 'beginner',
        dynamic_widgets_json TEXT DEFAULT '[]',
        is_new INTEGER NOT NULL DEFAULT 0,
        is_published INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT DEFAULT (datetime('now'))
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS academy_article_progress (
        id TEXT PRIMARY KEY,
        partner_id TEXT NOT NULL,
        article_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'in_progress',
        scroll_percent INTEGER NOT NULL DEFAULT 0,
        last_position REAL NOT NULL DEFAULT 0,
        active_seconds INTEGER NOT NULL DEFAULT 0,
        started_at TEXT DEFAULT (datetime('now')),
        last_opened_at TEXT DEFAULT (datetime('now')),
        completed_at TEXT,
        UNIQUE(partner_id, article_id)
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS academy_bookmarks (
        id TEXT PRIMARY KEY,
        partner_id TEXT NOT NULL,
        article_id TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now')),
        UNIQUE(partner_id, article_id)
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS academy_quizzes (
        id TEXT PRIMARY KEY,
        track_id TEXT NOT NULL UNIQUE,
        title_ar TEXT NOT NULL,
        title_en TEXT NOT NULL,
        passing_score INTEGER NOT NULL DEFAULT 70,
        is_published INTEGER NOT NULL DEFAULT 1,
        updated_at TEXT DEFAULT (datetime('now'))
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS academy_quiz_questions (
        id TEXT PRIMARY KEY,
        quiz_id TEXT NOT NULL,
        question_type TEXT NOT NULL DEFAULT 'mcq',
        prompt_ar TEXT NOT NULL,
        prompt_en TEXT NOT NULL,
        options_json TEXT NOT NULL,
        correct_option_id TEXT NOT NULL,
        explanation_ar TEXT NOT NULL,
        explanation_en TEXT NOT NULL,
        review_article_slug TEXT,
        sort_order INTEGER NOT NULL DEFAULT 1
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS academy_quiz_attempts (
        id TEXT PRIMARY KEY,
        partner_id TEXT NOT NULL,
        quiz_id TEXT NOT NULL,
        score_percent INTEGER NOT NULL,
        correct_count INTEGER NOT NULL,
        total_questions INTEGER NOT NULL,
        passed INTEGER NOT NULL DEFAULT 0,
        answers_json TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now'))
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS academy_certificates (
        id TEXT PRIMARY KEY,
        partner_id TEXT NOT NULL,
        track_id TEXT NOT NULL,
        certificate_code TEXT NOT NULL UNIQUE,
        best_score INTEGER NOT NULL,
        issued_at TEXT DEFAULT (datetime('now')),
        UNIQUE(partner_id, track_id)
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS academy_scripts (
        id TEXT PRIMARY KEY,
        channel TEXT NOT NULL,
        stage TEXT NOT NULL DEFAULT 'first_contact',
        industry TEXT NOT NULL DEFAULT 'general',
        title_ar TEXT NOT NULL,
        title_en TEXT NOT NULL,
        body_ar TEXT NOT NULL,
        body_en TEXT NOT NULL,
        wrong_example_ar TEXT,
        wrong_example_en TEXT,
        sort_order INTEGER NOT NULL DEFAULT 1,
        is_published INTEGER NOT NULL DEFAULT 1
      )
    `),
    db.prepare(`
      CREATE TABLE IF NOT EXISTS academy_plan_checklist_progress (
        id TEXT PRIMARY KEY,
        partner_id TEXT NOT NULL,
        item_key TEXT NOT NULL,
        week_number INTEGER NOT NULL,
        custom_target INTEGER,
        is_completed INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT DEFAULT (datetime('now')),
        UNIQUE(partner_id, item_key)
      )
    `),
  ]);

  // Idempotent seed for all 12 tracks, articles, quizzes, and marketing scripts
  const trackCount = await db.prepare('SELECT COUNT(*) AS cnt FROM academy_tracks').first<{ cnt: number }>();
  if (!trackCount || Number(trackCount.cnt) === 0) {
    const stmts: any[] = [];
    for (const t of ACADEMY_TRACKS_SEED) {
      stmts.push(
        db
          .prepare(`
            INSERT OR IGNORE INTO academy_tracks (
              id, slug, track_number, title_ar, title_en, description_ar, description_en,
              icon_key, difficulty, estimated_minutes, is_published, sort_order
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
          `)
          .bind(t.id, t.slug, t.track_number, t.title_ar, t.title_en, t.description_ar, t.description_en, t.icon_key, t.difficulty, t.estimated_minutes, t.track_number)
      );
    }
    for (const a of ACADEMY_ARTICLES_SEED) {
      stmts.push(
        db
          .prepare(`
            INSERT OR IGNORE INTO academy_articles (
              id, track_id, slug, title_ar, title_en, summary_ar, summary_en,
              content_ar, content_en, reading_minutes, difficulty, dynamic_widgets_json,
              is_new, is_published, sort_order
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
          `)
          .bind(
            a.id, a.track_id, a.slug, a.title_ar, a.title_en, a.summary_ar, a.summary_en,
            a.content_ar, a.content_en, a.reading_minutes, a.difficulty,
            JSON.stringify(a.dynamic_widgets || []), a.is_new ? 1 : 0, a.sort_order
          )
      );
    }
    for (const q of ACADEMY_QUIZZES_SEED) {
      stmts.push(
        db
          .prepare(`
            INSERT OR IGNORE INTO academy_quizzes (id, track_id, title_ar, title_en, passing_score, is_published)
            VALUES (?, ?, ?, ?, ?, 1)
          `)
          .bind(q.id, q.track_id, q.title_ar, q.title_en, q.passing_score)
      );
      q.questions.forEach((qq, idx) => {
        stmts.push(
          db
            .prepare(`
              INSERT OR IGNORE INTO academy_quiz_questions (
                id, quiz_id, question_type, prompt_ar, prompt_en, options_json,
                correct_option_id, explanation_ar, explanation_en, review_article_slug, sort_order
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `)
            .bind(
              qq.id, q.id, qq.question_type, qq.prompt_ar, qq.prompt_en,
              JSON.stringify(qq.options), qq.correct_option_id,
              qq.explanation_ar, qq.explanation_en, qq.review_article_slug, idx + 1
            )
        );
      });
    }
    ACADEMY_SCRIPTS_SEED.forEach((s, idx) => {
      stmts.push(
        db
          .prepare(`
            INSERT OR IGNORE INTO academy_scripts (
              id, channel, stage, industry, title_ar, title_en, body_ar, body_en,
              wrong_example_ar, wrong_example_en, sort_order, is_published
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
          `)
          .bind(
            s.id, s.channel, s.stage, s.industry, s.title_ar, s.title_en, s.body_ar, s.body_en,
            s.wrong_example_ar || null, s.wrong_example_en || null, idx + 1
          )
      );
    });
    await db.batch(stmts);
  }
  academySchemaReady = true;
}

export async function getLiveAcademyDynamicData(db: D1Like) {
  const [levels, settings] = await Promise.all([
    listPartnerLevels(db),
    getPartnerSystemSettings(db),
  ]);

  let portfolioItems: Array<{ slug: string; title_ar: string; title_en: string; category: string }> = [];
  try {
    const pRows = await db
      .prepare("SELECT slug, title, title_en, category FROM projects WHERE is_published = 1 ORDER BY sort_order ASC, created_at DESC LIMIT 6")
      .all<any>();
    portfolioItems = (pRows.results || []).map((r: any) => ({
      slug: String(r.slug || ''),
      title_ar: String(r.title || ''),
      title_en: String(r.title_en || r.title || ''),
      category: String(r.category || ''),
    }));
  } catch {
    portfolioItems = [];
  }

  // Live central Matjari pricing — ZERO hardcoded prices inside articles!
  const matjariPlans = (['basic', 'silver', 'gold'] as const).map((id) => {
    const p = STORE_PLANS[id];
    return {
      id: p.id,
      name_ar: p.nameAr,
      name_en: p.nameEn,
      monthly_price_egp: p.monthlyPrice,
      product_limit: p.activeProductLimit,
      staff_seats: p.nonOwnerStaffLimit,
      csv_import: p.csvImport,
      reports: p.salesReports,
      order_export: p.orderExport,
    };
  });

  return {
    matjari_plans: matjariPlans,
    trial_days: 14,
    sales_commission_percent: 0,
    themes_count: 5,
    partner_levels: levels,
    withdrawal_methods: settings.withdrawal_methods.filter((m) => m.enabled),
    review_hold_days: settings.review_hold_days,
    portfolio_items: portfolioItems,
  };
}

export async function getAcademyOverviewForPartner(db: D1Like, partnerId: string, referralUrl: string) {
  await ensurePartnersAcademySchema(db);
  const [tracksRes, articlesRes, progressRes, bookmarksRes, quizzesRes, questionsRes, attemptsRes, certsRes, scriptsRes, checklistRes, liveData] =
    await Promise.all([
      db.prepare('SELECT * FROM academy_tracks WHERE is_published = 1 ORDER BY sort_order ASC, track_number ASC').all<any>(),
      db.prepare('SELECT * FROM academy_articles WHERE is_published = 1 ORDER BY sort_order ASC, id ASC').all<any>(),
      db.prepare('SELECT * FROM academy_article_progress WHERE partner_id = ?').bind(partnerId).all<any>(),
      db.prepare('SELECT article_id, created_at FROM academy_bookmarks WHERE partner_id = ?').bind(partnerId).all<any>(),
      db.prepare('SELECT q.* FROM academy_quizzes q JOIN academy_released_quizzes r ON r.quiz_id=q.id WHERE q.is_published = 1').all<any>(),
      db.prepare('SELECT id, quiz_id, question_type, prompt_ar, prompt_en, options_json, review_article_slug, sort_order FROM academy_quiz_questions ORDER BY sort_order ASC').all<any>(),
      db.prepare('SELECT * FROM academy_quiz_attempts WHERE partner_id = ? ORDER BY created_at DESC LIMIT 50').bind(partnerId).all<any>(),
      db.prepare('SELECT * FROM academy_certificates WHERE partner_id = ? ORDER BY issued_at DESC').bind(partnerId).all<any>(),
      db.prepare('SELECT * FROM academy_scripts WHERE is_published = 1 ORDER BY sort_order ASC').all<any>(),
      db.prepare('SELECT * FROM academy_plan_checklist_progress WHERE partner_id = ?').bind(partnerId).all<any>(),
      getLiveAcademyDynamicData(db),
    ]);

  const progressMap = new Map<string, any>();
  for (const p of progressRes.results || []) progressMap.set(String(p.article_id), p);
  const bookmarkSet = new Set((bookmarksRes.results || []).map((b: any) => String(b.article_id)));

  const articles = (articlesRes.results || []).map((a: any) => {
    const prog = progressMap.get(String(a.id));
    let dynamicWidgets: string[] = [];
    try {
      dynamicWidgets = JSON.parse(a.dynamic_widgets_json || '[]');
    } catch {
      dynamicWidgets = [];
    }
    return {
      id: String(a.id),
      track_id: String(a.track_id),
      slug: String(a.slug),
      title_ar: String(a.title_ar),
      title_en: String(a.title_en),
      summary_ar: String(a.summary_ar),
      summary_en: String(a.summary_en),
      content_ar: String(a.content_ar),
      content_en: String(a.content_en),
      reading_minutes: Number(a.reading_minutes || 5),
      difficulty: String(a.difficulty || 'beginner'),
      dynamic_widgets: dynamicWidgets,
      is_new: Number(a.is_new || 0) === 1 && !prog,
      bookmarked: bookmarkSet.has(String(a.id)),
      progress: prog
        ? {
            status: String(prog.status),
            scroll_percent: Number(prog.scroll_percent || 0),
            last_position: Number(prog.last_position || 0),
            active_seconds: Number(prog.active_seconds || 0),
            started_at: prog.started_at,
            last_opened_at: prog.last_opened_at,
            completed_at: prog.completed_at,
          }
        : null,
    };
  });

  const tracks = (tracksRes.results || []).map((t: any) => {
    const tArticles = articles.filter((a) => a.track_id === String(t.id));
    const completedCount = tArticles.filter((a) => a.progress?.status === 'completed').length;
    return {
      id: String(t.id),
      slug: String(t.slug),
      track_number: Number(t.track_number),
      title_ar: String(t.title_ar),
      title_en: String(t.title_en),
      description_ar: String(t.description_ar),
      description_en: String(t.description_en),
      icon_key: String(t.icon_key || 'book'),
      difficulty: String(t.difficulty || 'beginner'),
      estimated_minutes: Number(t.estimated_minutes || 15),
      articles_count: tArticles.length,
      completed_count: completedCount,
      progress_percent: tArticles.length ? Math.round((completedCount / tArticles.length) * 100) : 0,
      has_new: tArticles.some((a) => a.is_new),
    };
  });

  const totalArticles = articles.length;
  const completedArticles = articles.filter((a) => a.progress?.status === 'completed').length;
  const inProgressArticles = articles.filter((a) => a.progress?.status === 'in_progress').length;
  const remainingMinutes = articles
    .filter((a) => a.progress?.status !== 'completed')
    .reduce((sum, a) => sum + a.reading_minutes, 0);
  const lastOpenedArticle =
    [...articles]
      .filter((a) => a.progress?.last_opened_at)
      .sort((a, b) => String(b.progress?.last_opened_at || '').localeCompare(String(a.progress?.last_opened_at || '')))[0] || null;

  const questionsByQuiz = new Map<string, any[]>();
  for (const q of questionsRes.results || []) {
    const qid = String(q.quiz_id);
    if (!questionsByQuiz.has(qid)) questionsByQuiz.set(qid, []);
    let opts: any[] = [];
    try {
      opts = JSON.parse(q.options_json || '[]');
    } catch {
      opts = [];
    }
    questionsByQuiz.get(qid)!.push({
      id: String(q.id),
      question_type: String(q.question_type),
      prompt_ar: String(q.prompt_ar),
      prompt_en: String(q.prompt_en),
      options: opts,
      review_article_slug: q.review_article_slug || null,
    });
  }

  const attempts = attemptsRes.results || [];
  const quizzes = (quizzesRes.results || []).map((qz: any) => {
    const qid = String(qz.id);
    const mine = attempts.filter((a: any) => String(a.quiz_id) === qid);
    const bestScore = mine.reduce((m: number, a: any) => Math.max(m, Number(a.score_percent || 0)), 0);
    return {
      id: qid,
      track_id: String(qz.track_id),
      title_ar: String(qz.title_ar),
      title_en: String(qz.title_en),
      passing_score: Number(qz.passing_score || 70),
      questions: questionsByQuiz.get(qid) || [],
      attempts_count: mine.length,
      best_score: mine.length ? bestScore : null,
      passed: mine.some((a: any) => Number(a.passed) === 1),
    };
  });

  // Inject authenticated partner's real referral URL into ready marketing scripts
  const scripts = [...internalScriptExamples, ...(scriptsRes.results || [])].map((s: any) => ({
    id: String(s.id),
    channel: String(s.channel),
    stage: String(s.stage),
    industry: String(s.industry),
    title_ar: String(s.title_ar),
    title_en: String(s.title_en),
    body_ar: String(s.body_ar).replace(/\[رابط_الإحالة\]/g, referralUrl),
    body_en: String(s.body_en).replace(/\[REFERRAL_LINK\]/g, referralUrl),
    wrong_example_ar: s.wrong_example_ar ? String(s.wrong_example_ar).replace(/\[رابط_الإحالة\]/g, referralUrl) : null,
    wrong_example_en: s.wrong_example_en ? String(s.wrong_example_en).replace(/\[REFERRAL_LINK\]/g, referralUrl) : null,
  }));

  const checklistProgressMap = new Map<string, any>();
  for (const c of checklistRes.results || []) checklistProgressMap.set(String(c.item_key), c);
  const checklist = ACADEMY_30_DAY_CHECKLIST.map((item) => {
    const saved = checklistProgressMap.get(item.key);
    return {
      ...item,
      custom_target: saved?.custom_target !== null && saved?.custom_target !== undefined ? Number(saved.custom_target) : item.default_target,
      is_completed: Number(saved?.is_completed || 0) === 1,
    };
  });

  return {
    stats: {
      total_articles: totalArticles,
      completed_articles: completedArticles,
      in_progress_articles: inProgressArticles,
      new_articles_count: articles.filter((a) => a.is_new).length,
      bookmarked_count: bookmarkSet.size,
      completion_percent: totalArticles ? Math.round((completedArticles / totalArticles) * 100) : 0,
      remaining_minutes: remainingMinutes,
      certificates_count: (certsRes.results || []).length,
    },
    last_article: lastOpenedArticle
      ? { id: lastOpenedArticle.id, slug: lastOpenedArticle.slug, title_ar: lastOpenedArticle.title_ar, title_en: lastOpenedArticle.title_en, track_id: lastOpenedArticle.track_id }
      : null,
    tracks,
    articles,
    quizzes,
    certificates: certsRes.results || [],
    scripts,
    checklist,
    live_data: liveData,
  };
}

export async function saveAcademyArticleProgress(
  db: D1Like,
  partnerId: string,
  input: {
    articleId: string;
    markCompleted?: boolean;
    scrollPercent?: number;
    lastPosition?: number;
    activeSecondsDelta?: number;
  }
) {
  await ensurePartnersAcademySchema(db);
  const article = await db.prepare('SELECT id FROM academy_articles WHERE id=? AND is_published=1').bind(input.articleId).first();
  if (!article) return null;
  const bounded = (value: number | undefined, maximum: number) =>
    Number.isFinite(value) ? Math.min(maximum, Math.max(0, Math.round(value!))) : 0;
  const scroll = input.markCompleted === true ? 100 : bounded(input.scrollPercent, 100);
  const seconds = bounded(input.activeSecondsDelta, 300);
  const status = input.markCompleted === true ? 'completed' : 'in_progress';
  const completedAt = input.markCompleted === true ? new Date().toISOString() : null;

  return await db.prepare(`
    INSERT INTO academy_article_progress (
      id, partner_id, article_id, status, scroll_percent, last_position, active_seconds,
      started_at, last_opened_at, completed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'), ?)
    ON CONFLICT(partner_id, article_id) DO UPDATE SET
      status = CASE WHEN academy_article_progress.status='completed' THEN 'completed' ELSE excluded.status END,
      scroll_percent = MAX(academy_article_progress.scroll_percent,excluded.scroll_percent),
      last_position = MAX(academy_article_progress.last_position,excluded.last_position),
      active_seconds = academy_article_progress.active_seconds + excluded.active_seconds,
      last_opened_at = datetime('now'),
      completed_at = COALESCE(academy_article_progress.completed_at, excluded.completed_at)
    RETURNING status,scroll_percent,active_seconds,completed_at
  `).bind('aap-'+crypto.randomUUID().slice(0,12),partnerId,input.articleId,status,scroll,bounded(input.lastPosition,1000000),seconds,completedAt).first();
}

export async function toggleAcademyBookmark(db: D1Like, partnerId: string, articleId: string): Promise<{ bookmarked: boolean }> {
  await ensurePartnersAcademySchema(db);
  const existing = await db
    .prepare('SELECT id FROM academy_bookmarks WHERE partner_id = ? AND article_id = ? LIMIT 1')
    .bind(partnerId, articleId)
    .first<{ id: string }>();
  if (existing) {
    await db.prepare('DELETE FROM academy_bookmarks WHERE id = ?').bind(existing.id).run();
    return { bookmarked: false };
  }
  await db
    .prepare('INSERT OR IGNORE INTO academy_bookmarks (id, partner_id, article_id) VALUES (?, ?, ?)')
    .bind(`abm-${crypto.randomUUID().slice(0, 12)}`, partnerId, articleId)
    .run();
  return { bookmarked: true };
}

/**
 * ACAD-008: Server-graded quiz submission + internal certificate issuance.
 * STRICTLY ISOLATED from partner_levels & partner_commissions (zero financial changes!).
 */
export async function submitAcademyQuizAttempt(
  db: D1Like,
  partnerId: string,
  quizId: string,
  answers: Record<string, string>
) {
  await ensurePartnersAcademySchema(db);
  const quiz = await db.prepare('SELECT q.* FROM academy_quizzes q JOIN academy_released_quizzes r ON r.quiz_id=q.id WHERE q.id = ? AND q.is_published = 1 LIMIT 1').bind(quizId).first<any>();
  if (!quiz) return { ok: false, status: 404, error: 'الاختبار غير موجود' };

  const qRes = await db
    .prepare('SELECT * FROM academy_quiz_questions WHERE quiz_id = ? ORDER BY sort_order ASC')
    .bind(quizId)
    .all<any>();
  const questions = qRes.results || [];
  if (!questions.length) return { ok: false, status: 400, error: 'لا توجد أسئلة في هذا الاختبار' };

  let correctCount = 0;
  const feedback = questions.map((q: any) => {
    const chosen = String(answers[String(q.id)] || '');
    const isCorrect = chosen === String(q.correct_option_id);
    if (isCorrect) correctCount += 1;
    return {
      question_id: String(q.id),
      chosen_option_id: chosen,
      correct_option_id: String(q.correct_option_id),
      is_correct: isCorrect,
      explanation_ar: String(q.explanation_ar),
      explanation_en: String(q.explanation_en),
      review_article_slug: q.review_article_slug || null,
    };
  });

  const scorePercent = Math.round((correctCount / questions.length) * 100);
  const passed = scorePercent >= Number(quiz.passing_score || 70);

  const attemptId = 'aqa-' + crypto.randomUUID();
  await db.batch([
    db
      .prepare(`
        INSERT INTO academy_quiz_attempts (
          id, partner_id, quiz_id, score_percent, correct_count, total_questions, passed, answers_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        attemptId,
        partnerId,
        quizId,
        scorePercent,
        correctCount,
        questions.length,
        passed ? 1 : 0,
        JSON.stringify(answers)
      ),
    academyResult(db as Database, partnerId, attemptId, scorePercent, passed),
  ]);

  let certificateCode: string | null = null;
  if (passed) {
    const existingCert = await db
      .prepare('SELECT certificate_code, best_score FROM academy_certificates WHERE partner_id = ? AND track_id = ? LIMIT 1')
      .bind(partnerId, quiz.track_id)
      .first<{ certificate_code: string; best_score: number }>();
    if (existingCert) {
      certificateCode = existingCert.certificate_code;
      if (scorePercent > existingCert.best_score) {
        await db
          .prepare('UPDATE academy_certificates SET best_score = ? WHERE partner_id = ? AND track_id = ?')
          .bind(scorePercent, partnerId, quiz.track_id)
          .run();
      }
    } else {
      certificateCode = `DAIDAR-ACAD-${crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()}`;
      await db
        .prepare(`
          INSERT OR IGNORE INTO academy_certificates (id, partner_id, track_id, certificate_code, best_score)
          VALUES (?, ?, ?, ?, ?)
        `)
        .bind(`acrt-${crypto.randomUUID().slice(0, 12)}`, partnerId, quiz.track_id, certificateCode, scorePercent)
        .run();
    }
  }

  return {
    ok: true,
    status: 200,
    result: {
      quiz_id: quizId,
      score_percent: scorePercent,
      correct_count: correctCount,
      total_questions: questions.length,
      passing_score: Number(quiz.passing_score || 70),
      passed,
      certificate_code: certificateCode,
      feedback,
    },
  };
}

export async function updateAcademyChecklistItem(
  db: D1Like,
  partnerId: string,
  input: { itemKey: string; isCompleted?: boolean; customTarget?: number }
) {
  await ensurePartnersAcademySchema(db);
  const def = ACADEMY_30_DAY_CHECKLIST.find((i) => i.key === input.itemKey);
  if (!def) return { ok: false, status: 400, error: 'عنصر الخطة غير صالح' };

  const existing = await db
    .prepare('SELECT * FROM academy_plan_checklist_progress WHERE partner_id = ? AND item_key = ? LIMIT 1')
    .bind(partnerId, input.itemKey)
    .first<any>();

  const completed = typeof input.isCompleted === 'boolean' ? (input.isCompleted ? 1 : 0) : Number(existing?.is_completed || 0);
  const target =
    typeof input.customTarget === 'number' && Number.isFinite(input.customTarget) && input.customTarget >= 1 && input.customTarget <= 500
      ? Math.round(input.customTarget)
      : existing?.custom_target !== null && existing?.custom_target !== undefined
        ? Number(existing.custom_target)
        : def.default_target;

  await db
    .prepare(`
      INSERT INTO academy_plan_checklist_progress (id, partner_id, item_key, week_number, custom_target, is_completed, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(partner_id, item_key) DO UPDATE SET
        custom_target = excluded.custom_target,
        is_completed = excluded.is_completed,
        updated_at = datetime('now')
    `)
    .bind(`acp-${crypto.randomUUID().slice(0, 12)}`, partnerId, def.key, def.week, target, completed)
    .run();

  return { ok: true, status: 200, item_key: def.key, is_completed: completed === 1, custom_target: target };
}

export async function getAdminAcademyOverview(db: D1Like) {
  await ensurePartnersAcademySchema(db);
  const [tracksRes, articlesRes, scriptsRes, statsRow, legacyExams] = await Promise.all([
    db.prepare('SELECT * FROM academy_tracks ORDER BY sort_order ASC, track_number ASC').all<any>(),
    db.prepare('SELECT id, track_id, slug, title_ar, title_en, summary_ar, summary_en, content_ar, content_en, reading_minutes, difficulty, is_new, is_published, sort_order, updated_at FROM academy_articles ORDER BY track_id ASC, sort_order ASC').all<any>(),
    db.prepare('SELECT * FROM academy_scripts ORDER BY sort_order ASC').all<any>(),
    db.prepare(`
      SELECT
        (SELECT COUNT(DISTINCT partner_id) FROM academy_article_progress) AS active_learners,
        (SELECT COUNT(*) FROM academy_article_progress WHERE status = 'completed') AS total_completions,
        (SELECT COUNT(*) FROM academy_quiz_attempts WHERE passed = 1) AS passed_quizzes,
        (SELECT COUNT(*) FROM academy_certificates) AS issued_certificates
    `).first<any>(),
    db.prepare('SELECT q.id,q.title_ar,q.title_en,CASE WHEN r.quiz_id IS NULL THEN 0 ELSE 1 END AS published FROM academy_quizzes q LEFT JOIN academy_released_quizzes r ON r.quiz_id=q.id WHERE q.is_published=1').all<any>(),
  ]);

  return {
    legacy_exams: legacyExams.results,
    learning_stats: {
      active_learners: Number(statsRow?.active_learners || 0),
      total_completions: Number(statsRow?.total_completions || 0),
      passed_quizzes: Number(statsRow?.passed_quizzes || 0),
      issued_certificates: Number(statsRow?.issued_certificates || 0),
    },
    tracks: tracksRes.results || [],
    articles: articlesRes.results || [],
    scripts: scriptsRes.results || [],
  };
}

export async function adminUpsertAcademyArticle(
  db: D1Like,
  input: {
    id?: string;
    track_id: string;
    slug: string;
    title_ar: string;
    title_en: string;
    summary_ar: string;
    summary_en: string;
    content_ar: string;
    content_en: string;
    reading_minutes?: number;
    difficulty?: string;
    is_published?: boolean;
    is_new?: boolean;
  }
) {
  await ensurePartnersAcademySchema(db);
  if (!input.track_id || !input.slug?.trim() || !input.title_ar?.trim() || !input.content_ar?.trim()) {
    return { ok: false, status: 400, error: 'أكمل حقول المسار والرابط والعنوان والمحتوى.' };
  }
  const cleanSlug = input.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 80);
  const id = input.id?.trim() || `art-${crypto.randomUUID().slice(0, 10)}`;
  const minutes = Math.min(60, Math.max(1, Math.round(Number(input.reading_minutes || 6))));
  const diff = ['beginner', 'intermediate', 'advanced'].includes(String(input.difficulty)) ? String(input.difficulty) : 'beginner';

  const article = db
    .prepare(`
      INSERT INTO academy_articles (
        id, track_id, slug, title_ar, title_en, summary_ar, summary_en,
        content_ar, content_en, reading_minutes, difficulty, is_new, is_published, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        track_id = excluded.track_id,
        slug = excluded.slug,
        title_ar = excluded.title_ar,
        title_en = excluded.title_en,
        summary_ar = excluded.summary_ar,
        summary_en = excluded.summary_en,
        content_ar = excluded.content_ar,
        content_en = excluded.content_en,
        reading_minutes = excluded.reading_minutes,
        difficulty = excluded.difficulty,
        is_new = excluded.is_new,
        is_published = excluded.is_published,
        updated_at = datetime('now')
    `)
    .bind(
      id,
      input.track_id,
      cleanSlug,
      input.title_ar.trim(),
      (input.title_en || input.title_ar).trim(),
      (input.summary_ar || '').trim(),
      (input.summary_en || input.summary_ar || '').trim(),
      input.content_ar.trim(),
      (input.content_en || input.content_ar).trim(),
      minutes,
      diff,
      input.is_new ? 1 : 0,
      input.is_published === false ? 0 : 1
    );
  await db.batch([article, ...(input.is_new && input.is_published !== false
    ? [academyPublication(db as Database, 'article:' + id, input.title_ar.trim(), (input.title_en || input.title_ar).trim())]
    : [])]);

  return { ok: true, status: 200, id, slug: cleanSlug };
}

export async function getAcademyLearnerProgress(db: D1Like) {
  await ensurePartnersAcademySchema(db);
  const [learners, reading, attempts] = await Promise.all([
    db.prepare(`SELECT 'partner' AS kind,id,full_name AS name,email FROM partners WHERE approval_status='approved'
      UNION ALL SELECT 'employee',id,name,email FROM employees WHERE active=1 ORDER BY name`).all(),
    db.prepare(`SELECT 'partner' AS learner_type,p.partner_id AS learner_id,a.title_ar AS title,'article' AS kind,
      CASE WHEN p.status='completed' THEN 100 ELSE p.scroll_percent END AS percent,
      CASE WHEN p.status='completed' THEN 1 ELSE 0 END AS completed,p.active_seconds AS seconds,p.last_opened_at AS last_activity
      FROM academy_article_progress p JOIN academy_articles a ON a.id=p.article_id
      UNION ALL SELECT p.learner_type,p.learner_id,b.title,'book',
      ROUND(100.0*p.completed_chapters/MAX(1,b.chapter_count)),CASE WHEN p.completed_chapters>=b.chapter_count THEN 1 ELSE 0 END,0,p.updated_at
      FROM training_book_progress p JOIN training_books b ON b.id=p.book_id ORDER BY last_activity DESC`).all(),
    db.prepare(`SELECT 'partner' AS learner_type,a.partner_id AS learner_id,q.title_ar AS title,a.score_percent AS score,a.passed,a.created_at
      FROM academy_quiz_attempts a JOIN academy_quizzes q ON q.id=a.quiz_id
      UNION ALL SELECT a.learner_type,a.learner_id,e.title,a.score,a.passed,a.created_at FROM training_exam_attempts a
      JOIN training_exams e ON e.id=a.exam_id ORDER BY created_at DESC`).all(),
  ]);
  return { learners: learners.results, reading: reading.results, attempts: attempts.results };
}
