const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const files=require('esbuild').buildSync({bundle:true,write:false,outdir:'build-pos-check',jsx:'automatic',stdin:{
  resolveDir:process.cwd(),loader:'tsx',contents:`
    import {createRoot} from 'react-dom/client'
    import {Cashier} from './src/renderer/Cashier'
    createRoot(document.getElementById('app')).render(<Cashier back={()=>{}}/>)
  `}})
async function test(){
 const b=await chromium.launch({channel:'msedge',headless:true})
 try{for(const [width,height,en] of [[1366,768,false],[768,1024,true]]){
  const p=await b.newPage({viewport:{width,height}})
  p.setDefaultTimeout(5000)
  await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<html><body><div id="app"></div></body></html>'}))
  await p.goto('https://test.invalid')
  await p.evaluate(()=>{
    let shift=null
    window.daidar={inventory:{
      sync:async()=>({links:[{id:'1',label:'الفرع الأول'}]}),
      pos:async r=>{
        if(r.action==='open'){shift={id:'first',balance:0};return {ok:true}}
        if(r.action==='state')return {items:[{name:'قميص',label:'أزرق',price:1250,variant:'x',barcode:'012345',step:1000,available:4000}],shift}
        if(r.action==='inbox')return {orders:[{channel:'pos',reference:'sample',net:2500,paid:1,status:'delivered'}]}
        if(r.action==='invoice')return {items:[{name:'قميص',qty:2000,net:2500,tracked:true}],method:'cash'}
        if(r.action==='refund'){
          if(!window.refund){window.refund=r;return {error:'network'}}
          window.retried=r;return {ok:true,amount:r.amount}
        }
        if(r.action==='checkout'){
          if(!window.first){window.first=r;return {error:'network'}}
          window.second=r
          return {ok:true,receipt:{reference:r.reference,lines:'[]',subtotal:2500,discount:0,method:'cash',paid:r.paid}}
        }
      }
    }}
  })
  for(const f of files.outputFiles)if(f.path.endsWith('.css'))await p.addStyleTag({content:f.text})
  for(const f of files.outputFiles)if(f.path.endsWith('.js'))await p.addScriptTag({content:f.text})
  if(en)await p.getByText('EN',{exact:true}).click()
  const input=p.locator('.posshift input')
  await input.fill('10')
  await input.press('Enter')
  await p.locator('.possearch').waitFor()
  for(let i=0;i<2;i++){await p.keyboard.type('012345');await p.keyboard.press('Enter')}
  assert.equal(await p.locator('.poslines input').inputValue(),'2')
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await p.keyboard.press('F9')
  await p.getByText(en?/Retry pending sale/:/استكمال العملية المعلقة/).click()
  await p.locator('.posreceipt').waitFor()
  const [a,c]=await p.evaluate(()=>[window.first,window.second])
  assert.deepEqual(a,c);assert.equal(a.paid,2500);assert.equal(a.lines[0].qty,2000)
  console.log('PASS',width,en?'EN':'AR','keyboard sale + retry')
  await p.locator('.posreceipt button').last().click()
  await p.getByText(en?'Orders & invoices':'الطلبات والفواتير',{exact:true}).click()
  await p.locator('.posorders button').click()
  const fields=p.locator('.poslines input')
  await fields.first().fill('1')
  await fields.last().fill('1')
  await p.getByText(en?/Review refund/:/مراجعة الرد/).click()
  await p.getByText(en?'Confirm':'تأكيد',{exact:true}).click()
  await p.getByText(en?/Retry return/:/استكمال المرتجع/).click()
  await p.getByText(en?/Return recorded/:/تم تسجيل المرتجع/).waitFor()
  const [original,retry]=await p.evaluate(()=>[window.refund,window.retried])
  assert.deepEqual(original,retry)
  assert.equal(original.amount,1250)
  assert.equal(original.lines[0].restock,1000)
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
  console.log('PASS',width,'partial refund + network retry')
  await p.close()
 }}finally{await b.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
