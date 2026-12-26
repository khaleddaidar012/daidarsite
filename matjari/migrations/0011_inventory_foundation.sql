-- INV-002: additive foundation only. No legacy stock or feature grants are inferred.
-- Quantities: integer thousandths. Money: integer currency minor units.
-- Apply once with the migration ledger, after 0010; do not bootstrap in public requests.
CREATE UNIQUE INDEX IF NOT EXISTS inventory_products_tenant ON products(store_id, id);
CREATE UNIQUE INDEX IF NOT EXISTS inventory_orders_tenant ON orders(store_id, id);

CREATE TABLE inventory_settings (
  store_id TEXT PRIMARY KEY REFERENCES stores(id) ON DELETE RESTRICT,
  basic_enabled INTEGER NOT NULL DEFAULT 0 CHECK(basic_enabled IN (0,1)),
  advanced_enabled INTEGER NOT NULL DEFAULT 0 CHECK(advanced_enabled IN (0,1)),
  fulfillment_status TEXT NOT NULL DEFAULT 'shipped' CHECK(fulfillment_status IN ('shipped','delivered')),
  reservation_expiry_minutes INTEGER CHECK(reservation_expiry_minutes BETWEEN 1 AND 525600),
  reservation_policy TEXT NOT NULL DEFAULT 'manual' CHECK(reservation_policy IN ('manual','timed')),
  valuation_method TEXT NOT NULL DEFAULT 'weighted_average' CHECK(valuation_method='weighted_average'),
  revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK(advanced_enabled<=basic_enabled),
  CHECK(reservation_policy IS NULL OR (reservation_policy='manual' AND reservation_expiry_minutes IS NULL) OR (reservation_policy='timed' AND reservation_expiry_minutes IS NOT NULL)),
  CHECK(basic_enabled=0 OR (fulfillment_status IS NOT NULL AND reservation_policy IS NOT NULL))
);

CREATE TABLE inventory_warehouses (
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE RESTRICT,
  id TEXT NOT NULL,
  name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 160),
  is_default INTEGER NOT NULL DEFAULT 0 CHECK(is_default IN (0,1)),
  archived_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY(store_id,id),
  CHECK(is_default=0 OR archived_at IS NULL)
);
CREATE UNIQUE INDEX inventory_one_default_warehouse ON inventory_warehouses(store_id) WHERE is_default=1;

CREATE TABLE inventory_product_settings (
  store_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  tracking_enabled INTEGER NOT NULL DEFAULT 0 CHECK(tracking_enabled IN (0,1)),
  unit TEXT NOT NULL DEFAULT 'piece' CHECK(unit IN ('piece','kg','g','litre','metre','carton','pack','custom')),
  custom_unit TEXT,
  quantity_step_milli INTEGER NOT NULL DEFAULT 1000 CHECK(quantity_step_milli IN (1,10,100,1000)),
  show_available INTEGER NOT NULL DEFAULT 0 CHECK(show_available IN (0,1)),
  allow_oversell INTEGER NOT NULL DEFAULT 0 CHECK(allow_oversell IN (0,1)),
  opening_recorded_at TEXT,
  archived_at TEXT,
  revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0),
  PRIMARY KEY(store_id,product_id),
  FOREIGN KEY(store_id,product_id) REFERENCES products(store_id,id) ON DELETE RESTRICT,
  CHECK(unit!='custom' OR (custom_unit IS NOT NULL AND length(trim(custom_unit)) BETWEEN 1 AND 40)),
  CHECK(unit NOT IN ('piece','carton','pack') OR quantity_step_milli=1000)
);

