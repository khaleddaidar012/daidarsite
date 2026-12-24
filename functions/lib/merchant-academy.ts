// Task 298: D Academy Backend Engine for Merchants & Business Owners
// Cross-device progress persistence per user_id. Strictly separated from Partner Commissions.
// Completing lessons NEVER grants partner tiers, financial commissions, or paid service entitlements.

import { json, type Env } from './store';
import {
  ALL_MERCHANT_ACADEMY_LESSONS,
  MERCHANT_ACADEMY_TRACKS,
  MERCHANT_LESSON_IDS,
} from '../../shared/merchant-academy-catalog';
import { sanitizeSocialText } from './social';

type AcademyDb = NonNullable<Env['DB']>;

export interface AcademyActor {
  id: string;
  displayName: string;
}

const ensuredDbs = new WeakSet<object>();

export async function ensureMerchantAcademySchema(db: AcademyDb): Promise<void> {
  if (db && typeof db === 'object' && ensuredDbs.has(db as object)) return;
  await db
    .prepare(`
      CREATE TABLE IF NOT EXISTS merchant_academy_progress (
        user_id TEXT NOT NULL,
        lesson_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
        notes TEXT NOT NULL DEFAULT '',
        updated_at INTEGER NOT NULL,
        completed_at INTEGER,
        PRIMARY KEY (user_id, lesson_id)
      )
    `)
    .run();
  if (db && typeof db === 'object') ensuredDbs.add(db as object);
}

interface ProgressRow {
  user_id: string;
  lesson_id: string;
  status: 'in_progress' | 'completed';
  notes: string;
  updated_at: number;
  completed_at: number | null;
}

export async function handleMerchantAcademyRequest(
  request: Request,
  env: Env,
  actor: AcademyActor | null,
  options: { nowMs?: () => number } = {}
): Promise<Response> {
  const db = env.DB;
  if (!db) return json({ error: 'قاعدة البيانات غير متاحة حاليًا.' }, 503);
  await ensureMerchantAcademySchema(db);

  const url = new URL(request.url);
  const subPath = url.pathname.replace(/^\/api\/academy\/?/, '').replace(/\/+$/, '');
  const method = request.method.toUpperCase();
  const now = options.nowMs ? options.nowMs() : Date.now();

  // 1. Public Merchant Curriculum + Authenticated User Progress: GET /api/academy/tracks
  if ((subPath === '' || subPath === 'tracks') && method === 'GET') {
    const progressMap: Record<string, { status: 'in_progress' | 'completed'; notes: string; updated_at: number; completed_at: number | null }> = {};
    if (actor) {
      const res = await db
        .prepare(`SELECT * FROM merchant_academy_progress WHERE user_id = ?`)
        .bind(actor.id)
        .all<ProgressRow>();
      for (const row of res.results || []) {
        progressMap[row.lesson_id] = {
          status: row.status,
          notes: row.notes || '',
          updated_at: row.updated_at,
          completed_at: row.completed_at,
        };
      }
    }

    const completedCount = Object.values(progressMap).filter((p) => p.status === 'completed').length;
    const totalLessons = ALL_MERCHANT_ACADEMY_LESSONS.length;
    const nextLesson =
      ALL_MERCHANT_ACADEMY_LESSONS.find((l) => progressMap[l.id]?.status !== 'completed') || null;

    return json({
      success: true,
      audience: 'merchants_only',
      includes_partner_commissions: false,
      grants_financial_rank_or_entitlement: false,
      authenticated: Boolean(actor),
      tracks: MERCHANT_ACADEMY_TRACKS.map((t) => ({
        ...t,
        lessons: t.lessons.map(({ actionRoute: _fn, ...rest }) => ({
          ...rest,
          progress: progressMap[rest.id] || null,
        })),
      })),
      summary: {
        total_lessons: totalLessons,
        completed_lessons: completedCount,
        completion_pct: totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0,
        next_lesson_id: nextLesson?.id || null,
      },
    });
  }

  // 2. Save / Update Lesson Progress (Authenticated Only — Cross-Device Sync): POST /api/academy/progress
  if (subPath === 'progress' && method === 'POST') {
    if (!actor) {
      return json({ error: 'يرجى تسجيل الدخول لحفظ تقدمك التعليمي بين الأجهزة.' }, 401);
    }
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return json({ error: 'بيانات غير صالحة.' }, 400);
    }

    const lessonId = typeof body.lesson_id === 'string' ? body.lesson_id.trim() : '';
    if (!MERCHANT_LESSON_IDS.has(lessonId)) {
      return json({ error: 'معرّف الدرس غير معروف.' }, 404);
    }

    const status = body.status === 'in_progress' ? 'in_progress' : 'completed';
    const notes = sanitizeSocialText(body.notes, 500);
    const completedAt = status === 'completed' ? now : null;

    await db
      .prepare(`
        INSERT INTO merchant_academy_progress (user_id, lesson_id, status, notes, updated_at, completed_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, lesson_id) DO UPDATE SET
          status = excluded.status,
          notes = excluded.notes,
          updated_at = excluded.updated_at,
          completed_at = COALESCE(excluded.completed_at, merchant_academy_progress.completed_at)
      `)
      .bind(actor.id, lessonId, status, notes, now, completedAt)
      .run();

    const allRes = await db
      .prepare(`SELECT COUNT(*) AS c FROM merchant_academy_progress WHERE user_id = ? AND status = 'completed'`)
      .bind(actor.id)
      .first<{ c: number }>();
    const completedCount = Number(allRes?.c || 0);

    return json({
      success: true,
      lesson_id: lessonId,
      status,
      notes,
      grants_financial_rank_or_entitlement: false,
      summary: {
        total_lessons: ALL_MERCHANT_ACADEMY_LESSONS.length,
        completed_lessons: completedCount,
        completion_pct: Math.round((completedCount / ALL_MERCHANT_ACADEMY_LESSONS.length) * 100),
      },
    });
  }

  // 3. Reset a Lesson Progress: DELETE /api/academy/progress/:lessonId
  const delMatch = subPath.match(/^progress\/([a-zA-Z0-9_-]+)$/);
  if (delMatch && method === 'DELETE') {
    if (!actor) return json({ error: 'يرجى تسجيل الدخول.' }, 401);
    const lessonId = delMatch[1];
    await db
      .prepare(`DELETE FROM merchant_academy_progress WHERE user_id = ? AND lesson_id = ?`)
      .bind(actor.id, lessonId)
      .run();
    return json({ success: true, lesson_id: lessonId, status: 'not_started' });
  }

  return json({ error: 'مسار غير معروف في أكاديمية التجار.' }, 404);
}
