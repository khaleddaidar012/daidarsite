const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs/promises')
const path=require('node:path')
const os=require('node:os')
const code=require('esbuild').buildSync({entryPoints:['src/main/ecosystem.ts'],bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text
const bundle={exports:{}}
new Function('require','module',code)(require,bundle)
const account=bundle.exports
test('unexpired session reads cached branch and items only, never on denial or another session',async t=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'flow-cache-test-'))
 t.after(()=>fs.rm(directory,{recursive:true,force:true}))
 const login=token=>fs.writeFile(path.join(directory,'ecosystem-account.dpapi'),JSON.stringify({token:token.repeat(72),expiresAt:5000}))
 let now=100,mode='ok'
 // Identity codecs replace Windows safeStorage only inside this test.
 const create=()=>new account.EcosystemAccount({origin:'https://test.invalid',directory,now:()=>now,
  encrypt:s=>Buffer.from(s),decrypt:b=>b.toString(),fetcher:async url=>{
    if(mode==='offline')throw Error('network')
    if(mode==='denied')return Response.json({error:'forbidden'},{status:403})
    if(url.endsWith('flow-connections'))return Response.json({stores:[{id:'a'}],history:[{id:'a'},{id:'b',closed_at:1}]})
    return Response.json({items:[{name:'Sample'}],last:{paid:300},max:20,shift:{id:'s',balance:1000}})
  }})
 const state={action:'state',id:'a'}
 await login('a')
 await create().flowData()
 await create().stock(state,true)
 mode='offline'
 assert.equal((await create().flowData()).history.length,1)
 assert.deepEqual(await create().stock(state,true),{offline:true,items:[{name:'Sample'}],max:0,shift:{id:'s'},cachedAt:100})
 await assert.rejects(create().stock({...state,id:'b'},true))
 await assert.rejects(create().stock({action:'checkout',id:'a'},true))
 await login('b')
 await assert.rejects(create().flowData())
 await login('a')
 now=6000
 assert.equal((await create().stock(state,true)).error,'session')
 now=100
 mode='denied'
 await assert.rejects(create().stock(state,true),/403/)
 mode='offline'
 await assert.rejects(create().stock(state,true))
})
