const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync, backup } = require('node:sqlite');

const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'matjari/migrations');
const migration = fs.readFileSync(path.join(dir, '0011_inventory_foundation.sql'), 'utf8');
let assertions = 0;
function rejects(db, sql, message = /constraint|immutable/i) {
  assert.throws(() => db.exec(sql), message); assertions++;
}
function base() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys=ON');
  for (const file of fs.readdirSync(dir).filter(f => /^00\d\d_.*\.sql$/.test(f) && f < '0011').sort()) {
    db.exec(fs.readFileSync(path.join(dir, file), 'utf8'));
  }
  return db;
}
function apply(db) {
  db.exec('BEGIN');
  try { db.exec(migration); db.exec('COMMIT'); }
  catch (error) { db.exec('ROLLBACK'); throw error; }
}
function legacy(db) {
  db.exec(`
    INSERT INTO stores(id,name,activity_type) VALUES('a','Store A','shop'),('b','Store B','shop');
    INSERT INTO products(id,store_id,name,price,image_data) VALUES('pa','a','Old product',12.75,'https://example.test/a.png'),('pb','b','Other product',3,'https://example.test/b.png');
    INSERT INTO orders(id,store_id,customer_name,customer_phone,items_json,total_price,status) VALUES('oa','a','Test','000','[]',12.75,'delivered'),('ob','b','Test','000','[]',3,'new');
  `);
}
async function main() {
  const empty = base(); apply(empty);
  assert.equal(empty.prepare('SELECT count(*) AS n FROM inventory_items').get().n, 0);
  assert.equal(empty.prepare('SELECT count(*) AS n FROM inventory_settings').get().n, 0);
  empty.close();
  const db = base(); legacy(db);
  const oldProducts = db.prepare('SELECT * FROM products ORDER BY id').all();
  const oldOrders = db.prepare('SELECT * FROM orders ORDER BY id').all();
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'daidar-inventory-schema-'));
  const snapshot = path.join(temp, 'before.sqlite');
  try {
    await backup(db, snapshot);
    apply(db);
    assert.deepEqual(db.prepare('SELECT * FROM products ORDER BY id').all(), oldProducts);
    assert.deepEqual(db.prepare('SELECT * FROM orders ORDER BY id').all(), oldOrders);
    assert.equal(db.prepare('SELECT count(*) AS n FROM inventory_items').get().n, 0);
    assert.equal(db.prepare('SELECT count(*) AS n FROM inventory_settings').get().n, 0);
    db.exec(`INSERT INTO inventory_settings(store_id) VALUES('a');`);
    const settings = db.prepare('SELECT * FROM inventory_settings').get();
    assert.equal(settings.basic_enabled, 0); assert.equal(settings.advanced_enabled, 0);
    assert.equal(settings.fulfillment_status, 'shipped'); assert.equal(settings.reservation_policy, 'manual');
    assert.equal(settings.reservation_expiry_minutes, null);
    rejects(db, `UPDATE inventory_settings SET fulfillment_status=NULL`);
    rejects(db, `UPDATE inventory_settings SET advanced_enabled=1`);
    rejects(db, `UPDATE inventory_settings SET reservation_policy='timed'`);
    rejects(db, `UPDATE inventory_settings SET reservation_policy='manual',reservation_expiry_minutes=30`);
    db.exec(`UPDATE inventory_settings SET fulfillment_status='shipped',reservation_policy='timed',reservation_expiry_minutes=1440,basic_enabled=1;
      INSERT INTO inventory_warehouses(store_id,id,name,is_default) VALUES('a','wa','Main',1),('b','wb','Main',1);
      INSERT INTO inventory_product_settings(store_id,product_id) VALUES('a','pa'),('b','pb');
      INSERT INTO inventory_variants(store_id,id,product_id,is_default,sku,barcode) VALUES('a','va','pa',1,'SKU','001234'),('b','vb','pb',1,'SKU','001234');
      INSERT INTO inventory_items(store_id,id,variant_id,warehouse_id) VALUES('a','ia','va','wa'),('b','ib','vb','wb');
    `);
    rejects(db, `INSERT INTO inventory_warehouses(store_id,id,name,is_default) VALUES('a','duplicate','Main2',1)`);
    rejects(db, `UPDATE inventory_warehouses SET archived_at='2026-12-05' WHERE id='wa'`);
    rejects(db, `INSERT INTO inventory_product_settings(store_id,product_id) VALUES('b','pa')`);
    rejects(db, `UPDATE inventory_product_settings SET unit='custom' WHERE store_id='a'`);
    rejects(db, `UPDATE inventory_product_settings SET quantity_step_milli=1 WHERE store_id='a'`);
    db.exec(`UPDATE inventory_product_settings SET unit='kg',quantity_step_milli=1 WHERE store_id='a'`);
    rejects(db, `INSERT INTO inventory_variants(store_id,id,product_id,sku) VALUES('a','duplicate','pa','SKU')`);
    rejects(db, `INSERT INTO inventory_variants(store_id,id,product_id,barcode) VALUES('a','duplicate','pa','001234')`);
    rejects(db, `INSERT INTO inventory_variants(store_id,id,product_id,is_default) VALUES('a','duplicate','pa',1)`);
    rejects(db, `INSERT INTO inventory_items(store_id,id,variant_id,warehouse_id) VALUES('a','cross','vb','wa')`);
    rejects(db, `INSERT INTO inventory_items(store_id,id,variant_id,warehouse_id) VALUES('a','cross','va','wb')`);
    rejects(db, `UPDATE inventory_items SET on_hand_milli=1.25 WHERE id='ia'`);
    rejects(db, `UPDATE inventory_items SET reserved_milli=-1 WHERE id='ia'`);
    rejects(db, `UPDATE inventory_items SET stock_value_minor=-1 WHERE id='ia'`);
    rejects(db, `UPDATE inventory_items SET on_hand_milli=1000000000001 WHERE id='ia'`);
    db.exec(`INSERT INTO inventory_operations(store_id,id,kind,payload_hash,actor_id,actor_name,result_json) VALUES('a','op','opening','${'a'.repeat(64)}','test','Test','{}');
      INSERT INTO inventory_movements(store_id,id,operation_id,line_no,item_id,kind,before_milli,delta_milli,after_milli,value_before_minor,value_delta_minor,value_after_minor,reason) VALUES('a','ma','op',0,'ia','opening',0,1250,1250,0,2500,2500,'Opening');`);
    rejects(db, `UPDATE inventory_movements SET notes='tampered'`);
    rejects(db, `DELETE FROM inventory_movements`);
    rejects(db, `UPDATE inventory_operations SET payload_hash='${'b'.repeat(64)}'`);
    rejects(db, `DELETE FROM inventory_operations`);
    rejects(db, `INSERT INTO inventory_movements(store_id,id,operation_id,line_no,item_id,kind,before_milli,delta_milli,after_milli,value_before_minor,value_delta_minor,value_after_minor,reason) VALUES('a','bad','op',1,'ia','adjustment',0,1000,2000,0,0,0,'Wrong total')`);
    rejects(db, `INSERT INTO inventory_movements(store_id,id,operation_id,line_no,item_id,kind,before_milli,delta_milli,after_milli,value_before_minor,value_delta_minor,value_after_minor,reason) VALUES('a','bad','op',1,'ib','adjustment',0,1000,1000,0,0,0,'Wrong tenant')`);
    rejects(db, `INSERT INTO inventory_movements(store_id,id,operation_id,line_no,item_id,kind,before_milli,delta_milli,after_milli,value_before_minor,value_delta_minor,value_after_minor,reason) VALUES('a','bad','op',0,'ia','adjustment',0,1000,1000,0,0,0,'Duplicate line')`);
    rejects(db, `DELETE FROM products WHERE id='pa'`);
    rejects(db, `DELETE FROM stores WHERE id='a'`);
    db.exec(`INSERT INTO inventory_reservations(store_id,id,order_id,order_line_no,item_id,quantity_milli) VALUES('a','ra','oa',0,'ia',1000)`);
    rejects(db, `INSERT INTO inventory_reservations(store_id,id,order_id,order_line_no,item_id,quantity_milli) VALUES('a','cross','ob',0,'ia',1000)`);
    rejects(db, `INSERT INTO inventory_reservations(store_id,id,order_id,order_line_no,item_id,quantity_milli) VALUES('a','cross','oa',1,'ib',1000)`);
    rejects(db, `DELETE FROM orders WHERE id='oa'`);
    db.exec(`INSERT INTO inventory_suppliers(store_id,id,name) VALUES('a','sa','Supplier A'),('b','sb','Supplier B');
      INSERT INTO inventory_purchase_orders(store_id,id,supplier_id,warehouse_id,purchased_on,actor_id) VALUES('a','purchase','sa','wa','2026-12-05','test');
      INSERT INTO inventory_purchase_lines(store_id,id,purchase_id,variant_id,ordered_milli,unit_cost_minor) VALUES('a','line','purchase','va',5000,2000);`);
    assert.equal(db.prepare("SELECT on_hand_milli FROM inventory_items WHERE id='ia'").get().on_hand_milli, 0, 'Purchase drafts must not increase stock');
    rejects(db, `UPDATE inventory_purchase_orders SET supplier_id='sb'`);
    rejects(db, `UPDATE inventory_purchase_lines SET received_milli=6000`);
    db.exec(`UPDATE inventory_purchase_lines SET received_milli=1000`);
    rejects(db, `INSERT INTO inventory_supplier_products(store_id,supplier_id,product_id) VALUES('a','sa','pb')`);
    db.exec(`INSERT INTO inventory_batches(store_id,id,item_id,batch_number,expires_on,on_hand_milli) VALUES('a','batch','ia','001','2027-01-01',1000);
      INSERT INTO inventory_stocktakes(store_id,id,warehouse_id,actor_id) VALUES('a','count','wa','test');
      INSERT INTO inventory_stocktake_lines(store_id,stocktake_id,item_id,expected_milli,counted_milli,item_revision) VALUES('a','count','ia',0,1000,0);`);
    rejects(db, `UPDATE inventory_batches SET reserved_milli=1001`);
    rejects(db, `UPDATE inventory_stocktakes SET status='approved'`);
    rejects(db, `INSERT INTO inventory_stocktake_lines(store_id,stocktake_id,item_id,expected_milli,item_revision) VALUES('a','count','ib',0,0)`);
    assert.equal(db.prepare("SELECT on_hand_milli FROM inventory_items WHERE id='ia'").get().on_hand_milli, 0, 'Draft count must not change stock');

    // A constraint failure in a write transaction must undo the earlier write.
    db.exec('BEGIN');
    db.exec("UPDATE inventory_items SET on_hand_milli=4000 WHERE id='ia'");
    rejects(db, `UPDATE inventory_items SET reserved_milli=-1 WHERE id='ia'`);
    db.exec('ROLLBACK');
    assert.equal(db.prepare("SELECT on_hand_milli FROM inventory_items WHERE id='ia'").get().on_hand_milli, 0);
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(), []);
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    const restored = new DatabaseSync(snapshot); restored.exec('PRAGMA foreign_keys=ON');
    assert.deepEqual(restored.prepare('SELECT * FROM products ORDER BY id').all(), oldProducts);
    assert.deepEqual(restored.prepare('SELECT * FROM orders ORDER BY id').all(), oldOrders);
    assert.equal(restored.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name='inventory_items'").get().n, 0);
    apply(restored);
    assert.deepEqual(restored.prepare('PRAGMA foreign_key_check').all(), []);
    assert.equal(restored.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
    restored.close();
    console.log(`Inventory schema passed: ${assertions} rejected invalid writes; fresh/legacy migrations, private metadata, tenant keys, history protection, draft safety, transaction rollback and native local backup/recovery. No remote D1 or API lifecycle test performed.`);
  } finally {
    db.close();
    // Only this test's known generated backup is removed, never recursive deletion.
    if (fs.existsSync(snapshot)) fs.unlinkSync(snapshot);
    fs.rmdirSync(temp);
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