-- One default variant for a simple product; no duplicate catalog row.
CREATE TABLE inventory_variants (
  store_id TEXT NOT NULL,
  id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  is_default INTEGER NOT NULL DEFAULT 0 CHECK(is_default IN (0,1)),
  options_json TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(options_json)),
  sku TEXT CHECK(sku IS NULL OR length(trim(sku)) BETWEEN 1 AND 100),
  barcode TEXT CHECK(barcode IS NULL OR length(trim(barcode)) BETWEEN 1 AND 100),
  sale_price_minor INTEGER CHECK(sale_price_minor IS NULL OR (typeof(sale_price_minor)='integer' AND sale_price_minor BETWEEN 0 AND 1000000000000)),
  low_stock_milli INTEGER NOT NULL DEFAULT 0 CHECK(typeof(low_stock_milli)='integer' AND low_stock_milli BETWEEN 0 AND 1000000000000),
  archived_at TEXT,
  PRIMARY KEY(store_id,id),
  UNIQUE(store_id,sku),
  UNIQUE(store_id,barcode),
  FOREIGN KEY(store_id,product_id) REFERENCES inventory_product_settings(store_id,product_id) ON DELETE RESTRICT
);
CREATE UNIQUE INDEX inventory_one_default_variant ON inventory_variants(store_id,product_id) WHERE is_default=1;
CREATE INDEX inventory_variants_product ON inventory_variants(store_id,product_id,archived_at);

CREATE TABLE inventory_items (
  store_id TEXT NOT NULL,
  id TEXT NOT NULL,
  variant_id TEXT NOT NULL,
  warehouse_id TEXT NOT NULL,
  on_hand_milli INTEGER NOT NULL DEFAULT 0 CHECK(typeof(on_hand_milli)='integer' AND on_hand_milli BETWEEN -1000000000000 AND 1000000000000),
  reserved_milli INTEGER NOT NULL DEFAULT 0 CHECK(typeof(reserved_milli)='integer' AND reserved_milli BETWEEN 0 AND 1000000000000),
  stock_value_minor INTEGER NOT NULL DEFAULT 0 CHECK(typeof(stock_value_minor)='integer' AND stock_value_minor BETWEEN 0 AND 1000000000000),
  last_purchase_cost_minor INTEGER NOT NULL DEFAULT 0 CHECK(typeof(last_purchase_cost_minor)='integer' AND last_purchase_cost_minor BETWEEN 0 AND 1000000000000),
  revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0),
  last_movement_at TEXT,
  PRIMARY KEY(store_id,id),
  UNIQUE(store_id,variant_id,warehouse_id),
  FOREIGN KEY(store_id,variant_id) REFERENCES inventory_variants(store_id,id) ON DELETE RESTRICT,
  FOREIGN KEY(store_id,warehouse_id) REFERENCES inventory_warehouses(store_id,id) ON DELETE RESTRICT
);

CREATE TABLE inventory_operations (
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE RESTRICT,
  id TEXT NOT NULL,
  kind TEXT NOT NULL,
  payload_hash TEXT NOT NULL CHECK(length(payload_hash)=64),
  actor_id TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'matjari',
  reference TEXT NOT NULL DEFAULT '',
  result_json TEXT NOT NULL CHECK(json_valid(result_json)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY(store_id,id)
);

CREATE TABLE inventory_movements (
  store_id TEXT NOT NULL,
  id TEXT NOT NULL,
  operation_id TEXT NOT NULL,
  line_no INTEGER NOT NULL CHECK(line_no>=0),
  item_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('opening','receipt','withdrawal','adjustment','external_sale','damage','loss','return','fulfillment','transfer_out','transfer_in','reversal')),
  before_milli INTEGER NOT NULL CHECK(typeof(before_milli)='integer'),
  delta_milli INTEGER NOT NULL CHECK(typeof(delta_milli)='integer'),
  after_milli INTEGER NOT NULL CHECK(typeof(after_milli)='integer'),
  value_before_minor INTEGER NOT NULL CHECK(typeof(value_before_minor)='integer' AND value_before_minor>=0),
  value_delta_minor INTEGER NOT NULL CHECK(typeof(value_delta_minor)='integer'),
  value_after_minor INTEGER NOT NULL CHECK(typeof(value_after_minor)='integer' AND value_after_minor>=0),
  reason TEXT NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 500),
  notes TEXT NOT NULL DEFAULT '' CHECK(length(notes)<=2000),
  reverses_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY(store_id,id),
  UNIQUE(store_id,operation_id,line_no),
  FOREIGN KEY(store_id,operation_id) REFERENCES inventory_operations(store_id,id) ON DELETE RESTRICT,
  FOREIGN KEY(store_id,item_id) REFERENCES inventory_items(store_id,id) ON DELETE RESTRICT,
  FOREIGN KEY(store_id,reverses_id) REFERENCES inventory_movements(store_id,id) ON DELETE RESTRICT,
  CHECK(after_milli=before_milli+delta_milli),
  CHECK(value_after_minor=value_before_minor+value_delta_minor)
);
CREATE INDEX inventory_movements_history ON inventory_movements(store_id,created_at,id);
CREATE INDEX inventory_movements_item ON inventory_movements(store_id,item_id,created_at);
CREATE INDEX inventory_operations_reference ON inventory_operations(store_id,reference,created_at);
CREATE TRIGGER inventory_movements_no_update BEFORE UPDATE ON inventory_movements BEGIN SELECT RAISE(ABORT,'inventory_history_immutable'); END;
CREATE TRIGGER inventory_movements_no_delete BEFORE DELETE ON inventory_movements BEGIN SELECT RAISE(ABORT,'inventory_history_immutable'); END;
CREATE TRIGGER inventory_operations_no_update BEFORE UPDATE ON inventory_operations BEGIN SELECT RAISE(ABORT,'inventory_operation_immutable'); END;
CREATE TRIGGER inventory_operations_no_delete BEFORE DELETE ON inventory_operations BEGIN SELECT RAISE(ABORT,'inventory_operation_immutable'); END;

