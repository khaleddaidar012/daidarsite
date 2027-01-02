const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright')
const { build } = require(process.env.ESBUILD_PATH || 'esbuild')
const fs = require('node:fs')
const origin = 'https://hub.test'

async function test() {
  const bundle = await build({
    stdin: { loader:'tsx', resolveDir:process.cwd(), contents:`
      import { createRoot } from 'react-dom/client'
      import { HubSignIn } from './src/components/ecosystem/HubSignIn'
      import { BusinessSettings } from './src/components/ecosystem/BusinessSettings'
      const lang=location.pathname.split('/')[1]
      createRoot(document.getElementById('root')).render(location.pathname.endsWith('/account')
        ? <BusinessSettings ar={lang==='ar'} viewer="sample"/> : <HubSignIn lang={lang}/>)
    ` },
    loader:{'.css':'empty'}, bundle:true, write:false, minify:true, jsx:'automatic',
    plugins: [{ name: 'test-session', setup(builder) {
      builder.onResolve({filter:/HubAuthProvider$/}, () => ({ path:'auth', namespace:'stub' }))
      builder.onLoad({filter:/.*/,namespace:'stub'},()=>({
        contents:'export const useHubAuth = () => ({google:true,config:true}); export function clearHubAuthCache(){}'
      }))
    }}]
  })
  const css=fs.readFileSync('src/components/ecosystem/hub-entry.css','utf8')
  const browser=await chromium.launch({channel:process.env.HUB_BROWSER||'chrome'})
  try {
    const page=await browser.newPage()
    page.setDefaultTimeout(6000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    let saved={companyName:'دعيدر للتجارة',multiBranch:true,revision:1}
    await page.route('**/*',route=>{
      const req=route.request(),url=new URL(req.url())
      if(url.origin!==origin)return route.abort()
      if(url.pathname==='/form.js')return route.fulfill({contentType:'text/javascript',body:Buffer.from(bundle.outputFiles[0].contents)})
      if(url.pathname==='/api/hub/business'){
        assert.equal(url.searchParams.get('viewer'),'sample')
        if(req.method()==='POST'){
          const data=req.postDataJSON()
          assert.equal(data.revision,saved.revision)
          saved={...data,revision:saved.revision+1}
        }
        return route.fulfill({json:saved})
      }
      if(url.pathname.startsWith('/api/'))return route.fulfill({json:{success:true}})
      const ar=url.pathname.startsWith('/ar/')
      return route.fulfill({contentType:'text/html',body:`<!doctype html><html dir="${ar?'rtl':'ltr'}" lang="${ar?'ar':'en'}" class="${url.searchParams.has('dark')?'dark':''}"><meta charset="utf-8">
        <style>*{box-sizing:border-box}body,h2,p{margin:0}button,input{font:inherit;background:transparent;border:none;color:inherit}a{text-decoration:none}.text-center{text-align:center}.w-full{width:100%}${css}</style>
        <body><main class="he-root" dir="${ar?'rtl':'ltr'}"><div class="he-stage"><div class="he-card" id="root"></div></div></main><script src="/form.js"></script></body></html>`})
    })
    const shots=process.env.HUB_PROFILE_SHOTS
    for(const lang of ['ar','en'])for(const w of [320,390,768,1440]){
      await page.setViewportSize({width:w,height:900})
      for(const path of ['login','login?mode=signup','account','account?dark']){
        await page.goto(origin+'/'+lang+'/hub/'+path)
        await page.waitForSelector('input[name=multiBranch]')
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('input')].every(e=>e.getBoundingClientRect().left>=0&&e.getBoundingClientRect().right<=innerWidth)),lang+w+path)
        if(shots && lang==='ar' && [390,1440].includes(w))await page.screenshot({path:shots+'/BR12-'+path.replace(/[^a-z]/g,'-')+'-'+w+'.png',fullPage:true})
      }
    }
    await page.goto(origin+'/ar/hub/account')
    await page.fill('[name=companyName]','نور للمفروشات')
    await page.uncheck('[name=multiBranch]')
    await page.click('button[type=submit]')
    await page.waitForSelector('[role=status]')
    await page.reload()
    assert.equal(await page.inputValue('[name=companyName]'),'نور للمفروشات')
    assert.equal(await page.isChecked('[name=multiBranch]'),false)
    await page.goto(origin+'/ar/hub/login?mode=signup')
    await page.fill('[name=name]','Demo')
    await page.fill('[name=companyName]','   ')
    await page.fill('[name=email]','demo@example.test')
    await page.fill('[name=password]','test-password-1234')
    await page.click('button[type=submit]')
    await page.waitForSelector('[role=alert]')
    await page.fill('[name=companyName]','دعيدر 2')
    await page.check('[name=multiBranch]')
    const sent=page.waitForRequest(origin+'/api/hub/signup')
    await page.click('button[type=submit]')
    const data=(await sent).postDataJSON()
    assert.equal(data.companyName,'دعيدر 2')
    assert.equal(data.multiBranch,true)
    assert.deepEqual(errors,[])
    console.log('PASS signup, login, profile, light/dark, RTL/LTR at 320/390/768/1440')
  } finally {await browser.close()}
}
test().catch(error=>{console.error(error);process.exitCode=1})
