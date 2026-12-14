-- SHOW-005: Additive Portfolio & Testimonials Showcase Schema
-- Reuses existing `managed_projects` (JSON document store) and extends `client_reviews`
-- with company logo, bilingual comment, project linking, featured flag, ordering, and archive status.
-- Also auto-bootstrapped safely by `ensureReviews()` in `functions/lib/reviews.ts`.

ALTER TABLE client_reviews ADD COLUMN client_company TEXT NOT NULL DEFAULT '';
ALTER TABLE client_reviews ADD COLUMN company_logo TEXT NOT NULL DEFAULT '';
ALTER TABLE client_reviews ADD COLUMN comment_en TEXT NOT NULL DEFAULT '';
ALTER TABLE client_reviews ADD COLUMN project_id TEXT NOT NULL DEFAULT '';
ALTER TABLE client_reviews ADD COLUMN project_slug TEXT NOT NULL DEFAULT '';
ALTER TABLE client_reviews ADD COLUMN featured INTEGER NOT NULL DEFAULT 0 CHECK(featured IN (0, 1));
ALTER TABLE client_reviews ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE client_reviews ADD COLUMN status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published', 'hidden', 'archived'));
ALTER TABLE client_reviews ADD COLUMN source_url TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS client_reviews_status_order ON client_reviews(status, featured DESC, sort_order ASC, created_at DESC);
CREATE INDEX IF NOT EXISTS client_reviews_project_slug ON client_reviews(project_slug);
