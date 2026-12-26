-- Requires INV-002 in the store DB. Only explicitly tracked products participate.
CREATE TABLE flow_stock_events (
  store_id TEXT NOT NULL, source TEXT NOT NULL CHECK(source IN ('web','flow')),
  reference TEXT NOT NULL, line_no INTEGER NOT NULL, item_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK(action IN ('reserve','release','fulfill','sale')),
  qty INTEGER NOT NULL CHECK(typeof(qty)='integer' AND qty BETWEEN 1 AND 1000000000000),
  actor TEXT NOT NULL, digest TEXT NOT NULL CHECK(length(digest)=64),
  event_id TEXT NOT NULL DEFAULT (lower(hex(randomblob(16)))),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(store_id,source,reference,line_no,action),
  UNIQUE(store_id,event_id),
  FOREIGN KEY(store_id,item_id) REFERENCES inventory_items(store_id,id)
);
CREATE TRIGGER flow_stock_no_edit BEFORE UPDATE ON flow_stock_events BEGIN SELECT RAISE(ABORT,'immutable_stock'); END;
CREATE TRIGGER flow_stock_no_delete BEFORE DELETE ON flow_stock_events BEGIN SELECT RAISE(ABORT,'immutable_stock'); END;

CREATE TRIGGER flow_stock_apply AFTER INSERT ON flow_stock_events BEGIN
  SELECT CASE WHEN NOT EXISTS (
    SELECT 1 FROM inventory_items WHERE store_id=NEW.store_id AND id=NEW.item_id AND
    CASE WHEN NEW.action IN ('reserve','sale') THEN on_hand_milli-reserved_milli>=NEW.qty
         ELSE reserved_milli>=NEW.qty AND (NEW.action='release' OR on_hand_milli>=NEW.qty) END
  ) THEN RAISE(ABORT,'flow_stock_unavailable') END;

  INSERT INTO inventory_operations(store_id,id,kind,payload_hash,actor_id,actor_name,source,reference,result_json)
  SELECT NEW.store_id,NEW.event_id,NEW.action,NEW.digest,NEW.actor,NEW.actor,NEW.source,NEW.reference,
         json_object('item',NEW.item_id,'qty',NEW.qty);
  INSERT INTO inventory_movements(store_id,id,operation_id,line_no,item_id,kind,before_milli,delta_milli,after_milli,
    value_before_minor,value_delta_minor,value_after_minor,reason)
  SELECT store_id,NEW.event_id,NEW.event_id,NEW.line_no,id,
    CASE NEW.action WHEN 'sale' THEN 'external_sale' ELSE 'fulfillment' END,
    on_hand_milli,-NEW.qty,on_hand_milli-NEW.qty,stock_value_minor,
    -CAST(round(stock_value_minor*1.0*NEW.qty/on_hand_milli) AS INTEGER),
    stock_value_minor-CAST(round(stock_value_minor*1.0*NEW.qty/on_hand_milli) AS INTEGER),NEW.source
  FROM inventory_items WHERE store_id=NEW.store_id AND id=NEW.item_id AND NEW.action IN ('sale','fulfill');
  UPDATE inventory_items SET
    on_hand_milli=on_hand_milli-CASE WHEN NEW.action IN ('sale','fulfill') THEN NEW.qty ELSE 0 END,
    reserved_milli=reserved_milli+CASE NEW.action WHEN 'reserve' THEN NEW.qty WHEN 'sale' THEN 0 ELSE -NEW.qty END,
    stock_value_minor=coalesce((SELECT value_after_minor FROM inventory_movements WHERE store_id=NEW.store_id AND id=NEW.event_id),stock_value_minor),
    revision=revision+1,last_movement_at=CURRENT_TIMESTAMP
    WHERE store_id=NEW.store_id AND id=NEW.item_id;
END;

