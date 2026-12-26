const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const files=require('esbuild').buildSync({bundle:true,write:false,outdir:'reports-check',jsx:'automatic',stdin:{
 resolveDir:process.cwd(),loader:'tsx',contents:`
 import {createRoot} from 'react-dom/client'
 import {Reports} from './src/renderer/Reports'
 createRoot(document.getElementById('app')).render(<Reports back={()=>{}}/>)
 `}})
async function run(){
 const browser=await chromium.launch({channel:'msedge',headless:true})
 try{
  for(const [width,height,en] of [[1366,768,false],[768,1024,true]]){
   const p=await browser.newPage({viewport:{width,height},acceptDownloads:true})
   p.setDefaultTimeout(6000)
   await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<div id="app"></div>'}))
   await p.goto('https://test.invalid')
   await p.evaluate(()=>{
    const at='2026-07-01 21:00:00'
    window.daidar={inventory:{sync:async()=>({links:[{id:'x',label:'متجر القاهرة'},{id:'y',label:'فرع ٢'}]}),
     report:async q=>{
      const web=q.channel!=='pos'&&!q.shift
      const rows=[{reference:'POS-1',invoice:'POS-1',at,kind:'sale',method:'cash',amount:1500,cost:650,source:'pos',shift:'s'},
       {reference:'R-1',invoice:'POS-1',at,kind:'refund',method:'cash',amount:-500,cost:-150,source:'pos',shift:'s'}]
      return {...q,rows,day:q.day||'2026-07-02',web,sales:1500,net:1000,cash:1000,refunds:500,profit:500,
       shifts:[{id:'s',opened_at:at,opening:100}],pending:web?[{id:'Web-1',status:'new',amount:1200,created_at:at}]:[],
       low:[{id:'a',name:'=unsafe',label:'أزرق',barcode:'0011',unit:'piece',available:0,threshold:1000}]}
     }}}
   })
   for(const f of files.outputFiles)if(f.path.endsWith('.css'))await p.addStyleTag({content:f.text})
   for(const f of files.outputFiles)if(f.path.endsWith('.js'))await p.addScriptTag({content:f.text})
   if(en)await p.getByText('English',{exact:true}).click()
   await p.locator('.reportcards button').first().waitFor()
   assert.equal(await p.locator('tbody tr').count(),2)
   await p.locator('.reportcards button').nth(2).click()
   assert.equal(await p.locator('tbody tr').count(),1)
   await p.getByText('R-1',{exact:false}).first().waitFor()
   await p.locator('.reportcards button').nth(5).click()
   await p.getByText('أزرق',{exact:true}).waitFor()
   await p.locator('.reportfilters select').nth(1).selectOption('pos')
   await p.locator('.reportfilters select').nth(2).selectOption('s')
   await p.locator('.reportcards button').first().waitFor()
   assert.equal(await p.locator('.reportcards button').count(),7)
   const download=p.waitForEvent('download')
   await p.getByText('CSV',{exact:true}).click()
   const csv=await fs.readFile(await (await download).path(),'utf8')
   assert.ok(csv.includes('"متجر القاهرة","2026-07-02","pos","s","15.00","5.00","10.00","10.00","5.00"'))
   assert.ok(csv.includes("02/07/2026, 00:00:00")&&csv.includes("'=unsafe")&&csv.includes('"-5.00"'))
   assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
   console.log('PASS',width,'filters, linked records, CSV totals and Cairo date')
   await p.close()
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
