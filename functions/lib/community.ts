// Tasks 311 & 278: Daidar Merchant Community MVP Backend Engine
// Strict XSS sanitization, PII/order-data leak guard, anti-spam rate limiting,
// 1-vote-per-user atomic DB constraint, moderation & pilot metrics.

import { json, type Env } from './store';

type CommunityDb = NonNullable<Env['DB']>;

export type CommunityPostType = 'question' | 'discussion' | 'feature_request';
export type CommunityCategory =
  | 'stores'
  | 'sales'
  | 'inventory'
  | 'marketing'
  | 'feature_ideas'
  | 'general';
export type CommunityReportReason = 'spam' | 'pii_leak' | 'abusive' | 'off_topic' | 'other';

export interface CommunityActor {
  id: string;
  displayName: string;
  isAdmin: boolean;
}

const VALID_POST_TYPES = new Set<CommunityPostType>(['question', 'discussion', 'feature_request']);
const VALID_CATEGORIES = new Set<CommunityCategory>([
  'stores',
  'sales',
  'inventory',
  'marketing',
  'feature_ideas',
  'general',
]);
const VALID_REPORT_REASONS = new Set<CommunityReportReason>([
  'spam',
  'pii_leak',
  'abusive',
  'off_topic',
  'other',
]);

// Anti-XSS: strip raw HTML tags & dangerous URI schemes; content is stored & rendered as plain text only.
export function sanitizeCommunityText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/data\s*:\s*text\/html/gi, '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .trim()
    .slice(0, maxLen);
}

