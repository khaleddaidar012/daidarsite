ALTER TABLE stores ADD COLUMN hero_enabled INTEGER NOT NULL DEFAULT 1 CHECK (hero_enabled IN (0, 1));
ALTER TABLE stores ADD COLUMN hero_title TEXT NOT NULL DEFAULT '';
ALTER TABLE stores ADD COLUMN hero_product_id TEXT;
