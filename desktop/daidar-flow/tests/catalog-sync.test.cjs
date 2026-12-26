const assert=require('node:assert/strict')
const {test}=require('node:test')
const {ProductsStore}=require('../dist/inventory-store.cjs')
const row=i=>({product:String(i),name:'منتج '+i,price:12.34,minor:null,currency:'EGP',unit:'piece',variant:null,options:'{}',label:'',barcode:'000'+i})
test('1000 products twice, changes, atomic stale preview and conflict isolation',()=>{
 const db=new ProductsStore(':memory:')
 const catalog={store:'one',rows:Array.from({length:1000},(_,i)=>row(i))}
 const apply=()=>db.sync(catalog,db.sync(catalog).fingerprint)
 const count=()=>db.list({search:'',page:1}).matched
 const preview=db.sync(catalog)
 assert.equal(count(),0)
 assert.equal(preview.created,1000,preview.conflicts[0])
 assert.equal(apply().created,1000)
 assert.equal(apply().unchanged,1000)
 assert.equal(count(),1000)
 catalog.rows[0].price=55
 const old=db.sync(catalog)
 catalog.rows[1].price=56
 assert.throws(()=>db.sync(catalog,old.fingerprint),/stale/)
 assert.equal(db.sync(catalog).updated,2)
 catalog.rows[0].barcode='0099999'
 catalog.rows[2].barcode=catalog.rows[3].barcode
 catalog.rows[4].unit='kg'
 catalog.rows[5].price=-1
 catalog.rows.push({...row(1001),product:'shirt',variant:'red',label:'أحمر',minor:999})
 catalog.rows.push({...row(1002),product:'shirt',variant:'blue',label:'أزرق',minor:599})
 const result=apply()
 assert.equal(result.updated,2)
 assert.equal(result.created,2)
 assert.equal(result.conflicts.length,4)
 assert.equal(count(),1002)
 assert.equal(db.list({search:'0099999',page:1}).matched,1)
 assert.equal(db.list({search:'أزرق',page:1}).matched,1)
 db.close()
})
test('quantity stays local and a local price edit blocks overwrites',()=>{
 const db=new ProductsStore(':memory:')
 const catalog={store:'one',rows:[row(1)]}
 const apply=()=>db.sync(catalog,db.sync(catalog).fingerprint)
 const get=()=>db.list({search:'',page:1}).items[0]
 const edit=price=>db.update({...get(),draft:{name:get().name,barcode:get().barcode,unit:'قطعة',sellingPrice:price,quantity:'7'}})
 apply()
 edit('12.34')
 catalog.rows[0].price=60
 assert.equal(apply().updated,1)
 assert.equal(get().quantity,7000)
 assert.equal(get().selling_price,6000)
 edit('80')
 catalog.rows[0].price=70
 assert.equal(apply().conflicts.length,1)
 assert.equal(get().selling_price,8000)
 db.close()
})