CREATE TABLE inventory_reservations (
  store_id TEXT NOT NULL,
  id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  order_line_no INTEGER NOT NULL CHECK(order_line_no>=0),
  item_id TEXT NOT NULL,
  quantity_milli INTEGER NOT NULL CHECK(typeof(quantity_milli)='integer' AND quantity_milli BETWEEN 1 AND 1000000000000),
  state TEXT NOT NULL DEFAULT 'active' CHECK(state IN ('active','fulfilled','released','expired')),
  expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY(store_id,id),
  UNIQUE(store_id,order_id,order_line_no,item_id),
  FOREIGN KEY(store_id,order_id) REFERENCES orders(store_id,id) ON DELETE RESTRICT,
  FOREIGN KEY(store_id,item_id) REFERENCES inventory_items(store_id,id) ON DELETE RESTRICT
);
CREATE INDEX inventory_reservations_expiry ON inventory_reservations(state,expires_at) WHERE state='active';
CREATE INDEX inventory_reservations_item ON inventory_reservations(store_id,item_id,state);

CREATE TABLE inventory_suppliers (
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE RESTRICT,
  id TEXT NOT NULL,
  name TEXT NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 160),
  company TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  archived_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY(store_id,id)
);
CREATE TABLE inventory_supplier_products (
  store_id TEXT NOT NULL,
  supplier_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  PRIMARY KEY(store_id,supplier_id,product_id),
  FOREIGN KEY(store_id,supplier_id) REFERENCES inventory_suppliers(store_id,id) ON DELETE RESTRICT,
  FOREIGN KEY(store_id,product_id) REFERENCES products(store_id,id) ON DELETE RESTRICT
);

