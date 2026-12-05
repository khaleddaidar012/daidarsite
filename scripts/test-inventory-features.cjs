const assert = require('node:assert/strict');
const {load,fixture,apiClient} = require('./inventory-test-helpers.cjs');
async function test(){
 const {sqlite,DB,actor}=fixture();
 try {
  const owner=await apiClient(DB,actor('ua')),admin=await apiClient(DB,actor('admin'));
  const env={INVENTORY_BASIC_ENABLED:'true',INVENTORY_ADVANCED_ENABLED:'true'};
  const access=async(flags=env)=>(await owner('inventory/access','GET',undefined,{env:flags})).json();
  const original=sqlite.prepare('SELECT * FROM subscriptions ORDER BY id').all();
  const grant={operation_id:crypto.randomUUID(),feature:'basic',enabled:true,reason:'Local test approval'};
  assert.equal((await access()).basic,false);
  assert.equal((await owner('inventory/entitlements','PUT',grant)).status,403);
  assert.equal((await admin('inventory/entitlements?store_id=a','PUT',grant,{origin:'https://evil.example'})).status,403);
  assert.equal((await admin('inventory/entitlements?store_id=a','PUT',{...grant,price:1})).status,400);
  assert.equal((await admin('inventory/entitlements?store_id=a','PUT',grant)).status,200);
  assert.equal((await access()).basic,true); assert.equal((await access()).advanced,false);
  assert.equal((await access({})).basic,false);
  assert.equal((await admin('inventory/entitlements?store_id=a','PUT',grant)).status,200);
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM inventory_operations').get().n,1);
  assert.equal((await admin('inventory/entitlements?store_id=a','PUT',{...grant,enabled:false})).status,409);
  assert.equal((await admin('inventory/entitlements?store_id=a','PUT',{...grant,operation_id:crypto.randomUUID(),feature:'advanced'})).status,200);
  assert.equal((await access()).advanced,true);
  assert.equal((await access({INVENTORY_BASIC_ENABLED:'true'})).advanced,false);
  const sec=load('matjari/lib/inventory/security.ts'),features=load('matjari/lib/inventory/features.ts');
  const ctx={storeId:'a',actor:actor('ua')};
  const identity=await sec.inventoryOperationIdentity(ctx,crypto.randomUUID(),'guard-test',{});
  await features.requireInventoryFeature(DB,ctx,env);
  sqlite.exec("UPDATE inventory_entitlements SET enabled=0 WHERE feature='basic'");
  await assert.rejects(sec.commitInventoryOperation(DB,ctx,identity,'guard-test',[
   features.inventoryGrantAssertion(DB,ctx),DB.prepare("UPDATE stores SET bio='unauthorized' WHERE id='a'")
  ],{}),/CHECK constraint/);
  assert.equal(await sec.previousInventoryOperation(DB,ctx,identity),null);
  assert.equal((await access()).advanced,false);
  assert.equal(sqlite.prepare("SELECT bio FROM stores WHERE id='a'").get().bio,'');
  sqlite.exec("UPDATE inventory_entitlements SET enabled=1,expires_at='2000-01-01T00:00:00.000Z' WHERE feature='basic'");
  assert.equal((await access()).basic,false);
  assert.deepEqual(sqlite.prepare('SELECT * FROM subscriptions ORDER BY id').all(),original);
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM inventory_write_guards').get().n,0);
  sqlite.exec('DROP TABLE inventory_entitlements'); assert.equal((await access()).basic,false);
  console.log('Inventory features passed: explicit admin grants, default-off release flags, advanced requires basic, expiry/revocation, atomic recheck, audited retries/conflicts, legacy missing-schema denial and unchanged subscriptions/prices.');
 }finally{sqlite.close();}
}
test().catch(e=>{console.error(e);process.exitCode=1;});
