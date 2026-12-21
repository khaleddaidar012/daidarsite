-- Task 167 (PLANS/P1-04): Multi-image product gallery up to plan limit (3 images/product)
-- Additive column only; preserves legacy single-image products (`image_data`) and historical order snapshots.

ALTER TABLE products ADD COLUMN images_json TEXT;
