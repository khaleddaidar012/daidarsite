const assert=require('node:assert/strict')
const fs=require('node:fs')
const ts=require('typescript')
const {DatabaseSync}=require('node:sqlite')
const db=new DatabaseSync(':memory:')
db.exec(`
CREATE TABLE hub_users(id TEXT PRIMARY KEY);
INSERT INTO hub_users VALUES ('owner'),('staff'),('other');
CREATE TABLE ec_links(system TEXT,user_id TEXT,local_id TEXT);
INSERT INTO ec_links VALUES ('hub','1','owner'),('hub','2','staff'),('hub','3','other'),
('store','1','a'),('store','1','b'),('store','2','c'),('store','3','d');
CREATE TABLE users(id TEXT,store_id TEXT,role TEXT,is_active INTEGER);
INSERT INTO users VALUES ('a','A','merchant',1),('b','B','merchant',1),('c','A','employee',1),('d','D','merchant',1);
CREATE TABLE stores(id TEXT,name TEXT,is_active INTEGER);
INSERT INTO stores VALUES ('A','Alpha',1),('B','Beta',1),('D','Delta',1);
`)
db.exec(fs.readFileSync('migrations/0048_flow_connections.sql','utf8'))
const adapter={prepare(sql){
  let args=[]
  return {bind(...v){args=v;return this},first(){return db.prepare(sql).get(...args)},all(){return {results:db.prepare(sql).all(...args)}}}
}}
const api={}
new Function('require','exports',ts.transpileModule(fs.readFileSync('functions/lib/flow-connections.ts','utf8'),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
}).outputText)(()=>({json:(data,status=200)=>({data,status})}),api)
const call=(user,body)=>api.flowConnections({DB:adapter,ECOSYSTEM_DB:adapter,ECOSYSTEM_STORE_DB:adapter},user,body)
async function main(){
  assert.deepEqual((await call('owner')).data.stores.map(s=>s.id),['A','B'])
  const body={action:'connect',store:'A',branch:'Main',warehouse:null}
  assert.equal((await call('staff',body)).status,403)
  assert.equal((await call('other',body)).status,403)
  assert.equal((await call('owner',body)).status,200)
  assert.equal((await call('owner',body)).status,409)
  const id=(await call('owner')).data.history[0].id
  const catalog={}
  const json=(data,status=200)=>Response.json(data,{status})
  new Function('require','exports',ts.transpileModule(fs.readFileSync('functions/lib/flow-catalog.ts','utf8'),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
  }).outputText)(name=>name==='./store'?{json}:{flowConnections:async(_,user)=>{const r=await call(user);return json(r.data,r.status)}},catalog)
  const read=user=>catalog.flowCatalog({ECOSYSTEM_STORE_DB:adapter},user,new URL('https://test/?id='+id))
  db.exec(`ALTER TABLE stores ADD COLUMN currency TEXT DEFAULT 'EGP';
    CREATE TABLE products(id TEXT,store_id TEXT,name TEXT,price REAL,is_available INTEGER);
    INSERT INTO products VALUES ('p','A','A',50,1),('q','B','B',100,1),('z','A','Hidden',25,0);`)
  assert.equal((await read('staff')).status,403)
  assert.equal((await read('other')).status,403)
  assert.equal((await (await read('owner')).json()).rows.length,1)
  db.exec(`CREATE TABLE inventory_product_settings(store_id TEXT,product_id TEXT,unit TEXT);
    CREATE TABLE inventory_variants(store_id TEXT,product_id TEXT,id TEXT,is_default INTEGER,name TEXT,options_json TEXT,barcode TEXT,sale_price_minor INTEGER,archived_at TEXT);
    INSERT INTO inventory_variants VALUES ('A','p','red',0,'Red','{}','001',1599,NULL),('A','p','old',0,'Old','{}','002',100,'2026'),('B','p','wrong',0,'Wrong','{}','003',0,NULL);`)
  const rows=(await (await read('owner')).json()).rows
  assert.deepEqual(rows.map(r=>[r.variant,r.barcode,r.minor]),[['red','001',1599]])
  const close={action:'disconnect',id,store:'A'}
  assert.equal((await call('other',{...close,store:'D'})).status,409)
  assert.equal((await call('owner',{...close,store:'B'})).status,409)
  assert.equal((await call('owner',close)).status,200)
  assert.equal((await read('owner')).status,403)
  assert.ok((await call('owner')).data.history[0].closed_at)
  assert.equal((await call('owner',close)).status,409)
  db.exec(`CREATE TABLE inventory_warehouses(id TEXT,store_id TEXT,name TEXT,archived_at TEXT,is_default INTEGER);
  INSERT INTO inventory_warehouses VALUES ('w','A','Depot',NULL,1),('x','A','Old','2025',0),('y','B','Remote',NULL,1)`)
  for(const warehouse of ['x','y',null]) assert.equal((await call('owner',{...body,warehouse})).status,400)
  assert.equal((await call('owner',{...body,warehouse:'w'})).status,200)
  db.exec("UPDATE users SET is_active=0 WHERE id='a'")
  assert.equal((await call('owner')).data.history.length,0)
  assert.equal((await call('owner',close)).status,403)
  console.log('Flow connections: ownership, history, revocation and warehouse checks passed')
}
main()
