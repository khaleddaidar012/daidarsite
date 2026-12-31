-- One journal per store warehouse. Cash is a signed change in available funds
-- in piastres. Shift floats and stock counts are not receipts.
CREATE TABLE flow_customers (
  store_id TEXT NOT NULL REFERENCES stores(id), id TEXT NOT NULL, name TEXT NOT NULL,
  PRIMARY KEY(store_id,id)
);
CREATE TABLE flow_book (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  store_id TEXT NOT NULL, warehouse TEXT NOT NULL, ref TEXT NOT NULL,
  kind TEXT NOT NULL, cash INTEGER NOT NULL, due INTEGER NOT NULL DEFAULT 0,
  party TEXT, memo TEXT NOT NULL DEFAULT '', actor TEXT NOT NULL,
  digest TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(store_id,warehouse) REFERENCES inventory_warehouses(store_id,id),
  UNIQUE(store_id,kind,ref)
);
CREATE INDEX flow_book_page ON flow_book(store_id,warehouse,seq);
CREATE INDEX flow_book_party ON flow_book(store_id,warehouse,party);
CREATE UNIQUE INDEX flow_manual_ref ON flow_book(store_id,ref) WHERE digest IS NOT NULL;

-- Import collected invoices only. A return follows its original invoice.
INSERT INTO flow_book(store_id,warehouse,ref,kind,cash,actor,created_at,memo)
SELECT r.store_id,s.warehouse,r.reference,'pos',r.subtotal-r.discount,s.actor,r.created_at,r.method
 FROM flow_receipts r JOIN flow_shifts s ON s.id=r.shift AND s.store_id=r.store_id
UNION ALL
SELECT r.store_id,w.id,r.reference,'web',r.net,r.actor,r.created_at,''
 FROM flow_web_invoices r JOIN inventory_warehouses w ON w.store_id=r.store_id AND w.is_default=1
UNION ALL
SELECT r.store_id,coalesce(s.warehouse,w.id),r.id,r.channel||'_return',-r.amount,r.actor,r.created_at,r.reference
 FROM flow_returns r LEFT JOIN flow_receipts p ON r.channel='pos' AND p.store_id=r.store_id AND p.reference=r.reference
 LEFT JOIN flow_shifts s ON s.id=p.shift
 LEFT JOIN inventory_warehouses w ON r.channel='web' AND w.store_id=r.store_id AND w.is_default=1
ORDER BY 7,4,3;

CREATE TRIGGER flow_book_pos AFTER INSERT ON flow_receipts BEGIN
 INSERT INTO flow_book(store_id,warehouse,ref,kind,cash,actor,created_at,memo)
 SELECT NEW.store_id,warehouse,NEW.reference,'pos',NEW.subtotal-NEW.discount,actor,NEW.created_at,NEW.method
 FROM flow_shifts WHERE id=NEW.shift AND store_id=NEW.store_id;
END;
CREATE TRIGGER flow_book_web AFTER INSERT ON flow_web_invoices BEGIN
 INSERT INTO flow_book(store_id,warehouse,ref,kind,cash,actor,created_at)
 SELECT NEW.store_id,id,NEW.reference,'web',NEW.net,NEW.actor,NEW.created_at
 FROM inventory_warehouses WHERE store_id=NEW.store_id AND is_default=1;
END;
CREATE TRIGGER flow_book_return AFTER INSERT ON flow_returns BEGIN
 INSERT INTO flow_book(store_id,warehouse,ref,kind,cash,actor,created_at,memo)
 SELECT NEW.store_id,warehouse,NEW.id,NEW.channel||'_return',-NEW.amount,NEW.actor,NEW.created_at,NEW.reference
 FROM flow_book WHERE store_id=NEW.store_id AND kind=NEW.channel AND ref=NEW.reference;
END;
CREATE TRIGGER flow_book_lock BEFORE UPDATE ON flow_book BEGIN SELECT RAISE(ABORT,'immutable_book'); END;
CREATE TRIGGER flow_book_keep BEFORE DELETE ON flow_book BEGIN SELECT RAISE(ABORT,'immutable_book'); END;
