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
  await p.close()
 }}finally{await b.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