CREATE TRIGGER flow_web_reserve AFTER INSERT ON orders
WHEN EXISTS(SELECT 1 FROM inventory_settings WHERE store_id=NEW.store_id AND basic_enabled=1)
BEGIN
  INSERT INTO inventory_reservations(store_id,id,order_id,order_line_no,item_id,quantity_milli)
  SELECT NEW.store_id,lower(hex(randomblob(16))),NEW.id,j.key,
    CASE WHEN i.id IS NULL THEN RAISE(ABORT,'flow_stock_unavailable') ELSE i.id END,
    json_extract(j.value,'$.quantity')*1000
  FROM json_each(NEW.items_json) j
  JOIN inventory_product_settings p ON p.store_id=NEW.store_id AND p.product_id=json_extract(j.value,'$.product.id') AND p.tracking_enabled=1
  LEFT JOIN inventory_variants v ON v.store_id=p.store_id AND v.product_id=p.product_id AND v.archived_at IS NULL AND p.archived_at IS NULL
    AND CASE WHEN json_extract(j.value,'$.product.variant_id') IS NULL THEN v.is_default=1
      ELSE v.id=json_extract(j.value,'$.product.variant_id') END
  LEFT JOIN inventory_warehouses w ON w.store_id=p.store_id AND w.is_default=1 AND w.archived_at IS NULL
  LEFT JOIN inventory_items i ON i.store_id=p.store_id AND i.warehouse_id=w.id AND i.variant_id=v.id;
  INSERT INTO flow_stock_events(store_id,source,reference,line_no,item_id,action,qty,actor,digest)
  SELECT store_id,'web',order_id,order_line_no,item_id,'reserve',quantity_milli,'checkout',lower(hex(randomblob(32)))
    FROM inventory_reservations WHERE store_id=NEW.store_id AND order_id=NEW.id;
END;

CREATE TRIGGER flow_web_transition AFTER UPDATE OF status ON orders
WHEN NEW.status<>OLD.status AND EXISTS(SELECT 1 FROM inventory_reservations WHERE store_id=NEW.store_id AND order_id=NEW.id)
BEGIN
  SELECT CASE WHEN OLD.status IN ('delivered','cancelled') THEN RAISE(ABORT,'flow_stock_final') END;
  INSERT INTO flow_stock_events(store_id,source,reference,line_no,item_id,action,qty,actor,digest)
  SELECT store_id,'web',order_id,order_line_no,item_id,CASE NEW.status WHEN 'cancelled' THEN 'release' ELSE 'fulfill' END,
    quantity_milli,'order-status',lower(hex(randomblob(32)))
    FROM inventory_reservations WHERE store_id=NEW.store_id AND order_id=NEW.id AND state='active'
      AND NEW.status IN ('cancelled','delivered');
  UPDATE inventory_reservations SET state=CASE NEW.status WHEN 'cancelled' THEN 'released' ELSE 'fulfilled' END,
    updated_at=CURRENT_TIMESTAMP WHERE store_id=NEW.store_id AND order_id=NEW.id AND state='active'
      AND NEW.status IN ('cancelled','delivered');
END;

-- A single receipt is atomic across all lines. Reject incomplete, archived or disabled mappings.
CREATE TABLE flow_stock_sales (
  store_id TEXT NOT NULL, reference TEXT NOT NULL, warehouse_id TEXT NOT NULL, actor TEXT NOT NULL,
  digest TEXT NOT NULL, lines TEXT NOT NULL CHECK(json_valid(lines) AND json_array_length(lines) BETWEEN 1 AND 100),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(store_id,reference)
);
CREATE TRIGGER flow_sale_apply AFTER INSERT ON flow_stock_sales BEGIN
  INSERT INTO flow_stock_events(store_id,source,reference,line_no,item_id,action,qty,actor,digest)
  SELECT NEW.store_id,'flow',NEW.reference,j.key,
    CASE WHEN i.id IS NULL OR json_extract(j.value,'$.qty') % p.quantity_step_milli<>0
      THEN RAISE(ABORT,'flow_stock_unavailable') ELSE i.id END,
    'sale',json_extract(j.value,'$.qty'),NEW.actor,NEW.digest
  FROM json_each(NEW.lines) j
  LEFT JOIN inventory_settings s ON s.store_id=NEW.store_id AND s.basic_enabled=1
  LEFT JOIN inventory_product_settings p ON p.store_id=s.store_id AND p.product_id=json_extract(j.value,'$.product')
    AND p.tracking_enabled=1 AND p.archived_at IS NULL
  LEFT JOIN inventory_variants v ON v.store_id=p.store_id AND v.product_id=p.product_id AND v.archived_at IS NULL
    AND CASE WHEN json_extract(j.value,'$.variant') IS NULL THEN v.is_default=1 ELSE v.id=json_extract(j.value,'$.variant') END
  LEFT JOIN inventory_warehouses w ON w.store_id=p.store_id AND w.id=NEW.warehouse_id AND w.archived_at IS NULL
  LEFT JOIN inventory_items i ON i.store_id=p.store_id AND i.warehouse_id=w.id AND i.variant_id=v.id;
END;
