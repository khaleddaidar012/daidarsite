const assert=require('node:assert/strict')
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'flow-offline-'))
const files=require('esbuild').buildSync({bundle:true,write:false,outdir:'offline-check',jsx:'automatic',stdin:{
 resolveDir:process.cwd(),loader:'tsx',contents:`
  import {createRoot} from 'react-dom/client'
  import {Cashier} from './src/renderer/Cashier'
  createRoot(document.getElementById('app')).render(<Cashier back={()=>{}}/>)
 `}})
let browser,receipt,attempts=0,checks=0,scenario='lost'
async function start(offline=false){
 browser=await chromium.launchPersistentContext(profile,{channel:'msedge',headless:true})
 const page=await browser.newPage()
 page.setDefaultTimeout(6000)
 await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<body><div id="app"></div></body>'}))
 await page.goto('https://test.invalid')
 await browser.setOffline(offline)
 await page.waitForFunction(isOffline=>navigator.onLine!==isOffline,offline)
 page.on('pageerror',e=>console.log(e.message))
 await page.exposeFunction('mockServer',async b=>{
   if(b.action==='checkout'){
     attempts++
     if(scenario==='conflict')return {error:'price_changed'}
     if(scenario==='lost')receipt=b
     return {error:'network'}
   }
   if(b.action==='verify'){
     checks++
     if(!receipt||b.operation.reference!==receipt.reference)return {error:'not_recorded'}
     assert.deepEqual(b.operation,receipt)
     return {ok:true}
   }
   throw Error(b.action)
 })
 await page.evaluate(()=>{
   window.daidar={inventory:{
    sync:async()=>({offline:!navigator.onLine,links:[{id:'1',label:'Store A'}]}),
    pos:async b=>b.action==='state'?{items:[{name:'Item',label:'Blue',price:1250,variant:'v',barcode:'1234',step:1000,available:5000}],shift:{id:'s'},offline:!navigator.onLine}:window.mockServer(b)
   }}
 })
 for(const f of files.outputFiles)if(f.path.endsWith('.css'))await page.addStyleTag({content:f.text})
 for(const f of files.outputFiles)if(f.path.endsWith('.js'))await page.addScriptTag({content:f.text})
 return page
}
async function add(p){
 const input=p.locator('.possearch')
 await input.fill('1234');await input.press('Enter')
 await p.locator('.poslines input').waitFor()
}
async function test(){
 let p=await start()
 await add(p);await p.keyboard.press('F9')
 await p.getByText(/استكمال العملية المعلقة/).waitFor()
 await p.waitForFunction(()=>document.querySelector('[role=status]')?.textContent!=='جارٍ التحقق…')
 await browser.close()
 p=await start(true)
 await p.getByText(/استكمال العملية المعلقة/).waitFor()
 assert.equal(attempts,1);assert.equal(checks,0)
 await browser.setOffline(false)
 await p.locator('.possearch').waitFor()
 assert.equal(checks,1);assert.equal(attempts,1)
 const queue=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('flow.outbox.v1.1')))
 assert.equal((await queue()).entries[0].status,'done')
 assert.ok((await queue()).last)
 console.log('PASS lost reply + desktop restart + reconnect verified one receipt')
 await browser.setOffline(true)
 await p.getByText(/بدون اتصال/).waitFor()
 await add(p);await p.keyboard.press('F9')
 assert.equal(attempts,1)
 await p.waitForFunction(()=>document.querySelector('[role=status]')?.textContent!=='جارٍ التحقق…')
 await browser.close()
 p=await start(true)
 await p.locator('.poslines input').waitFor()
 assert.ok(await p.locator('.poslayout .primary').isDisabled())
 await browser.setOffline(false)
 await p.getByText('راجعت السلة').click()
 scenario='conflict'
 await p.locator('.poslayout .primary').click()
 await p.locator('.sync-center summary').click()
 await p.locator('[data-sync=conflict]').waitFor()
 assert.equal((await queue()).entries[0].reason,'price_changed')
 assert.equal(attempts,2)
 console.log('PASS offline draft persisted; shared sale blocked; price conflict visible')
 await p.waitForFunction(()=>document.querySelector('[role=status]')?.textContent!=='جارٍ التحقق…')
 await browser.close()
 scenario='unrecorded'
 p=await start()
 await add(p);await p.keyboard.press('F9')
 await p.getByText(/استكمال العملية المعلقة/).waitFor()
 await p.waitForFunction(()=>document.querySelector('[role=status]')?.textContent!=='جارٍ التحقق…')
 await browser.close()
 p=await start()
 await p.getByText(/استكمال العملية المعلقة/).waitFor()
 assert.equal((await queue()).entries[0].reason,'not_recorded')
 assert.equal(attempts,3)
 console.log('PASS unrecorded sale requires manual confirmation')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{
 await browser?.close()
 if(path.dirname(profile)===os.tmpdir()&&path.basename(profile).startsWith('flow-offline-'))fs.rmSync(profile,{recursive:true,force:true,maxRetries:3})
})
