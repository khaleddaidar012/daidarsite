# Task 167 (PLANS/P1-04) — Matjari Product Image Gallery & Plan Limit

- **Status:** Completed (verified in isolated tests; production D1 migration requires manual application)
- **Plan Limit:** `STORE_PLANS.{basic,silver,gold}.imagesPerProduct = 3` (enforced server-side on every `POST /products` and `PUT /products/:id`).

## 1. Storage Schema & Backward Compatibility

- **Additive Migration:** `matjari/migrations/0021_product_gallery_images.sql` adds nullable `images_json TEXT` to `products`.
- **Dual-Write Compatibility:**
  - `images_json` stores the ordered JSON array of `0..3` validated image strings (`data:image/(png|jpeg|webp|gif);base64,...` or `https://...`, each `<= 1,000,000` chars; SVG/JS/HTTP/oversize rejected).
  - `image_data` always mirrors `images[0] || ''` so every existing storefront card, hero selector, OG preview, and legacy client keeps working with zero regression.
- **Legacy Products:** Existing rows where `images_json IS NULL` seamlessly resolve to `images = image_data ? [image_data] : []`.
- **Historical Orders & Snapshots:** Editing, reordering, or deleting product images never touches `orders` or historical order item snapshots.

## 2. Rollback Safety

- Because `0021_product_gallery_images.sql` is strictly additive (`ALTER TABLE products ADD COLUMN images_json TEXT`) and `image_data` continues holding the primary image, rolling back application code requires zero destructive DB changes and preserves every product's primary image intact.