CREATE TABLE inventory_purchase_orders (
  store_id TEXT NOT NULL,
  id TEXT NOT NULL,
  supplier_id TEXT NOT NULL,
  warehouse_id TEXT NOT NULL,
  invoice_number TEXT NOT NULL DEFAULT '',
  purchased_on TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','ordered','part_received','received','cancelled')),
  discount_minor INTEGER NOT NULL DEFAULT 0 CHECK(typeof(discount_minor)='integer' AND discount_minor>=0),
  notes TEXT NOT NULL DEFAULT '',
  actor_id TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY(store_id,id),
  FOREIGN KEY(store_id,supplier_id) REFERENCES inventory_suppliers(store_id,id) ON DELETE RESTRICT,
  FOREIGN KEY(store_id,warehouse_id) REFERENCES inventory_warehouses(store_id,id) ON DELETE RESTRICT
);
CREATE TABLE inventory_purchase_lines (
  store_id TEXT NOT NULL,
  id TEXT NOT NULL,
  purchase_id TEXT NOT NULL,
  variant_id TEXT NOT NULL,
  ordered_milli INTEGER NOT NULL CHECK(typeof(ordered_milli)='integer' AND ordered_milli BETWEEN 1 AND 1000000000000),
  received_milli INTEGER NOT NULL DEFAULT 0 CHECK(typeof(received_milli)='integer' AND received_milli BETWEEN 0 AND ordered_milli),
  unit_cost_minor INTEGER NOT NULL CHECK(typeof(unit_cost_minor)='integer' AND unit_cost_minor BETWEEN 0 AND 1000000000000),
  discount_minor INTEGER NOT NULL DEFAULT 0 CHECK(typeof(discount_minor)='integer' AND discount_minor>=0),
  PRIMARY KEY(store_id,id),
  FOREIGN KEY(store_id,purchase_id) REFERENCES inventory_purchase_orders(store_id,id) ON DELETE RESTRICT,
  FOREIGN KEY(store_id,variant_id) REFERENCES inventory_variants(store_id,id) ON DELETE RESTRICT
);
CREATE TABLE inventory_purchase_receipts (
  store_id TEXT NOT NULL,
  id TEXT NOT NULL,
  purchase_line_id TEXT NOT NULL,
  movement_id TEXT NOT NULL,
  quantity_milli INTEGER NOT NULL CHECK(typeof(quantity_milli)='integer' AND quantity_milli>0),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY(store_id,id),
  UNIQUE(store_id,movement_id),
  FOREIGN KEY(store_id,purchase_line_id) REFERENCES inventory_purchase_lines(store_id,id) ON DELETE RESTRICT,
  FOREIGN KEY(store_id,movement_id) REFERENCES inventory_movements(store_id,id) ON DELETE RESTRICT
);
CREATE INDEX inventory_purchase_lines_order ON inventory_purchase_lines(store_id,purchase_id);

CREATE TABLE inventory_batches (
  store_id TEXT NOT NULL,
  id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  batch_number TEXT NOT NULL,
  produced_on TEXT,
  expires_on TEXT NOT NULL,
  on_hand_milli INTEGER NOT NULL CHECK(typeof(on_hand_milli)='integer' AND on_hand_milli>=0),
  reserved_milli INTEGER NOT NULL DEFAULT 0 CHECK(typeof(reserved_milli)='integer' AND reserved_milli BETWEEN 0 AND on_hand_milli),
  PRIMARY KEY(store_id,id),
  UNIQUE(store_id,item_id,batch_number),
  FOREIGN KEY(store_id,item_id) REFERENCES inventory_items(store_id,id) ON DELETE RESTRICT,
  CHECK(produced_on IS NULL OR produced_on<=expires_on)
);
CREATE INDEX inventory_batches_fefo ON inventory_batches(store_id,item_id,expires_on,id);

CREATE TABLE inventory_stocktakes (
  store_id TEXT NOT NULL,
  id TEXT NOT NULL,
  warehouse_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','counting','approved','cancelled')),
  actor_id TEXT NOT NULL,
  approved_by TEXT,
  approval_operation_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  approved_at TEXT,
  PRIMARY KEY(store_id,id),
  FOREIGN KEY(store_id,warehouse_id) REFERENCES inventory_warehouses(store_id,id) ON DELETE RESTRICT,
  FOREIGN KEY(store_id,approval_operation_id) REFERENCES inventory_operations(store_id,id) ON DELETE RESTRICT,
  CHECK(status!='approved' OR (approved_by IS NOT NULL AND approved_at IS NOT NULL AND approval_operation_id IS NOT NULL))
);
CREATE TABLE inventory_stocktake_lines (
  store_id TEXT NOT NULL,
  stocktake_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  expected_milli INTEGER NOT NULL CHECK(typeof(expected_milli)='integer'),
  counted_milli INTEGER CHECK(counted_milli IS NULL OR (typeof(counted_milli)='integer' AND counted_milli>=0)),
  item_revision INTEGER NOT NULL CHECK(item_revision>=0),
  counted_at TEXT,
  reason TEXT NOT NULL DEFAULT '',
  PRIMARY KEY(store_id,stocktake_id,item_id),
  FOREIGN KEY(store_id,stocktake_id) REFERENCES inventory_stocktakes(store_id,id) ON DELETE RESTRICT,
  FOREIGN KEY(store_id,item_id) REFERENCES inventory_items(store_id,id) ON DELETE RESTRICT
);
