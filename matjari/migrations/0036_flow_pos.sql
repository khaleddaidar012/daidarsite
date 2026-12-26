-- Monetary amounts in piastres. One till per linked branch.
CREATE TABLE flow_shifts (
  id TEXT PRIMARY KEY,store_id TEXT NOT NULL,link TEXT NOT NULL,warehouse TEXT NOT NULL,actor TEXT NOT NULL,
  opening INTEGER NOT NULL CHECK(opening>=0),opened_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  counted INTEGER,expected INTEGER,closed_at TEXT
);
CREATE UNIQUE INDEX flow_open_till ON flow_shifts(store_id,link) WHERE closed_at IS NULL;
CREATE TABLE flow_discount_grants (
  store_id TEXT NOT NULL,actor TEXT NOT NULL,max_percent INTEGER NOT NULL CHECK(max_percent BETWEEN 1 AND 100),
  PRIMARY KEY(store_id,actor)
);
CREATE TABLE flow_receipts (
  store_id TEXT NOT NULL,reference TEXT NOT NULL,shift TEXT NOT NULL REFERENCES flow_shifts(id),
  digest TEXT NOT NULL,lines TEXT NOT NULL CHECK(json_valid(lines)),subtotal INTEGER NOT NULL,
  discount INTEGER NOT NULL CHECK(discount>=0 AND discount<=subtotal),
  method TEXT NOT NULL CHECK(method IN ('cash','card')),paid INTEGER NOT NULL CHECK(paid>=subtotal-discount),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(store_id,reference)
);
CREATE INDEX flow_shift_receipts ON flow_receipts(shift,method);
CREATE TRIGGER flow_receipt_lock BEFORE UPDATE ON flow_receipts BEGIN SELECT RAISE(ABORT,'immutable_receipt'); END;
CREATE TRIGGER flow_receipt_keep BEFORE DELETE ON flow_receipts BEGIN SELECT RAISE(ABORT,'immutable_receipt'); END;
CREATE TRIGGER flow_receipt_post AFTER INSERT ON flow_receipts BEGIN
  SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM flow_shifts WHERE id=NEW.shift AND store_id=NEW.store_id AND closed_at IS NULL)
    THEN RAISE(ABORT,'shift_closed') END;
  SELECT CASE WHEN NEW.discount>0 AND NOT EXISTS(
    SELECT 1 FROM flow_shifts s JOIN flow_discount_grants g ON g.store_id=s.store_id AND g.actor=s.actor
    WHERE s.id=NEW.shift AND NEW.discount*100<=NEW.subtotal*g.max_percent)
    THEN RAISE(ABORT,'discount_denied') END;
  SELECT CASE WHEN EXISTS(
    SELECT 1 FROM json_each(NEW.lines) j LEFT JOIN inventory_variants v
      ON v.store_id=NEW.store_id AND v.id=json_extract(j.value,'$.variant') AND v.product_id=json_extract(j.value,'$.product')
    LEFT JOIN products p ON p.store_id=v.store_id AND p.id=v.product_id
    WHERE p.id IS NULL OR coalesce(v.sale_price_minor,round(p.price*100))<>json_extract(j.value,'$.price'))
    THEN RAISE(ABORT,'price_changed') END;
  SELECT CASE WHEN EXISTS(SELECT 1 FROM flow_stock_sales WHERE store_id=NEW.store_id AND reference=NEW.reference)
    THEN RAISE(ABORT,'reference_conflict') END;
  INSERT INTO flow_stock_sales(store_id,reference,warehouse_id,actor,digest,lines)
    SELECT store_id,NEW.reference,warehouse,actor,NEW.digest,NEW.lines FROM flow_shifts WHERE id=NEW.shift;
END;