// Privacy Guard (Tasks 278 & 311): Prevent accidental leakage of customer PII or order numbers.
export function detectSensitivePii(content: string): { hasPii: boolean; reasonCode: string | null } {
  // Egyptian / international mobile numbers (10-15 digits, e.g. 010/011/012/015 or +20...)
  if (/(?:\+?20\s*|0)1[0125][\s-]?\d{4}[\s-]?\d{4}\b/.test(content)) {
    return { hasPii: true, reasonCode: 'phone_number' };
  }
  // Raw email addresses
  if (/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(content)) {
    return { hasPii: true, reasonCode: 'email_address' };
  }
  // Order reference numbers or national IDs (14-digit Egyptian national ID)
  if (/\b(?:ORD|ORDER|INV)[-_#]?\d{4,}\b/i.test(content)) {
    return { hasPii: true, reasonCode: 'order_reference' };
  }
  if (/\b[23]\d{13}\b/.test(content)) {
    return { hasPii: true, reasonCode: 'national_id' };
  }
  return { hasPii: false, reasonCode: null };
}

// Anti-spam link/repetition check
export function detectSpamContent(content: string): boolean {
  const urls = content.match(/https?:\/\/\S+/gi) || [];
  if (urls.length > 2) return true;
  if (/(.)\1{14,}/.test(content)) return true;
  return false;
}

export async function ensureCommunitySchema(db: CommunityDb): Promise<void> {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS community_posts (
      id TEXT PRIMARY KEY,
      author_user_id TEXT NOT NULL,
      author_display_name TEXT NOT NULL,
      post_type TEXT NOT NULL CHECK (post_type IN ('question', 'discussion', 'feature_request')),
      category TEXT NOT NULL CHECK (category IN ('stores', 'sales', 'inventory', 'marketing', 'feature_ideas', 'general')),
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'hidden', 'deleted')),
      is_solved INTEGER NOT NULL DEFAULT 0,
      accepted_comment_id TEXT,
      votes_count INTEGER NOT NULL DEFAULT 0,
      comments_count INTEGER NOT NULL DEFAULT 0,
      first_reply_at INTEGER,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS community_comments (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      author_user_id TEXT NOT NULL,
      author_display_name TEXT NOT NULL,
      body TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'hidden', 'deleted')),
      is_solution INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS community_votes (
      post_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (post_id, user_id)
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS community_reports (
      id TEXT PRIMARY KEY,
      target_type TEXT NOT NULL CHECK (target_type IN ('post', 'comment')),
      target_id TEXT NOT NULL,
      reporter_user_id TEXT NOT NULL,
      reason TEXT NOT NULL CHECK (reason IN ('spam', 'pii_leak', 'abusive', 'off_topic', 'other')),
      details TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
      reviewed_by TEXT,
      reviewed_at INTEGER,
      created_at INTEGER NOT NULL,
      UNIQUE (target_type, target_id, reporter_user_id)
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS community_bans (
      user_id TEXT PRIMARY KEY,
      reason TEXT NOT NULL,
      banned_by TEXT NOT NULL,
      expires_at INTEGER,
      created_at INTEGER NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS community_rate_limits (
      rate_key TEXT PRIMARY KEY,
      attempts INTEGER NOT NULL DEFAULT 0,
      window_reset_at INTEGER NOT NULL
    )`),
  ]);
}

async function checkBan(db: CommunityDb, userId: string, now: number): Promise<string | null> {
  const ban = await db
    .prepare('SELECT reason, expires_at FROM community_bans WHERE user_id = ?')
    .bind(userId)
    .first<{ reason: string; expires_at: number | null }>();
  if (!ban) return null;
  if (ban.expires_at !== null && ban.expires_at <= now) {
    await db.prepare('DELETE FROM community_bans WHERE user_id = ?').bind(userId).run();
    return null;
  }
  return ban.reason || 'Suspended by moderator';
}

async function enforceRateLimit(
  db: CommunityDb,
  userId: string,
  action: 'post' | 'comment' | 'report',
  maxAttempts: number,
  windowMs: number,
  now: number
): Promise<boolean> {
  const bucket = Math.floor(now / windowMs);
  const key = `comm:${action}:${userId}:${bucket}`;
  await db
    .prepare(
      'INSERT INTO community_rate_limits(rate_key, attempts, window_reset_at) VALUES(?, 1, ?) ON CONFLICT(rate_key) DO UPDATE SET attempts = attempts + 1'
    )
    .bind(key, now + windowMs)
    .run();
  const row = await db
    .prepare('SELECT attempts FROM community_rate_limits WHERE rate_key = ?')
    .bind(key)
    .first<{ attempts: number }>();
  return (row?.attempts || 0) <= maxAttempts;
}

export function publicDisplayName(rawName: string): string {
  const clean = sanitizeCommunityText(rawName, 60);
  if (!clean || clean.includes('@')) return 'عضو دعيدر';
  return clean;
}

async function readJsonBody(request: Request): Promise<Record<string, unknown>> {
  const raw = await request.text();
  if (raw.length > 24000) throw new Error('PAYLOAD_TOO_LARGE');
  const parsed = raw ? JSON.parse(raw) : {};
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
  return parsed as Record<string, unknown>;
}

export async function handleCommunityRequest(
  request: Request,
  env: Env,
  actor: CommunityActor | null
): Promise<Response> {
  if (!env.DB) return json({ error: 'قاعدة بيانات المجتمع غير متاحة حاليًا.' }, 503);
  const db = env.DB;
  await ensureCommunitySchema(db);

  const url = new URL(request.url);
  const subPath = url.pathname.replace(/^\/api\/community\/?/, '').replace(/\/$/, '');
  const now = Date.now();

  // Closed merchant community (Task 278): All read/write APIs require an authenticated Hub member.
  if (!actor) {
    return json({ error: 'سجّل الدخول بحساب دعيدر للوصول إلى مجتمع التجار.' }, 401);
  }

  // ── GET /api/community/posts ──
  if (subPath === 'posts' && request.method === 'GET') {
    const q = sanitizeCommunityText(url.searchParams.get('q') || '', 120).toLowerCase();
    const category = url.searchParams.get('category') || '';
    const postType = url.searchParams.get('type') || '';
    const sort = url.searchParams.get('sort') || 'newest';
    const includeHidden = actor.isAdmin && url.searchParams.get('include_hidden') === '1';

    const where: string[] = [includeHidden ? "p.status IN ('published', 'hidden')" : "p.status = 'published'"];
    const binds: unknown[] = [];

    if (category && VALID_CATEGORIES.has(category as CommunityCategory)) {
      where.push('p.category = ?');
      binds.push(category);
    }
    if (postType && VALID_POST_TYPES.has(postType as CommunityPostType)) {
      where.push('p.post_type = ?');
      binds.push(postType);
    }
    if (q) {
      where.push('(LOWER(p.title) LIKE ? OR LOWER(p.body) LIKE ?)');
      binds.push(`%${q}%`, `%${q}%`);
    }

    const orderBy =
      sort === 'votes'
        ? 'p.votes_count DESC, p.created_at DESC'
        : sort === 'solved'
        ? 'p.is_solved DESC, p.created_at DESC'
        : 'p.created_at DESC';

    const rows = await db
      .prepare(
        `SELECT p.id, p.author_user_id, p.author_display_name, p.post_type, p.category,
                p.title, p.body, p.status, p.is_solved, p.accepted_comment_id,
                p.votes_count, p.comments_count, p.created_at, p.updated_at,
                CASE WHEN v.user_id IS NOT NULL THEN 1 ELSE 0 END AS has_voted
         FROM community_posts p
         LEFT JOIN community_votes v ON v.post_id = p.id AND v.user_id = ?
         WHERE ${where.join(' AND ')}
         ORDER BY ${orderBy}
         LIMIT 50`
      )
      .bind(actor.id, ...binds)
      .all<Record<string, unknown>>();

    const posts = (rows.results || []).map((r) => ({
      id: r.id,
      author_display_name: r.author_display_name,
      is_owner: r.author_user_id === actor.id,
      post_type: r.post_type,
      category: r.category,
      title: r.title,
      body: r.body,
      status: r.status,
      is_solved: Boolean(r.is_solved),
      accepted_comment_id: r.accepted_comment_id || null,
      votes_count: Number(r.votes_count || 0),
      comments_count: Number(r.comments_count || 0),
      has_voted: Boolean(r.has_voted),
      created_at: r.created_at,
      updated_at: r.updated_at,
    }));

    return json({ posts, is_admin: actor.isAdmin });
  }

  // ── POST /api/community/posts ──
  if (subPath === 'posts' && request.method === 'POST') {
    const banReason = await checkBan(db, actor.id, now);
    if (banReason) {
      return json({ error: `تم تقييد المشاركة في المجتمع مؤقتًا: ${banReason}` }, 403);
    }

    let body: Record<string, unknown>;
    try {
      body = await readJsonBody(request);
    } catch {
      return json({ error: 'حجم الطلب غير صالح.' }, 400);
    }

    const postType = String(body.post_type || 'question') as CommunityPostType;
    const category = String(body.category || 'general') as CommunityCategory;
    const title = sanitizeCommunityText(body.title, 140);
    const content = sanitizeCommunityText(body.body, 3000);

    if (!VALID_POST_TYPES.has(postType)) {
      return json({ error: 'نوع المشاركة غير صالح.' }, 422);
    }
    if (!VALID_CATEGORIES.has(category)) {
      return json({ error: 'التصنيف غير صالح.' }, 422);
    }
    if (title.length < 5 || content.length < 15) {
      return json({ error: 'اكتب عنوانًا واضحًا (5 أحرف على الأقل) وتفاصيل كافية (15 حرفًا على الأقل).' }, 422);
    }

    const pii = detectSensitivePii(`${title}\n${content}`);
    if (pii.hasPii) {
      return json(
        {
          error:
            'لأمان عملائك وخصوصية نشاطك، يمنع نشر أرقام هواتف أو بريد إلكتروني أو أرقام طلبات أو أرقام قومية داخل المجتمع.',
          code: 'pii_blocked',
          pii_type: pii.reasonCode,
        },
        422
      );
    }

    if (detectSpamContent(`${title}\n${content}`)) {
      return json({ error: 'المحتوى يحتوي على روابط كثيرة أو تكرار يشبه الرسائل المزعجة.' }, 422);
    }

    // Duplicate recent post guard (same author + same title within 10 min)
    const dup = await db
      .prepare(
        "SELECT id FROM community_posts WHERE author_user_id = ? AND LOWER(title) = LOWER(?) AND created_at > ? AND status != 'deleted'"
      )
      .bind(actor.id, title, now - 10 * 60 * 1000)
      .first();
    if (dup) {
      return json({ error: 'تم نشر موضوع بنفس العنوان للتو.' }, 409);
    }

    const allowed = await enforceRateLimit(db, actor.id, 'post', 5, 15 * 60 * 1000, now);
    if (!allowed) {
      return json({ error: 'تجاوزت الحد المسموح للنشر السريع. حاول بعد 15 دقيقة.' }, 429);
    }

    const id = crypto.randomUUID();
    const displayName = publicDisplayName(actor.displayName);
    await db
      .prepare(
        `INSERT INTO community_posts(
          id, author_user_id, author_display_name, post_type, category, title, body,
          status, is_solved, votes_count, comments_count, created_at, updated_at
        ) VALUES(?, ?, ?, ?, ?, ?, ?, 'published', 0, 0, 0, ?, ?)`
      )
      .bind(id, actor.id, displayName, postType, category, title, content, now, now)
      .run();

    return json(
      {
        post: {
          id,
          author_display_name: displayName,
          is_owner: true,
          post_type: postType,
          category,
          title,
          body: content,
          status: 'published',
          is_solved: false,
          accepted_comment_id: null,
          votes_count: 0,
          comments_count: 0,
          has_voted: false,
          created_at: now,
          updated_at: now,
        },
      },
      201
    );
  }

  // ── POST /api/community/posts/:id/vote (1 vote per user atomic toggle) ──
  const voteMatch = subPath.match(/^posts\/([^/]+)\/vote$/);
  if (voteMatch && request.method === 'POST') {
    const postId = voteMatch[1];
    const banReason = await checkBan(db, actor.id, now);
    if (banReason) return json({ error: 'حسابك مقيد من التفاعل في المجتمع.' }, 403);

    const post = await db
      .prepare("SELECT id, status FROM community_posts WHERE id = ? AND status = 'published'")
      .bind(postId)
      .first<{ id: string }>();
    if (!post) return json({ error: 'المنشور غير موجود.' }, 404);

    const existing = await db
      .prepare('SELECT 1 AS ok FROM community_votes WHERE post_id = ? AND user_id = ?')
      .bind(postId, actor.id)
      .first();

    let voted = false;
    if (existing) {
      await db.prepare('DELETE FROM community_votes WHERE post_id = ? AND user_id = ?').bind(postId, actor.id).run();
      voted = false;
    } else {
      await db
        .prepare('INSERT OR IGNORE INTO community_votes(post_id, user_id, created_at) VALUES(?, ?, ?)')
        .bind(postId, actor.id, now)
        .run();
      voted = true;
    }

    const cntRow = await db
      .prepare('SELECT COUNT(*) AS n FROM community_votes WHERE post_id = ?')
      .bind(postId)
      .first<{ n: number }>();
    const votesCount = Number(cntRow?.n || 0);
    await db
      .prepare('UPDATE community_posts SET votes_count = ?, updated_at = ? WHERE id = ?')
      .bind(votesCount, now, postId)
      .run();

    return json({ post_id: postId, voted, votes_count: votesCount });
  }

  // ── POST /api/community/posts/:id/comments ──
  const commentPostMatch = subPath.match(/^posts\/([^/]+)\/comments$/);
  if (commentPostMatch && request.method === 'POST') {
    const postId = commentPostMatch[1];
    const banReason = await checkBan(db, actor.id, now);
    if (banReason) return json({ error: `تم تقييد المشاركة في المجتمع: ${banReason}` }, 403);

    const allowed = await enforceRateLimit(db, actor.id, 'comment', 15, 15 * 60 * 1000, now);
    if (!allowed) return json({ error: 'تجاوزت الحد المسموح للردود السريعة. حاول لاحقًا.' }, 429);

    const post = await db
      .prepare("SELECT id, author_user_id, first_reply_at FROM community_posts WHERE id = ? AND status = 'published'")
      .bind(postId)
      .first<{ id: string; author_user_id: string; first_reply_at: number | null }>();
    if (!post) return json({ error: 'المنشور غير موجود.' }, 404);

    let body: Record<string, unknown>;
    try {
      body = await readJsonBody(request);
    } catch {
      return json({ error: 'حجم الطلب غير صالح.' }, 400);
    }

    const content = sanitizeCommunityText(body.body, 2000);
    if (content.length < 3) {
      return json({ error: 'اكتب ردًا مفيدًا (3 أحرف على الأقل).' }, 422);
    }

    const pii = detectSensitivePii(content);
    if (pii.hasPii) {
      return json(
        {
          error: 'يمنع كتابة أرقام هواتف أو إيميلات أو أرقام طلبات داخل الردود حمايةً للخصوصية.',
          code: 'pii_blocked',
        },
        422
      );
    }
    if (detectSpamContent(content)) {
      return json({ error: 'الرد يحتوي على روابط كثيرة أو تكرار مرفوض.' }, 422);
    }

    const commentId = crypto.randomUUID();
    const displayName = publicDisplayName(actor.displayName);
    const shouldSetFirstReply = !post.first_reply_at && actor.id !== post.author_user_id;

    await db
      .prepare(
        `INSERT INTO community_comments(
          id, post_id, author_user_id, author_display_name, body, status, is_solution, created_at, updated_at
        ) VALUES(?, ?, ?, ?, ?, 'published', 0, ?, ?)`
      )
      .bind(commentId, postId, actor.id, displayName, content, now, now)
      .run();

    const cntRow = await db
      .prepare("SELECT COUNT(*) AS n FROM community_comments WHERE post_id = ? AND status = 'published'")
      .bind(postId)
      .first<{ n: number }>();

    await db
      .prepare(
        `UPDATE community_posts
         SET comments_count = ?,
             first_reply_at = COALESCE(first_reply_at, ?),
             updated_at = ?
         WHERE id = ?`
      )
      .bind(Number(cntRow?.n || 0), shouldSetFirstReply ? now : null, now, postId)
      .run();

    return json(
      {
        comment: {
          id: commentId,
          post_id: postId,
          author_display_name: displayName,
          is_owner: true,
          body: content,
          status: 'published',
          is_solution: false,
          created_at: now,
        },
      },
      201
    );
  }

  // ── POST /api/community/posts/:id/solve (Author or Admin marks accepted answer) ──
  const solveMatch = subPath.match(/^posts\/([^/]+)\/solve$/);
  if (solveMatch && request.method === 'POST') {
    const postId = solveMatch[1];
    const post = await db
      .prepare("SELECT id, author_user_id FROM community_posts WHERE id = ? AND status = 'published'")
      .bind(postId)
      .first<{ id: string; author_user_id: string }>();
    if (!post) return json({ error: 'المنشور غير موجود.' }, 404);
    if (post.author_user_id !== actor.id && !actor.isAdmin) {
      return json({ error: 'فقط صاحب السؤال أو المشرف يمكنه اعتماد الإجابة.' }, 403);
    }

    const body = await readJsonBody(request);
    const commentId = typeof body.comment_id === 'string' ? body.comment_id.trim() : '';
    const comment = await db
      .prepare("SELECT id FROM community_comments WHERE id = ? AND post_id = ? AND status = 'published'")
      .bind(commentId, postId)
      .first();
    if (!comment) return json({ error: 'الرد المطلوب غير موجود.' }, 404);

    await db.batch([
      db.prepare('UPDATE community_comments SET is_solution = 0 WHERE post_id = ?').bind(postId),
      db.prepare('UPDATE community_comments SET is_solution = 1, updated_at = ? WHERE id = ?').bind(now, commentId),
      db
        .prepare('UPDATE community_posts SET is_solved = 1, accepted_comment_id = ?, updated_at = ? WHERE id = ?')
        .bind(commentId, now, postId),
    ]);

    return json({ success: true, post_id: postId, accepted_comment_id: commentId });
  }

  // ── GET / DELETE /api/community/posts/:id ──
  const postMatch = subPath.match(/^posts\/([^/]+)$/);
  if (postMatch && request.method === 'GET') {
    const postId = postMatch[1];
    const post = await db
      .prepare(
        `SELECT p.*, CASE WHEN v.user_id IS NOT NULL THEN 1 ELSE 0 END AS has_voted
         FROM community_posts p
         LEFT JOIN community_votes v ON v.post_id = p.id AND v.user_id = ?
         WHERE p.id = ? AND p.status != 'deleted'`
      )
      .bind(actor.id, postId)
      .first<Record<string, unknown>>();

    if (!post || (post.status === 'hidden' && !actor.isAdmin)) {
      return json({ error: 'المنشور غير موجود.' }, 404);
    }

    const commentsRes = await db
      .prepare(
        `SELECT id, post_id, author_user_id, author_display_name, body, status, is_solution, created_at
         FROM community_comments
         WHERE post_id = ? AND ${actor.isAdmin ? "status IN ('published', 'hidden')" : "status = 'published'"}
         ORDER BY is_solution DESC, created_at ASC`
      )
      .bind(postId)
      .all<Record<string, unknown>>();

    return json({
      post: {
        id: post.id,
        author_display_name: post.author_display_name,
        is_owner: post.author_user_id === actor.id,
        post_type: post.post_type,
        category: post.category,
        title: post.title,
        body: post.body,
        status: post.status,
        is_solved: Boolean(post.is_solved),
        accepted_comment_id: post.accepted_comment_id || null,
        votes_count: Number(post.votes_count || 0),
        comments_count: Number(post.comments_count || 0),
        has_voted: Boolean(post.has_voted),
        created_at: post.created_at,
        updated_at: post.updated_at,
      },
      comments: (commentsRes.results || []).map((c) => ({
        id: c.id,
        post_id: c.post_id,
        author_display_name: c.author_display_name,
        is_owner: c.author_user_id === actor.id,
        body: c.body,
        status: c.status,
        is_solution: Boolean(c.is_solution),
        created_at: c.created_at,
      })),
    });
  }

  if (postMatch && request.method === 'DELETE') {
    const postId = postMatch[1];
    const post = await db
      .prepare("SELECT id, author_user_id FROM community_posts WHERE id = ? AND status != 'deleted'")
      .bind(postId)
      .first<{ id: string; author_user_id: string }>();
    if (!post) return json({ error: 'المنشور غير موجود.' }, 404);
    if (post.author_user_id !== actor.id && !actor.isAdmin) {
      return json({ error: 'لا تملك صلاحية حذف هذا المنشور.' }, 403);
    }

    await db
      .prepare("UPDATE community_posts SET status = 'deleted', updated_at = ? WHERE id = ?")
      .bind(now, postId)
      .run();
    return json({ success: true, deleted_id: postId });
  }

  // ── DELETE /api/community/comments/:id ──
  const commentDeleteMatch = subPath.match(/^comments\/([^/]+)$/);
  if (commentDeleteMatch && request.method === 'DELETE') {
    const commentId = commentDeleteMatch[1];
    const comment = await db
      .prepare("SELECT id, post_id, author_user_id FROM community_comments WHERE id = ? AND status != 'deleted'")
      .bind(commentId)
      .first<{ id: string; post_id: string; author_user_id: string }>();
    if (!comment) return json({ error: 'الرد غير موجود.' }, 404);
    if (comment.author_user_id !== actor.id && !actor.isAdmin) {
      return json({ error: 'لا تملك صلاحية حذف هذا الرد.' }, 403);
    }

    await db
      .prepare("UPDATE community_comments SET status = 'deleted', is_solution = 0, updated_at = ? WHERE id = ?")
      .bind(now, commentId)
      .run();
    const cntRow = await db
      .prepare("SELECT COUNT(*) AS n FROM community_comments WHERE post_id = ? AND status = 'published'")
      .bind(comment.post_id)
      .first<{ n: number }>();
    await db
      .prepare('UPDATE community_posts SET comments_count = ?, updated_at = ? WHERE id = ?')
      .bind(Number(cntRow?.n || 0), now, comment.post_id)
      .run();

    return json({ success: true, deleted_id: commentId });
  }

  // ── POST /api/community/reports ──
  if (subPath === 'reports' && request.method === 'POST') {
    const allowed = await enforceRateLimit(db, actor.id, 'report', 10, 15 * 60 * 1000, now);
    if (!allowed) return json({ error: 'تم تسجيل عدد كبير من البلاغات. حاول لاحقًا.' }, 429);

    const body = await readJsonBody(request);
    const targetType = body.target_type === 'comment' ? 'comment' : 'post';
    const targetId = sanitizeCommunityText(body.target_id, 80);
    const reason = String(body.reason || 'other') as CommunityReportReason;
    const details = sanitizeCommunityText(body.details, 500);

    if (!targetId || !VALID_REPORT_REASONS.has(reason)) {
      return json({ error: 'بيانات البلاغ غير مكتملة.' }, 422);
    }

    const exists = await db
      .prepare(
        targetType === 'post'
          ? "SELECT id FROM community_posts WHERE id = ? AND status != 'deleted'"
          : "SELECT id FROM community_comments WHERE id = ? AND status != 'deleted'"
      )
      .bind(targetId)
      .first();
    if (!exists) return json({ error: 'العنصر المبلّغ عنه غير موجود.' }, 404);

    const id = crypto.randomUUID();
    await db
      .prepare(
        `INSERT OR IGNORE INTO community_reports(
          id, target_type, target_id, reporter_user_id, reason, details, status, created_at
        ) VALUES(?, ?, ?, ?, ?, ?, 'open', ?)`
      )
      .bind(id, targetType, targetId, actor.id, reason, details, now)
      .run();

    return json({ success: true, report_id: id }, 201);
  }

  // ── ADMIN MODERATION & PILOT METRICS (Tasks 278 & 311) ──
  if (subPath === 'moderation' && request.method === 'GET') {
    if (!actor.isAdmin) return json({ error: 'هذه الصلاحية مخصصة لمشرفي المنظومة فقط.' }, 403);

    const [reportsRes, bansRes, metricsPosts, metricsParticipants, metricsReply] = await Promise.all([
      db
        .prepare(
          `SELECT id, target_type, target_id, reporter_user_id, reason, details, status, created_at
           FROM community_reports
           WHERE status = 'open'
           ORDER BY created_at DESC
           LIMIT 50`
        )
        .all(),
      db.prepare('SELECT user_id, reason, banned_by, expires_at, created_at FROM community_bans ORDER BY created_at DESC').all(),
      db
        .prepare(
          `SELECT COUNT(*) AS total_posts,
                  SUM(CASE WHEN post_type = 'question' THEN 1 ELSE 0 END) AS total_questions,
                  SUM(CASE WHEN is_solved = 1 THEN 1 ELSE 0 END) AS solved_questions
           FROM community_posts
           WHERE status = 'published'`
        )
        .first<{ total_posts: number; total_questions: number; solved_questions: number }>(),
      db
        .prepare(
          `SELECT COUNT(DISTINCT uid) AS participants FROM (
             SELECT author_user_id AS uid FROM community_posts WHERE status = 'published'
             UNION
             SELECT author_user_id AS uid FROM community_comments WHERE status = 'published'
           )`
        )
        .first<{ participants: number }>(),
      db
        .prepare(
          `SELECT AVG(first_reply_at - created_at) AS avg_first_reply_ms
           FROM community_posts
           WHERE status = 'published' AND first_reply_at IS NOT NULL AND first_reply_at >= created_at`
        )
        .first<{ avg_first_reply_ms: number | null }>(),
    ]);

    return json({
      open_reports: reportsRes.results || [],
      bans: bansRes.results || [],
      pilot_metrics: {
        participants: Number(metricsParticipants?.participants || 0),
        total_posts: Number(metricsPosts?.total_posts || 0),
        total_questions: Number(metricsPosts?.total_questions || 0),
        solved_questions: Number(metricsPosts?.solved_questions || 0),
        avg_first_reply_minutes:
          metricsReply?.avg_first_reply_ms != null
            ? Math.round(Number(metricsReply.avg_first_reply_ms) / 60000)
            : null,
        open_reports_count: (reportsRes.results || []).length,
      },
    });
  }

  if (subPath === 'moderation/action' && request.method === 'POST') {
    if (!actor.isAdmin) return json({ error: 'هذه الصلاحية مخصصة لمشرفي المنظومة فقط.' }, 403);

    const body = await readJsonBody(request);
    const action = String(body.action || '');
    const targetId = sanitizeCommunityText(body.target_id, 100);
    const reason = sanitizeCommunityText(body.reason, 300) || 'مخالفة قواعد المجتمع';

    if (!targetId) return json({ error: 'معرّف العنصر مطلوب.' }, 422);

    if (action === 'hide_post') {
      await db.prepare("UPDATE community_posts SET status = 'hidden', updated_at = ? WHERE id = ?").bind(now, targetId).run();
    } else if (action === 'restore_post') {
      await db.prepare("UPDATE community_posts SET status = 'published', updated_at = ? WHERE id = ?").bind(now, targetId).run();
    } else if (action === 'hide_comment') {
      await db.prepare("UPDATE community_comments SET status = 'hidden', updated_at = ? WHERE id = ?").bind(now, targetId).run();
    } else if (action === 'resolve_report' || action === 'dismiss_report') {
      const nextStatus = action === 'resolve_report' ? 'resolved' : 'dismissed';
      await db
        .prepare('UPDATE community_reports SET status = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?')
        .bind(nextStatus, actor.id, now, targetId)
        .run();
    } else if (action === 'ban_user') {
      const days = Number(body.days || 0);
      const expiresAt = Number.isFinite(days) && days > 0 ? now + Math.min(days, 365) * 86400000 : null;
      await db
        .prepare(
          'INSERT INTO community_bans(user_id, reason, banned_by, expires_at, created_at) VALUES(?, ?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET reason = excluded.reason, banned_by = excluded.banned_by, expires_at = excluded.expires_at'
        )
        .bind(targetId, reason, actor.id, expiresAt, now)
        .run();
    } else if (action === 'unban_user') {
      await db.prepare('DELETE FROM community_bans WHERE user_id = ?').bind(targetId).run();
    } else {
      return json({ error: 'إجراء الإشراف غير معروف.' }, 422);
    }

    return json({ success: true, action, target_id: targetId });
  }

  return json({ error: 'المسار غير موجود في مجتمع دعيدر.' }, 404);
}
