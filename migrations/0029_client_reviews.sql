CREATE TABLE IF NOT EXISTS client_reviews (
  id TEXT PRIMARY KEY,
  client_name TEXT NOT NULL,
  client_role TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL,
  visible INTEGER NOT NULL DEFAULT 1 CHECK(visible IN (0, 1)),
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS client_reviews_visible_created ON client_reviews(visible, created_at DESC);
