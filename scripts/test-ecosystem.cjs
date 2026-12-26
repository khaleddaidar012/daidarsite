const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),{DatabaseSync}=require('node:sqlite');
const cache=new Map();let joseOverride;
function load(file,deps={}){file=path.resolve(file);const injected=Object.keys(deps).length>0;if(!injected&&cache.has(file))return cache.get(file);const m={exports:{}};if(!injected)cache.set(file,m.exports);new Function('require','module','exports',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(n=>Object.prototype.hasOwnProperty.call(deps,n)?deps[n]:n==='jose'&&joseOverride?joseOverride:n.startsWith('.')?load(path.resolve(path.dirname(file),n)+'.ts'):require(n),m,m.exports);if(!injected)cache.set(file,m.exports);return m.exports}
function db(files){const sqlite=new DatabaseSync(':memory:');sqlite.exec('PRAGMA foreign_keys=ON');for(const file of files)sqlite.exec(fs.readFileSync(file,'utf8'));return{sqlite,prepare(sql){let args=[];return{bind(...v){args=v;return this},async first(){return sqlite.prepare(sql).get(...args)||null},async all(){return{results:sqlite.prepare(sql).all(...args)}},async run(){return sqlite.prepare(sql).run(...args)}}},async batch(items){sqlite.exec('BEGIN');try{const out=[];for(const i of items)out.push(await i.run());sqlite.exec('COMMIT');return out}catch(e){sqlite.exec('ROLLBACK');throw e}}}}
const center=db(['ecosystem/migrations/0001_identity.sql']),hubDB=db(['migrations/0001_admin.sql','migrations/0003_hub.sql','migrations/0012_system_management_subscriptions.sql']),storeDB=db(['matjari/migrations/0001_initial_schema.sql','matjari/migrations/0002_auth_sessions.sql','matjari/migrations/0003_subscription_payment_requests.sql','matjari/migrations/0005_domain_requests.sql','matjari/migrations/0006_existing_domain_links.sql','matjari/migrations/0007_store_short_links.sql','matjari/migrations/0008_opaque_store_short_links.sql','matjari/migrations/0009_order_notes.sql']);
const common={ECOSYSTEM_DB:center,ECOSYSTEM_STORE_DB:storeDB,ECOSYSTEM_HUB_DB:hubDB,ECOSYSTEM_HUB_ORIGIN:'https://hub.example',ECOSYSTEM_STORE_ORIGIN:'https://store.example',HUB_GOOGLE_CLIENT_ID:'google-test',HUB_GOOGLE_CLIENT_SECRET:'unused-test-secret'};
const hubEnv={...common,DB:hubDB,ECOSYSTEM_OWNER_LOCAL_ID:'owner'},storeEnv={...common,DB:storeDB,ECOSYSTEM_OWNER_LOCAL_ID:'owner'};
const eco=load('shared/ecosystem.ts'),auth=load('matjari/lib/auth.ts'),hub=load('functions/api/hub/[[path]].ts'),store=load('matjari/functions/api/[[route]].ts'),hubAdapter=load('functions/lib/ecosystem.ts').hubAdapter(hubEnv),storeAdapter=load('matjari/lib/ecosystem.ts').storeAdapter(storeEnv);
const request=(host,p,method='GET',body,cookie='')=>new Request('https://'+host+'.example'+p,{method,headers:{Cookie:cookie,Origin:'https://'+host+'.example','Content-Type':'application/json','CF-Connecting-IP':'203.0.113.4'},body:body===undefined?undefined:JSON.stringify(body)});
const ec=(host,p,cookie='',method='GET',body)=>eco.ecosystem(request(host,'/api/ecosystem/'+p,method,body,cookie),host==='hub'?hubEnv:storeEnv,host==='hub'?hubAdapter:storeAdapter);
const cookie=(r)=>r.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ');
const data=async r=>{assert.equal(r.status,200,await r.clone().text());return r.json()};
async function test(){
 const pass=await auth.passwordHash('owner password 123');storeDB.sqlite.prepare("INSERT INTO users(id,username,email,password,role) VALUES('owner','owner','owner@example.test',?,'super_admin')").run(pass);
 let owner=await store.onRequest({request:request('store','/api/auth/login','POST',{username:'owner',password:'owner password 123'}),env:storeEnv});await data(owner);let ownerCookie=cookie(owner);
 const ownerIdentity=(await data(await ec('store','session',ownerCookie))).user;assert.equal(ownerIdentity.platform_admin,true);
 assert.equal((await ec('store','admin')).status,403);
 assert.equal((await ec('store','admin',ownerCookie)).status,200);
 const start=await ec('hub','login?via=store');assert.equal(start.status,303);let callbackCookies=cookie(start);
 const authz=await ec('store',new URL(start.headers.get('location')).search?'authorize'+new URL(start.headers.get('location')).search:'',ownerCookie);assert.equal(authz.status,303);
 const callbackUrl=new URL(authz.headers.get('location'));const callback=await ec('hub','callback'+callbackUrl.search,callbackCookies);assert.equal(callback.status,303);
 const hubCookie=cookie(callback);assert.equal((await data(await ec('hub','session',hubCookie))).user.id,ownerIdentity.id);
 assert.equal((await ec('hub','callback'+callbackUrl.search,callbackCookies)).status,401);
 const localHub=await data(await hub.onRequest({request:request('hub','/api/hub/session','GET',undefined,hubCookie),env:hubEnv}));assert(localHub.user.id);assert.notEqual(localHub.user.id,ownerIdentity.id);
 assert.equal((await ec('hub','authorize?client=evil&state='+eco.ecoRandom()+'&challenge='+'x'.repeat(43),hubCookie)).status,400);
 const sharedEmail='shared@example.test';
 const hs=await hub.onRequest({request:request('hub','/api/hub/signup','POST',{name:'Existing Hub',email:sharedEmail,password:'hub password 12345'}),env:hubEnv});await data(hs);const hCookie=cookie(hs),hubId=(await data(await ec('hub','session',hCookie))).user.id;
 const pa=await hub.onRequest({request:request('hub','/api/hub/signup','POST',{name:'Payment admin',email:'payment-admin@example.test',password:'payment admin password 12345'}),env:hubEnv});await data(pa);const paCookie=cookie(pa),paUserId=(await data(await ec('hub','session',paCookie))).user.id;center.sqlite.prepare("INSERT INTO ec_roles(system,local_id,user_id,role) VALUES('hub',?,?,'platform_admin')").run(paUserId,paUserId);
 const sr=await store.onRequest({request:request('store','/api/auth/register','POST',{store_name:'مؤسسة الاختبار',activity_type:'عام',whatsapp_number:'01000000000',email:sharedEmail,username:'merchant',password:'store password 123',role:'super_admin'}),env:storeEnv});const merchant=await data(sr),sCookie=cookie(sr),storeIdentity=(await data(await ec('store','session',sCookie))).user;
 // Represent an existing store awaiting activation. New registrations now start a trial.
 storeDB.sqlite.prepare('UPDATE stores SET is_active=0 WHERE id=?').run(merchant.store.id);
 storeDB.sqlite.prepare("UPDATE subscriptions SET status='awaiting_activation',plan_name='الباقة المجانية',notes=NULL,price=0 WHERE store_id=?").run(merchant.store.id);
 await storeAdapter.sync(storeIdentity,merchant.user.id);
 // All store owners authenticate through the same Hub form/API, without merging identities.
 let loginSequence=0;const unifiedLogin=async(identifier,password,extra={})=>{const req=request('hub','/api/hub/login','POST',{email:identifier,password,...extra});req.headers.set('CF-Connecting-IP','198.51.100.'+(++loginSequence));return hub.onRequest({request:req,env:hubEnv})};
 const adminLogin=await unifiedLogin('owner','owner password 123');assert.equal((await data(adminLogin)).loginSystem,'store');
 assert.equal((await data(await ec('hub','session',cookie(adminLogin)))).user.platform_admin,true);
 storeDB.sqlite.prepare("INSERT INTO users(id,username,email,password,role) VALUES('other-admin','other-admin','other-admin@example.test',?,'super_admin')").run(pass);
 assert.equal((await unifiedLogin('other-admin','owner password 123')).status,401);
 const byUsername=await unifiedLogin('merchant','store password 123');assert.equal((await data(byUsername)).loginSystem,'store');
 const unifiedStoreCookie=cookie(byUsername);const sameStoreSession=await data(await store.onRequest({request:request('store','/api/auth/session','GET',undefined,unifiedStoreCookie),env:storeEnv}));assert.equal(sameStoreSession.store.id,merchant.store.id);assert.equal(sameStoreSession.store.is_active,0);
 const storeLinksBefore=center.sqlite.prepare('SELECT count(*) n FROM ec_links WHERE system=\'store\'').get().n;
 const byEmail=await unifiedLogin(sharedEmail.toUpperCase(),'store password 123');assert.equal((await data(byEmail)).loginSystem,'store');assert.equal((await data(await ec('hub','session',cookie(byEmail)))).user.id,storeIdentity.id);
 assert.equal(center.sqlite.prepare('SELECT count(*) n FROM ec_links WHERE system=\'store\'').get().n,storeLinksBefore);
 const hubEmailLogin=await unifiedLogin(sharedEmail,'hub password 12345');await data(hubEmailLogin);assert.equal((await data(await ec('hub','session',cookie(hubEmailLogin)))).user.id,hubId);
 assert.equal((await unifiedLogin('merchant','wrong password')).status,401);
 storeDB.sqlite.prepare('UPDATE users SET is_active=0 WHERE id=?').run(merchant.user.id);assert.equal((await unifiedLogin('merchant','store password 123')).status,403);storeDB.sqlite.prepare('UPDATE users SET is_active=1 WHERE id=?').run(merchant.user.id);
 const savedMerchantHash=storeDB.sqlite.prepare('SELECT password FROM users WHERE id=?').get(merchant.user.id).password;const duplicateHash=await auth.passwordHash('hub password 12345');storeDB.sqlite.prepare('UPDATE users SET password=? WHERE id=?').run(duplicateHash,merchant.user.id);
 assert.equal((await unifiedLogin(sharedEmail,'hub password 12345')).status,409);storeDB.sqlite.prepare('UPDATE users SET password=? WHERE id=?').run(savedMerchantHash,merchant.user.id);
 // Exercise the same account creation path used for employee-created merchants.
 const employeeCreated=await data(await store.onRequest({request:request('store','/api/admin/merchants','POST',{store_name:'Employee created',activity_type:'general',whatsapp_number:'01000000000',username:'employee-created',password:'eight123'},ownerCookie),env:storeEnv}));
 const employeeLogin=await unifiedLogin('employee-created','eight123');assert.equal((await data(employeeLogin)).loginSystem,'store');const employeeSession=await data(await store.onRequest({request:request('store','/api/auth/session','GET',undefined,cookie(employeeLogin)),env:storeEnv}));assert.equal(employeeSession.user.username,'employee-created');assert.notEqual(employeeSession.store.id,merchant.store.id);
 const csrfLogin=request('hub','/api/hub/login','POST',{email:'employee-created',password:'eight123'});csrfLogin.headers.set('Origin','https://evil.example');assert.equal((await hub.onRequest({request:csrfLogin,env:hubEnv})).status,403);
 for(let attempt=0;attempt<9;attempt++){const throttled=request('hub','/api/hub/login','POST',{email:'employee-created',password:'wrong'});throttled.headers.set('CF-Connecting-IP','198.51.100.250');assert.equal((await hub.onRequest({request:throttled,env:hubEnv})).status,attempt<8?401:429)}
 const receipt=await store.onRequest({request:request('store','/api/subscription-requests','POST',{plan_id:'basic',proof:'data:image/png;base64,iVBORw0KGgo='},sCookie),env:storeEnv});assert.equal(receipt.status,201);const receiptData=await receipt.json();assert.equal(receiptData.request.due_now,200);
 const ecosystemAdmin=load('functions/lib/ecosystem-admin.ts',{'../../shared/ecosystem':eco,'../../matjari/functions/api/[[route]]':store,'./hub-admin':{adminHub:async()=>null},'./service-subscriptions':{serviceSubscriptions:async()=>null},'./store':{json:(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}}),sameOrigin:()=>true},'../../shared/ecosystem-customer':{customerOverview:async()=>({})}});
 assert.equal((await ecosystemAdmin.ecosystemAdministration(request('store','/api/ecosystem/admin/store/admin/subscription-requests', 'GET',undefined,sCookie),storeEnv)).status,403);
 const adminRequestList=await ecosystemAdmin.ecosystemAdministration(request('store','/api/ecosystem/admin/store/admin/subscription-requests','GET',undefined,paCookie),storeEnv);assert.equal(adminRequestList.status,200);assert.equal((await adminRequestList.json()).requests.length,1);
 const revenuePath='/api/ecosystem/admin/store/paid-revenue';
 assert.equal((await ecosystemAdmin.ecosystemAdministration(request('store',revenuePath,'GET',undefined,sCookie),storeEnv)).status,403);
 const revenue=(env=storeEnv)=>ecosystemAdmin.ecosystemAdministration(request('store',revenuePath,'GET',undefined,paCookie),env).then(data);
 assert.deepEqual(await revenue(),{active_paid_stores:0,monthly_piastres:0});
 for(const endpoint of ['requests','settings','existing?store_id='+merchant.store.id]){
  const url='/api/ecosystem/admin/store/admin/domains/'+endpoint;
  assert.equal((await ecosystemAdmin.ecosystemAdministration(request('store',url,'GET',undefined,sCookie),storeEnv)).status,403);
  const response=await ecosystemAdmin.ecosystemAdministration(request('store',url,'GET',undefined,paCookie),storeEnv);assert.equal(response.status,200,await response.clone().text());
 }
 for(const action of ['proof','review','check','purchased','link','verify']){
  const response=await ecosystemAdmin.ecosystemAdministration(request('store','/api/ecosystem/admin/store/admin/domains/requests/missing/'+action,action==='proof'?'GET':'POST',action==='proof'?undefined:{},paCookie),storeEnv);assert.equal((await response.json()).error,'الطلب غير موجود');
 }
 const adminProof=await ecosystemAdmin.ecosystemAdministration(request('store',`/api/ecosystem/admin/store/admin/subscription-requests/${receiptData.request.id}/proof`,'GET',undefined,paCookie),storeEnv);assert.equal(adminProof.status,200);assert.equal((await adminProof.arrayBuffer()).byteLength,8);
 assert.notEqual(storeIdentity.id,hubId);assert.equal(storeIdentity.platform_admin,false);assert.equal(merchant.user.role,'merchant');
 assert.equal((await ec('store','admin',sCookie)).status,403);
 // Explicit linking requires both a unified session and the old account's password.
 assert.equal((await hub.onRequest({request:request('hub','/api/hub/login','POST',{email:sharedEmail,password:'bad',link_identity:true},sCookie),env:hubEnv})).status,401);
 const linked=await hub.onRequest({request:request('hub','/api/hub/login','POST',{email:sharedEmail,password:'hub password 12345',link_identity:true},sCookie),env:hubEnv});await data(linked);const linkedCookie=cookie(linked);
 assert.equal((await data(await ec('hub','session',linkedCookie))).user.id,storeIdentity.id);assert.equal((await ec('hub','session',hCookie)).status,200);assert.equal((await data(await ec('hub','session',hCookie))).user,null);
 assert.equal((await hub.onRequest({request:request('hub','/api/hub/session','GET',undefined,linkedCookie),env:hubEnv})).status,200);
 const status=(await data(await ec('store','session',sCookie))).entitlements[0];assert.equal(status.resource_id,merchant.store.id);assert.equal(status.status,'awaiting_activation');assert.equal(status.plan,'الباقة المجانية');assert.equal(status.starts_at,null);assert.equal(status.expires_at,null);
 const renew={operation_id:crypto.randomUUID(),system:'store',resource_id:merchant.store.id,action:'renew',months:1};
 assert.equal((await ec('store','admin/entitlements',sCookie,'POST',renew)).status,403);
 await data(await ec('store','admin/entitlements',ownerCookie,'POST',renew));
 const end=storeDB.sqlite.prepare('SELECT end_date FROM subscriptions WHERE store_id=?').get(merchant.store.id).end_date;
 await data(await ec('store','admin/entitlements',ownerCookie,'POST',renew));assert.equal(storeDB.sqlite.prepare('SELECT end_date FROM subscriptions WHERE store_id=?').get(merchant.store.id).end_date,end);
 assert.equal((await ec('store','admin/entitlements',ownerCookie,'POST',{...renew,months:2})).status,409);
 assert.equal(storeDB.sqlite.prepare('SELECT is_active FROM stores WHERE id=?').get(merchant.store.id).is_active,1);
 const approval=await ecosystemAdmin.ecosystemAdministration(request('store',`/api/ecosystem/admin/store/admin/subscription-requests/${receiptData.request.id}/review`,'POST',{status:'approved'},paCookie),storeEnv);assert.equal(approval.status,200);assert.equal(storeDB.sqlite.prepare('SELECT is_active FROM stores WHERE id=?').get(merchant.store.id).is_active,1);assert.equal(storeDB.sqlite.prepare('SELECT price FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').get(merchant.store.id).price,200);
 assert.deepEqual(await revenue(),{active_paid_stores:1,monthly_piastres:20000});
 assert.deepEqual(await revenue({...storeEnv,MATJARI_INTERNAL_STORE_IDS:merchant.store.id}),{active_paid_stores:0,monthly_piastres:0});
 storeDB.sqlite.exec('SAVEPOINT revenue_fixture');
 try {
  const current=storeDB.sqlite.prepare('SELECT id FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').get(merchant.store.id);
  const setStatus=storeDB.sqlite.prepare('UPDATE subscriptions SET status=? WHERE id=?');
  setStatus.run('trial',current.id);
  assert.deepEqual(await revenue(),{active_paid_stores:0,monthly_piastres:0});
  setStatus.run('active',current.id);
  storeDB.sqlite.prepare("UPDATE subscription_payment_requests SET annual_total=500,due_now=700 WHERE id=?").run(receiptData.request.id);
  assert.deepEqual(await revenue(),{active_paid_stores:1,monthly_piastres:20000});
  storeDB.sqlite.prepare("UPDATE subscriptions SET start_date=date('now','-2 months'),end_date=date('now','+1 month') WHERE id=?").run(current.id);
  storeDB.sqlite.prepare("UPDATE subscription_payment_requests SET reviewed_at=datetime('now','-2 months') WHERE id=?").run(receiptData.request.id);
  assert.deepEqual(await revenue(),{active_paid_stores:0,monthly_piastres:0});
  storeDB.sqlite.prepare("UPDATE subscriptions SET start_date=date('now'),notes='Manual activation' WHERE id=?").run(current.id);
  assert.deepEqual(await revenue(),{active_paid_stores:0,monthly_piastres:0});
 } finally {
  storeDB.sqlite.exec('ROLLBACK TO revenue_fixture; RELEASE revenue_fixture');
 }
 center.sqlite.prepare("DELETE FROM ec_roles WHERE system='hub' AND local_id=? AND role='platform_admin'").run(paUserId);
 await data(await hub.onRequest({request:request('hub','/api/hub/logout','POST',{},linkedCookie),env:hubEnv}));assert.equal((await store.onRequest({request:request('store','/api/auth/session','GET',undefined,sCookie),env:storeEnv})).status,401);
 // PKCE mismatch leaves the legitimate code usable, but never authenticates the attacker.
 const next=await ec('hub','login?via=store');const z=await ec('store','authorize'+new URL(next.headers.get('location')).search,ownerCookie);const cb=new URL(z.headers.get('location')).search;
 assert.equal((await ec('hub','callback'+cb,cookie(next).replace(/__Host-eco_pkce=[^;]+/,'__Host-eco_pkce=wrong'))).status,401);
 assert.equal((await ec('hub','callback'+cb,cookie(next))).status,303);
 const d=await data(await ec('hub','device/start','','POST',{device_id:'DFD1-'+'A'.repeat(64)}));assert.equal((await ec('hub','device/poll','','POST',{device_code:d.device_code})).status,202);
 assert.equal((await ec('hub','device/approve','','POST',{user_code:d.user_code})).status,401);
 await data(await ec('hub','device/approve',hubCookie,'POST',{user_code:d.user_code}));center.sqlite.prepare('UPDATE ec_device_codes SET last_poll=0').run();
 const grant=await data(await ec('hub','device/poll','','POST',{device_code:d.device_code}));assert(grant.access_token);assert.equal((await ec('hub','device/poll','','POST',{device_code:d.device_code})).status,410);
 const ds=await eco.ecosystem(new Request('https://hub.example/api/ecosystem/device/session',{headers:{Authorization:'Bearer '+grant.access_token}}),hubEnv,hubAdapter);assert.equal((await data(ds)).offline_license_required,true);
 // Google tests verify actual RS256 signatures through jose with an isolated key set.
 const jose=require('jose'),{privateKey,publicKey}=await jose.generateKeyPair('RS256',{extractable:true}),jwk=await jose.exportJWK(publicKey);jwk.kid='test-key';
 joseOverride={...jose,createRemoteJWKSet:()=>jose.createLocalJWKSet({keys:[jwk]})};
 const originalFetch=global.fetch;let claims={},jwt;
 global.fetch=async()=>new Response(JSON.stringify({id_token:jwt}),{headers:{'Content-Type':'application/json'}});
 try{
  const google=await ec('hub','google');assert.equal(google.status,303);const gUrl=new URL(google.headers.get('location'));assert.equal(gUrl.searchParams.get('code_challenge_method'),'S256');const state=gUrl.searchParams.get('state');
  jwt=await new jose.SignJWT({nonce:gUrl.searchParams.get('nonce'),email:'google@example.test',email_verified:true}).setProtectedHeader({alg:'RS256',kid:'test-key'}).setIssuer('https://accounts.google.com').setAudience('google-test').setSubject('verified-google-sub').setIssuedAt().setExpirationTime('5m').sign(privateKey);
  const gc=await ec('hub','google/callback?code=test&state='+state,cookie(google));assert.equal(gc.status,303);const gu=(await data(await ec('hub','session',cookie(gc)))).user;assert(gu);assert.equal(gu.platform_admin,false);
  assert.equal((await ec('hub','google/callback?code=test&state='+state,cookie(google))).status,401);
  hubEnv.ECOSYSTEM_GOOGLE_CALLBACK_PATH='/api/hub/google/callback';
  const compatibility=await ec('hub','google'),compatUrl=new URL(compatibility.headers.get('location'));assert.equal(compatUrl.searchParams.get('redirect_uri'),'https://hub.example/api/hub/google/callback');
  jwt=await new jose.SignJWT({nonce:compatUrl.searchParams.get('nonce'),email:'google@example.test',email_verified:true}).setProtectedHeader({alg:'RS256',kid:'test-key'}).setIssuer('https://accounts.google.com').setAudience('google-test').setSubject('verified-google-sub').setIssuedAt().setExpirationTime('5m').sign(privateKey);
  const compatibilityResult=await hub.onRequest({request:request('hub','/api/hub/google/callback?code=test&state='+compatUrl.searchParams.get('state'),'GET',undefined,cookie(compatibility)),env:hubEnv});assert.equal(compatibilityResult.status,303);assert((await data(await ec('hub','session',cookie(compatibilityResult)))).user);
  delete hubEnv.ECOSYSTEM_GOOGLE_CALLBACK_PATH;
  const oldGoogle='legacy-google-'+crypto.randomUUID();hubDB.sqlite.prepare('INSERT INTO hub_users(id,email,name,google_subject,created_at) VALUES(?,?,?,?,?)').run(oldGoogle,'known-google@example.test','Existing Google','legacy-known-subject',Date.now());
  const freshStore=await store.onRequest({request:request('store','/api/auth/register','POST',{store_name:'Google ownership',activity_type:'عام',whatsapp_number:'01000000000',email:'known-google@example.test',username:'google-proof-store',password:'google proof password 123'}),env:storeEnv});await data(freshStore);const freshCookie=cookie(freshStore),freshIdentity=(await data(await ec('store','session',freshCookie))).user.id;
  const proofGoogle=await ec('hub','google',freshCookie),proofUrl=new URL(proofGoogle.headers.get('location'));
  jwt=await new jose.SignJWT({nonce:proofUrl.searchParams.get('nonce'),email:'known-google@example.test',email_verified:true}).setProtectedHeader({alg:'RS256',kid:'test-key'}).setIssuer('https://accounts.google.com').setAudience('google-test').setSubject('legacy-known-subject').setIssuedAt().setExpirationTime('5m').sign(privateKey);
  const proofResult=await ec('hub','google/callback?code=test&state='+proofUrl.searchParams.get('state'),cookie(proofGoogle)+'; '+freshCookie);assert.equal(proofResult.status,303);assert.equal(await eco.ecoLocalId(hubEnv,'hub',freshIdentity),oldGoogle);assert.equal((await data(await ec('hub','session',cookie(proofResult)))).user.id,freshIdentity);
  const bad=await ec('hub','google'),badUrl=new URL(bad.headers.get('location'));jwt=await new jose.SignJWT({nonce:'wrong',email:'owner@example.test',email_verified:true}).setProtectedHeader({alg:'RS256',kid:'test-key'}).setIssuer('https://accounts.google.com').setAudience('google-test').setSubject('attacker').setIssuedAt().setExpirationTime('5m').sign(privateKey);
  assert.equal((await ec('hub','google/callback?code=test&state='+badUrl.searchParams.get('state'),cookie(bad))).status,401);
  // The signup destination survives Google and its retry path, through the mounted same-site Store bridge.
  const mounted=load('functions/api/store/[[path]].ts');
  const rootAuth=load('functions/api/ecosystem/[[path]].ts');
  const startPath='/en/hub/stores/?view=store_owner&onboarding=1';
  const signupStart=await mounted.onRequest({request:request('hub','/api/store/ecosystem/login?mode=signup&return_to='+encodeURIComponent(startPath)),env:storeEnv});
  const bridgeUrl=new URL(signupStart.headers.get('location'));
  const bridge=await rootAuth.onRequest({request:request('hub',bridgeUrl.pathname+bridgeUrl.search),env:hubEnv});
  assert.equal(bridge.headers.get('location'),'https://hub.example/en/hub/login?ecosystem_resume=1&mode=signup&surface=matjari');
  const bridgeCookies=cookie(signupStart)+'; '+cookie(bridge);
  const cancelled=await rootAuth.onRequest({request:new Request('https://hub.example/api/ecosystem/google/callback?error=access_denied',{headers:{Accept:'text/html',Cookie:bridgeCookies}}),env:hubEnv});
  assert.equal(cancelled.headers.get('location'),'https://hub.example/en/hub/login?oauth=cancelled&ecosystem_resume=1&mode=signup&surface=matjari');
  const signupGoogle=await rootAuth.onRequest({request:request('hub','/api/ecosystem/google?resume=1&locale=en&return_to=%2Fen%2Fhub%2Fdashboard','GET',undefined,bridgeCookies),env:hubEnv});
  assert.ok(!cookie(signupGoogle).includes('__Host-eco_return'));
  const signupGoogleUrl=new URL(signupGoogle.headers.get('location'));
  jwt=await new jose.SignJWT({nonce:signupGoogleUrl.searchParams.get('nonce'),email:'quick-store@example.test',email_verified:true}).setProtectedHeader({alg:'RS256',kid:'test-key'}).setIssuer('https://accounts.google.com').setAudience('google-test').setSubject('quick-store-customer').setIssuedAt().setExpirationTime('5m').sign(privateKey);
  const browserGoogle=await rootAuth.onRequest({request:request('hub','/api/ecosystem/google/callback?code=test&state='+signupGoogleUrl.searchParams.get('state'),'GET',undefined,bridgeCookies+'; '+cookie(signupGoogle)),env:hubEnv});
  assert.equal(browserGoogle.headers.get('location'),'https://hub.example/en/hub?ecosystem_resume=1');
  const googleSession=cookie(browserGoogle)+'; '+bridgeCookies;
  const entry=await data(await rootAuth.onRequest({request:request('hub','/api/ecosystem/customer','GET',undefined,googleSession),env:hubEnv}));
  assert.equal(entry.onboarding.step,1);
  assert.equal(entry.onboarding.verified,true);
  const setup=await data(await hub.onRequest({request:request('hub','/api/hub/onboarding','POST',{action:'skip',step:1,activity:'',goals:[],revision:0},googleSession),env:hubEnv}));
  assert.equal(setup.onboarding.paused,true);
  const browserResume=await rootAuth.onRequest({request:request('hub','/api/ecosystem/continue','GET',undefined,googleSession),env:hubEnv});
  const authorizeUrl=new URL(browserResume.headers.get('location'));
  const authorized=await rootAuth.onRequest({request:request('hub',authorizeUrl.pathname+authorizeUrl.search,'GET',undefined,googleSession),env:hubEnv});
  const finishUrl=new URL(authorized.headers.get('location'));
  const finished=await mounted.onRequest({request:request('hub',finishUrl.pathname+finishUrl.search,'GET',undefined,googleSession),env:storeEnv});
  assert.equal(finished.headers.get('location'),'https://hub.example'+startPath);
  const storeSession=cookie(finished);
  const createNamedStore=(c)=>mounted.onRequest({request:request('hub','/api/store/auth/create-store','POST',{name:'متجر جديد بالاسم المختار',slug:'quick-onboarding-store',client_request_id:'signup-attempt'},c),env:storeEnv});
  assert.equal((await createNamedStore('')).status,401);
  assert.equal((await createNamedStore(hubCookie)).status,403);
  const created=await data(await createNamedStore(storeSession));
  const retry=await data(await createNamedStore(storeSession));assert.equal(retry.store_id,created.store_id);
  const localOwner=await data(await mounted.onRequest({request:request('hub','/api/store/auth/session','GET',undefined,storeSession),env:storeEnv}));
  assert.equal(localOwner.store.name,'متجر جديد بالاسم المختار');
  assert.equal(localOwner.store.whatsapp_number,'');
  assert.equal(localOwner.store.effective_status,'trial');
  assert.equal((await rootAuth.onRequest({request:request('hub','/api/ecosystem/admin/workspace','GET',undefined,storeSession),env:hubEnv})).status,403);
  const adminPath='/ar/hub/admin/stores';
  center.sqlite.prepare('INSERT INTO ec_google(subject,user_id) VALUES(?,?)').run('known-admin-google-sub',ownerIdentity.id);
  const adminGoogle=await rootAuth.onRequest({request:request('hub','/api/ecosystem/google?return_to='+encodeURIComponent(adminPath)),env:hubEnv});
  const adminGoogleUrl=new URL(adminGoogle.headers.get('location'));
  jwt=await new jose.SignJWT({nonce:adminGoogleUrl.searchParams.get('nonce'),email:'owner@example.test',email_verified:true}).setProtectedHeader({alg:'RS256',kid:'test-key'}).setIssuer('https://accounts.google.com').setAudience('google-test').setSubject('known-admin-google-sub').setIssuedAt().setExpirationTime('5m').sign(privateKey);
  const adminConnected=await rootAuth.onRequest({request:request('hub','/api/ecosystem/google/callback?code=test&state='+adminGoogleUrl.searchParams.get('state'),'GET',undefined,cookie(adminGoogle)),env:hubEnv});
  assert.equal(adminConnected.headers.get('location'),'https://hub.example'+adminPath);
  assert.equal((await rootAuth.onRequest({request:request('hub','/api/ecosystem/admin/workspace','GET',undefined,cookie(adminConnected)),env:hubEnv})).status,200);
  // Browser cancellation, expired state, and unconfigured OAuth redirect cleanly back to Hub login instead of raw JSON.
  const htmlCancelReq=new Request('https://hub.example/api/hub/google/callback?error=access_denied',{headers:{Accept:'text/html',Cookie:'__Host-eco_locale=en'}});
  const htmlCancel=await hub.onRequest({request:htmlCancelReq,env:hubEnv});
  assert.equal(htmlCancel.status,303);assert.equal(htmlCancel.headers.get('location'),'https://hub.example/en/hub/login?oauth=cancelled');
  const htmlExpiredReq=new Request('https://hub.example/api/hub/google/callback?code=test&state=expired',{headers:{Accept:'text/html'}});
  const htmlExpired=await hub.onRequest({request:htmlExpiredReq,env:hubEnv});
  assert.equal(htmlExpired.status,303);assert.equal(htmlExpired.headers.get('location'),'https://hub.example/ar/hub/login?oauth=failed');
  const htmlUnavail=await eco.ecosystem(new Request('https://hub.example/api/ecosystem/google?locale=ar',{headers:{Accept:'text/html'}}),{...hubEnv,HUB_GOOGLE_CLIENT_ID:'',HUB_GOOGLE_CLIENT_SECRET:''},hubAdapter);
  assert.equal(htmlUnavail.status,303);assert.equal(htmlUnavail.headers.get('location'),'https://hub.example/ar/hub/login?oauth=unavailable');
 }finally{global.fetch=originalFetch}
 // A Google-only identity must explicitly prove its existing Store account.
 // Its SSO-only Hub link then follows the merge instead of stranding Hub at login.
 const legacy=await data(await store.onRequest({request:request('store','/api/auth/register','POST',{store_name:'ربط الأنظمة',activity_type:'عام',whatsapp_number:'01000000001',email:'merge@example.test',username:'merge-source',password:'merge password 123'}),env:storeEnv}));
 const legacyLogin=await store.onRequest({request:request('store','/api/auth/login','POST',{username:'merge-source',password:'merge password 123'}),env:storeEnv}),legacyCookie=cookie(legacyLogin);
 const legacyIdentity=(await data(await ec('store','session',legacyCookie))).user;
 const legacyHubId=await hubAdapter.ensureLocal({...legacyIdentity,email:'merge@example.test',family:''});
 await eco.ecoPublish(hubEnv,'flow',legacyIdentity.id,'legacy-flow','active','Flow',Date.now(),Date.now()+600000);
 center.sqlite.prepare('INSERT INTO ec_google(subject,user_id) VALUES(?,?)').run('legacy-merge-subject',legacyIdentity.id);
 const googleId=crypto.randomUUID(),family=crypto.randomUUID(),secret=eco.ecoRandom(),googleCookie='__Host-daidar_ecosystem='+secret;
 center.sqlite.prepare('INSERT INTO ec_users(id,email,name,created_at) VALUES(?,?,?,?)').run(googleId,'merge@example.test','Google identity',Date.now());
 center.sqlite.prepare('INSERT INTO ec_families(id,user_id,expires_at) VALUES(?,?,?)').run(family,googleId,Date.now()+600000);
 center.sqlite.prepare('INSERT INTO ec_sessions(token,family_id,expires_at) VALUES(?,?,?)').run(await eco.ecoHash(secret),family,Date.now()+600000);
 assert.equal((await data(await hub.onRequest({request:request('hub','/api/hub/session','GET',undefined,googleCookie),env:hubEnv}))).linkRequired,true);
 assert.equal(await eco.ecoLocalId(hubEnv,'hub',googleId),null);
 const merged=await store.onRequest({request:request('store','/api/auth/login','POST',{username:'merge-source',password:'merge password 123',link_identity:true},googleCookie),env:storeEnv});await data(merged);
 assert.equal(await eco.ecoLocalId(hubEnv,'hub',googleId),legacyHubId);
 assert.equal(await eco.ecoLocalId(storeEnv,'store',googleId),legacy.user.id);
 assert.equal(center.sqlite.prepare('SELECT user_id FROM ec_entitlements WHERE resource_id=?').get('legacy-flow').user_id,googleId);
 assert.equal(center.sqlite.prepare('SELECT user_id FROM ec_google WHERE subject=?').get('legacy-merge-subject').user_id,googleId);
 assert.equal(center.sqlite.prepare('SELECT active FROM ec_users WHERE id=?').get(legacyIdentity.id).active,0);
 assert.equal((await data(await hub.onRequest({request:request('hub','/api/hub/session','GET',undefined,googleCookie),env:hubEnv}))).user.id,legacyHubId);
 assert.equal((await data(await ec('store','session',legacyCookie))).user,null);
 assert.equal(storeDB.sqlite.prepare('SELECT COUNT(*) AS n FROM stores WHERE id=?').get(legacy.store.id).n,1);
 const conflicting=await hub.onRequest({request:request('hub','/api/hub/signup','POST',{name:'Different Hub account',email:'conflict@example.test',password:'conflict password 123'}),env:hubEnv});await data(conflicting);
 const before=center.sqlite.prepare('SELECT COUNT(*) AS n FROM ec_links').get().n;
 assert.equal((await hub.onRequest({request:request('hub','/api/hub/login','POST',{email:'conflict@example.test',password:'conflict password 123',link_identity:true},googleCookie),env:hubEnv})).status,409);
 assert.equal(center.sqlite.prepare('SELECT COUNT(*) AS n FROM ec_links').get().n,before);
 assert.ok((await data(await ec('hub','session',cookie(conflicting)))).user);
 // The isolated CRO preview never uses the legacy Hub hostname or provider credentials.
 const {CRO_PREVIEW_ORIGIN,croPreviewEnv}=load('shared/cro-preview.ts');
 const {croDemoResponse}=load('functions/lib/cro-demo.ts');
 const reviewEnv=croPreviewEnv({...hubEnv,KASHIER_MODE:'live',MATJARI_META_ENABLED:'1'},CRO_PREVIEW_ORIGIN);
 assert.equal(reviewEnv.ECOSYSTEM_HUB_ORIGIN,CRO_PREVIEW_ORIGIN);
 assert.equal(reviewEnv.HUB_GOOGLE_CLIENT_ID,undefined);
 assert.equal(reviewEnv.KASHIER_MODE,'test');
 assert.equal(reviewEnv.MATJARI_META_ENABLED,'0');
 const configuredPreview=croPreviewEnv({
   ...hubEnv,
   CRO_PREVIEW_GOOGLE_CLIENT_ID:'preview-test',
   CRO_PREVIEW_GOOGLE_CLIENT_SECRET:'preview-fixture',
   CRO_PREVIEW_META_PIXEL_ID:'123456',
   CRO_PREVIEW_META_CAPI_TOKEN:'preview-meta-fixture',
   CRO_PREVIEW_META_GRAPH_VERSION:'v25.0',
 },CRO_PREVIEW_ORIGIN);
 assert.equal(configuredPreview.MATJARI_META_ENABLED,'0');
 const activePreview=croPreviewEnv({
   ...configuredPreview,
   CRO_PREVIEW_META_TEST_EVENT_CODE:'TEST123',
 },CRO_PREVIEW_ORIGIN);
 assert.equal(activePreview.MATJARI_META_ENABLED,'1');
 const previewOauth=await eco.ecosystem(new Request(CRO_PREVIEW_ORIGIN+'/api/ecosystem/google'),activePreview,hubAdapter);
 const previewAuthorize=new URL(previewOauth.headers.get('Location'));
 assert.equal(previewAuthorize.searchParams.get('client_id'),'preview-test');
 assert.equal(previewAuthorize.searchParams.get('redirect_uri'),CRO_PREVIEW_ORIGIN+'/api/ecosystem/google/callback');
 assert.equal(previewAuthorize.searchParams.get('code_challenge_method'),'S256');
 assert.equal(croPreviewEnv(hubEnv,'https://daidarsoluations.com'),hubEnv);
 assert.equal(croPreviewEnv(hubEnv,CRO_PREVIEW_ORIGIN+'.evil.example'),hubEnv);
 const previewStoreEndpoint=load('functions/api/store/[[path]].ts');
 const previewHubEndpoint=load('functions/api/ecosystem/[[path]].ts');
 const destination='/ar/hub/stores/?view=store_owner&onboarding=1';
 const begin=await previewStoreEndpoint.onRequest({request:new Request(CRO_PREVIEW_ORIGIN+'/api/store/ecosystem/login?via=hub&mode=signup&return_to='+encodeURIComponent(destination)),env:mountedPreviewEnv()});
 function mountedPreviewEnv(){return {...hubEnv,ECOSYSTEM_STORE_DB:storeDB}}
 const handoff=new URL(begin.headers.get('location'));
 assert.equal(handoff.origin,CRO_PREVIEW_ORIGIN);
 const emailEntry=await previewHubEndpoint.onRequest({request:new Request(handoff),env:hubEnv});
 assert.equal(emailEntry.headers.get('location'),CRO_PREVIEW_ORIGIN+'/ar/hub/login?ecosystem_resume=1&mode=signup&surface=matjari');
 const config=await data(await previewHubEndpoint.onRequest({request:new Request(CRO_PREVIEW_ORIGIN+'/api/ecosystem/config'),env:hubEnv}));
 assert.equal(config.google,false);
 const publicId='store-55c04c47-a228-4e26-96cd-d6b1f616998e';
 const previewDemoPath='/api/store/store?id='+publicId;
 let reads=0;
 const fixtureDb={prepare(sql){assert.match(sql,/cro_preview_demo_snapshot/);return {bind(key){return {async first(){
  reads++;
  assert.equal(key,'store');
  return {payload:JSON.stringify({store:{id:publicId,name:'SIMT',whatsapp_number:'012345',email:'private@example.test'}})};
 }}}}}};
 assert.equal(await croDemoResponse(new Request('https://daidarsoluations.com'+previewDemoPath),fixtureDb),null);
 assert.equal(await croDemoResponse(new Request(CRO_PREVIEW_ORIGIN+previewDemoPath,{method:'POST'}),fixtureDb),null);
 const publicDemo=await data(await croDemoResponse(new Request(CRO_PREVIEW_ORIGIN+previewDemoPath),fixtureDb));
 assert.equal(publicDemo.store.name,'SIMT');
 assert.equal(publicDemo.store.whatsapp_number,'');
 assert.equal(publicDemo.store.email,undefined);
 assert.equal(reads,1);
 // Unified customer data, safe destinations and the real administrative bridge.
 const rootRoute=load('functions/api/ecosystem/[[path]].ts'),mountedStoreRoute=load('functions/api/store/[[path]].ts'),navigation=load('shared/hub-navigation.ts'),customerModel=load('shared/ecosystem-customer.ts');
 const root=(p,c='',method='GET',body)=>rootRoute.onRequest({request:request('hub','/api/ecosystem/'+p,method,body,c),env:hubEnv});
 const mountedStoreEnv={...storeEnv,ECOSYSTEM_HUB_ORIGIN:'https://hub.example'};
 const guestStoreLogin=await mountedStoreRoute.onRequest({request:request('hub','/api/store/ecosystem/login?via=hub'),env:mountedStoreEnv});
 const guestHubAuthorizeUrl=new URL(guestStoreLogin.headers.get('location'));
 const guestHubAuthorize=await rootRoute.onRequest({request:request('hub',guestHubAuthorizeUrl.pathname+guestHubAuthorizeUrl.search),env:hubEnv});
 assert.equal(guestHubAuthorize.headers.get('location'),'https://hub.example/ar/hub/login?ecosystem_resume=1&surface=matjari');
 const resumeCookies=cookie(guestStoreLogin)+'; '+cookie(guestHubAuthorize)+'; '+hubCookie;
 const resume=await rootRoute.onRequest({request:request('hub','/api/ecosystem/continue','GET',undefined,resumeCookies),env:hubEnv});
 assert.equal(new URL(resume.headers.get('location')).pathname,'/api/ecosystem/authorize');
 const resumedAuthorizeUrl=new URL(resume.headers.get('location'));
 const resumedAuthorize=await rootRoute.onRequest({request:request('hub',resumedAuthorizeUrl.pathname+resumedAuthorizeUrl.search,'GET',undefined,hubCookie),env:hubEnv});
 assert.equal(new URL(resumedAuthorize.headers.get('location')).pathname,'/api/store/ecosystem/callback');
 const resumedCallbackUrl=new URL(resumedAuthorize.headers.get('location'));
 const resumedCallback=await mountedStoreRoute.onRequest({request:request('hub',resumedCallbackUrl.pathname+resumedCallbackUrl.search,'GET',undefined,cookie(guestStoreLogin)+'; '+hubCookie),env:mountedStoreEnv});
 assert.equal(resumedCallback.headers.get('location'),'https://hub.example/ar/hub/admin/stores');
 const mountedLogin=await mountedStoreRoute.onRequest({request:request('hub','/api/store/ecosystem/login?via=hub'),env:mountedStoreEnv});
 assert.equal(mountedLogin.status,303);assert.equal(new URL(mountedLogin.headers.get('location')).pathname,'/api/ecosystem/authorize');
 const mountedAuthorize=await rootRoute.onRequest({request:request('hub',new URL(mountedLogin.headers.get('location')).pathname+new URL(mountedLogin.headers.get('location')).search,'GET',undefined,hubCookie),env:hubEnv});
 assert.equal(mountedAuthorize.status,303);assert.equal(new URL(mountedAuthorize.headers.get('location')).pathname,'/api/store/ecosystem/callback');
 const mountedCallbackUrl=new URL(mountedAuthorize.headers.get('location'));
 const mountedCallback=await mountedStoreRoute.onRequest({request:request('hub',mountedCallbackUrl.pathname+mountedCallbackUrl.search,'GET',undefined,cookie(mountedLogin)+'; '+hubCookie),env:mountedStoreEnv});
 assert.equal(mountedCallback.status,303);assert.equal(mountedCallback.headers.get('location'),'https://hub.example/ar/hub/admin/stores');
 const directLogin=new URL(navigation.storeOwnerLoginUrl('ar'),'https://hub.example');assert.equal(directLogin.pathname,'/ar/hub/login');assert.equal(navigation.safeHubReturn(directLogin.searchParams.get('return_to')),'/ar/hub/stores?view=store_owner');assert.ok(navigation.storeOwnerLoginUrl('en').startsWith('/en/hub/login?'));assert.ok(navigation.storeOwnerLoginUrl('https://evil.example').startsWith('/ar/hub/login?'));
 assert.equal(navigation.safeHubReturn('/ar/hub/subscriptions'),'/ar/hub/subscriptions');
 assert.equal(navigation.safeHubReturn('/ar/hub/stores/?view=store_owner&tab=subscription'),'/ar/hub/stores/?view=store_owner&tab=subscription');
 assert.equal(navigation.safeHubReturn('/en/hub/stores/?view=store_owner&tab=subscription'),'/en/hub/stores/?view=store_owner&tab=subscription');
 for(const bad of ['https://evil.example','//evil.example','/ar/hub/%2f%2fevil','/ar/hub/../admin','/ar/hub/dashboard#x','/ar/hub/stores/?view=store_owner&tab=evil'])assert.equal(navigation.safeHubReturn(bad),null);
 const upgradeLogin=await mountedStoreRoute.onRequest({request:request('hub','/api/store/ecosystem/login?via=hub&return_to='+encodeURIComponent('/ar/hub/stores/?view=store_owner&tab=subscription')),env:mountedStoreEnv});
 const upgradeAuthz=await rootRoute.onRequest({request:request('hub',new URL(upgradeLogin.headers.get('location')).pathname+new URL(upgradeLogin.headers.get('location')).search,'GET',undefined,cookie(employeeLogin)),env:hubEnv});
 const upgradeCbUrl=new URL(upgradeAuthz.headers.get('location'));
 const upgradeCb=await mountedStoreRoute.onRequest({request:request('hub',upgradeCbUrl.pathname+upgradeCbUrl.search,'GET',undefined,cookie(upgradeLogin)+'; '+cookie(employeeLogin)),env:mountedStoreEnv});
 assert.equal(upgradeCb.status,303);assert.equal(upgradeCb.headers.get('location'),'https://hub.example/ar/hub/stores/?view=store_owner&tab=subscription');
 assert.equal(customerModel.serviceState('active',Date.now()+100000,Date.now()+200000),'pending');
 assert.equal(customerModel.serviceState('active',null,Date.now()-1),'expired');
 assert.equal(customerModel.serviceState('trial',Date.now()-1000,Date.now()+1000),'trial');
 assert.equal(customerModel.serviceState('active',NaN,null),'pending');
 assert.equal((await root('admin/workspace')).status,401);
 assert.equal((await root('admin/workspace',googleCookie)).status,403);
 const workspace=await data(await root('admin/workspace',hubCookie));assert.equal(workspace.counts.stores,storeDB.sqlite.prepare('SELECT COUNT(*) AS n FROM stores').get().n);
 assert.equal((await root('admin/store/admin/merchants',googleCookie)).status,403);
 const storesAdmin=await data(await root('admin/store/admin/merchants',hubCookie));assert.ok(!JSON.stringify(storesAdmin).includes('pbkdf2'));
 const csrf=new Request('https://hub.example/api/ecosystem/admin/store/admin/merchants',{method:'POST',headers:{Cookie:hubCookie,Origin:'https://evil.example','Content-Type':'application/json'},body:'{}'});assert.equal((await rootRoute.onRequest({request:csrf,env:hubEnv})).status,403);
 assert.equal((await root('admin/store/auth/login',hubCookie,'POST',{username:'owner'})).status,404);
 assert.equal((await root('admin/store/admin/merchants',hubCookie,'DELETE',{})).status,405);
 const mine=await data(await root('customer',googleCookie));assert.ok(mine.services.some(s=>s.id===legacy.store.id));assert.ok(!mine.services.some(s=>s.id===merchant.store.id));
 assert.equal((await root('requests','','POST',{kind:'consultation',operation_id:crypto.randomUUID()})).status,401);
 assert.equal((await root('requests',googleCookie,'POST',{kind:'crm',operation_id:crypto.randomUUID()})).status,422);
 const serviceRequest={kind:'system-management',operation_id:crypto.randomUUID(),hours:2,start:18,method:'instapay',total:1,note:'fixture request'};
 const savedRequest=await data(await root('requests',googleCookie,'POST',serviceRequest));await data(await root('requests',googleCookie,'POST',serviceRequest));
 assert.equal(hubDB.sqlite.prepare('SELECT COUNT(*) AS n FROM hub_orders WHERE id=?').get(savedRequest.id).n,1);
 assert.equal(JSON.parse(hubDB.sqlite.prepare('SELECT snapshot FROM hub_orders WHERE id=?').get(savedRequest.id).snapshot).total,120000);
 assert.equal((await root('requests',googleCookie,'POST',{...serviceRequest,hours:3})).status,409);
 const beforeSubscriptions=hubDB.sqlite.prepare('SELECT COUNT(*) AS n FROM hub_subscriptions').get().n;
 await data(await root('admin/hub/hub-orders',hubCookie,'POST',{id:savedRequest.id,action:'approve'}));
 assert.equal(hubDB.sqlite.prepare('SELECT COUNT(*) AS n FROM hub_subscriptions').get().n,beforeSubscriptions);
 assert.equal((await data(await root('customer',googleCookie))).orders.find(o=>o.id===savedRequest.id).status,'approved');
 const today=new Date().toISOString().slice(0,10);
 const service=await data(await root('admin/hub/service-subscriptions',hubCookie,'POST',{operation_key:crypto.randomUUID(),customer_name:'Local fixture',phone:'01000000003',hours:1,start_hour:18,start_date:today,months:1,payment_method:'instapay',note:'private staff note',payment_received:true,amount_received_piasters:80000}));
 await data(await root('admin/service-links',hubCookie,'POST',{customer_id:googleId,resource_id:service.id}));
 const linkedService=(await data(await root('customer',googleCookie))).services.find(s=>s.id===service.id);assert.ok(linkedService);assert.equal(linkedService.payment_status,'confirmed');assert.equal(linkedService.note,undefined);
 assert.equal((await root('admin/service-links',hubCookie,'POST',{customer_id:storeIdentity.id,resource_id:service.id})).status,409);
 const ret=await ec('hub','login?via=store&return_to='+encodeURIComponent('/en/hub/subscriptions'));const authzRet=await ec('store','authorize'+new URL(ret.headers.get('location')).search,ownerCookie);const returned=await ec('hub','callback'+new URL(authzRet.headers.get('location')).search,cookie(ret));assert.equal(returned.headers.get('location'),'https://hub.example/en/hub/subscriptions');
 const deleteTarget='delete-target';center.sqlite.prepare('INSERT INTO ec_users(id,email,name,created_at) VALUES(?,?,?,?)').run(deleteTarget,'delete-target@example.test','Delete target',Date.now());center.sqlite.prepare("INSERT INTO ec_entitlements(system,resource_id,user_id,status,plan,updated_at) VALUES('store','retained-store-record',?,'active','Plan',?)").run(deleteTarget,Date.now());
 assert.equal((await root('admin/customer?id='+deleteTarget,hubCookie,'DELETE',{})).status,200);assert.equal(center.sqlite.prepare('SELECT active FROM ec_users WHERE id=?').get(deleteTarget).active,0);assert.equal(center.sqlite.prepare('SELECT COUNT(*) AS n FROM ec_entitlements WHERE user_id=?').get(deleteTarget).n,1);assert.equal(center.sqlite.prepare("SELECT COUNT(*) AS n FROM ec_audit WHERE action='customer-deactivated' AND entity=?").get(deleteTarget).n,1);
 const protectedAdmin='protected-admin';center.sqlite.prepare('INSERT INTO ec_users(id,email,name,created_at) VALUES(?,?,?,?)').run(protectedAdmin,'protected@example.test','Platform admin',Date.now());center.sqlite.prepare("INSERT INTO ec_roles(system,local_id,user_id,role) VALUES('hub','protected-admin',?,'platform_admin')").run(protectedAdmin);assert.equal((await root('admin/customer?id='+protectedAdmin,hubCookie,'DELETE',{})).status,409);
 console.log('Workspace tests passed: source-backed counts, customer isolation, guarded administration and delegation, CSRF, customer deactivation with retained records, protected platform admins, safe return, request retries/prices, no automatic paid activation, and explicit service ownership.');
 // Family logout immediately invalidates Flow tokens as well as web sessions.
 await data(await ec('store','logout',ownerCookie,'POST',{}));
 const revoked=await eco.ecosystem(new Request('https://hub.example/api/ecosystem/device/session',{headers:{Authorization:'Bearer '+grant.access_token}}),hubEnv,hubAdapter);assert.equal(revoked.status,401);
 for(const d of [center,hubDB,storeDB])d.sqlite.close();
 console.log('Ecosystem passed: bidirectional-origin and same-site Store SSO callbacks, guest-to-Hub-login resume, single-use codes, independent identity IDs, no email merges, explicit password-proof linking, tenant permissions, shared logout, subscription registry, device approval/replay protection, and signed Google OIDC nonce/replay checks.');
}
test().catch(e=>{console.error(e);process.exitCode=1});
