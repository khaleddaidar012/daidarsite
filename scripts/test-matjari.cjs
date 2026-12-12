const assert = require('node:assert/strict'), fs = require('node:fs'), ts = require('typescript'), { DatabaseSync } = require('node:sqlite');
function load(file, deps = {}) { const m = { exports: {} }; new Function('require', 'module', 'exports', ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(n => deps[n] || (n.startsWith('.') && fs.existsSync(require('node:path').resolve(require('node:path').dirname(file), n) + '.ts') ? load(require('node:path').resolve(require('node:path').dirname(file), n) + '.ts') : require(n)), m, m.exports); return m.exports }
const sqlite = new DatabaseSync(':memory:'); sqlite.exec('PRAGMA foreign_keys=ON');
for (const file of ['0001_initial_schema.sql', '0002_auth_sessions.sql', '0003_subscription_payment_requests.sql', '0004_employee_store_renewal_requests.sql', '0009_order_notes.sql', '0010_store_theme.sql']) sqlite.exec(fs.readFileSync('matjari/migrations/' + file, 'utf8'));
const DB = { prepare(sql) { let args = []; return { bind(...values) { args = values; return this }, async first() { return sqlite.prepare(sql).get(...args) || null }, async all() { return { results: sqlite.prepare(sql).all(...args) } }, async run() { return sqlite.prepare(sql).run(...args) } } }, async batch(statements) { sqlite.exec('BEGIN'); try { const out = []; for (const s of statements) out.push(await s.run()); sqlite.exec('COMMIT'); return out } catch (e) { sqlite.exec('ROLLBACK'); throw e } } };
const auth = load('matjari/lib/auth.ts'), { onRequest } = load('matjari/functions/api/[[route]].ts', { '../../lib/auth': auth });
const { effectiveStoreStatus, displayStorePlan, isPaidStoreSubscription, hasActivePaidSubscription, needsStoreUpgrade } = load('matjari/lib/store-status.ts');
const { createStoreApi } = load('matjari/src/services/api.ts');
const call = (path, method = 'GET', body, cookie = '', origin = 'https://test.example', ip = '127.0.0.1', env = { DB }) => onRequest({ env, request: new Request('https://test.example/api/' + path, { method, headers: { 'Content-Type': 'application/json', Cookie: cookie, Origin: origin, 'CF-Connecting-IP': ip }, body: body === undefined ? undefined : JSON.stringify(body) }) });
const data = async r => { assert.equal(r.status, 200, await r.clone().text()); return r.json() };
const session = r => r.headers.get('set-cookie').split(';')[0];
async function test() {
    const urls = load('matjari/src/services/storefront-url.ts'); let openedTarget = ''; const priorWindow = global.window, priorFetch = global.fetch;
    const wa = load('shared/whatsapp.ts');
    assert.equal(wa.normalizeWhatsAppPhone('01061532875'), '201061532875');
    assert.equal(wa.normalizeWhatsAppPhone('+20 10 1234-5678'), '201012345678');
    assert.equal(wa.normalizeWhatsAppPhone('00201122334455'), '201122334455');
    assert.equal(wa.normalizeWhatsAppPhone('٠١٢٣٤٥٦٧٨٩٠'), '201234567890');
    assert.equal(wa.normalizeWhatsAppPhone('+966 50 123 4567'), '966501234567');
    for (const badPhone of ['', null, undefined, '123', 'invalid', 'https://evil.example', '0000000000']) assert.equal(wa.normalizeWhatsAppPhone(badPhone), null);
    assert.equal(wa.buildDaidarSupportWhatsAppUrl(), 'https://wa.me/201061532875');
    assert.ok(wa.buildDaidarSupportWhatsAppUrl('مساعدة').startsWith('https://wa.me/201061532875?text='));
    assert.equal(wa.buildStoreWhatsAppUrl('01011112222'), 'https://wa.me/201011112222');
    assert.equal(wa.buildStoreWhatsAppUrl('+201555566666'), 'https://wa.me/201555566666');
    assert.equal(wa.buildStoreWhatsAppUrl(''), null);
    assert.equal(wa.buildStoreWhatsAppUrl(null), null);
    const themes = load('shared/store-themes.ts');
    assert.equal(themes.STORE_THEMES.length, 5);
    for (const id of ['classic', 'minimal', 'boutique', 'tech', 'catalog']) assert.equal(themes.isValidStoreThemeId(id), true);
    for (const badTheme of ['', 'unknown', '<script>', '../evil', null, undefined]) assert.equal(themes.isValidStoreThemeId(badTheme), false);
    assert.equal(themes.resolveStoreThemeId('unknown'), 'classic');
    assert.equal(themes.resolveStoreThemeId(null), 'classic');
    global.window = { location: { origin: 'https://test.example', pathname: '/ar/hub/stores' }, open: () => ({ opener: null, location: { replace: v => { openedTarget = v } } }) };
    global.fetch = async () => Response.json({ slug: 'm-random123', domain: null });
    try { const copied = await urls.preferredStorefrontUrl('store-test'); await urls.openStorePreview('store-test'); assert.equal(openedTarget, copied); assert.equal(new URL(openedTarget).pathname, '/s/m-random123'); assert.equal(new URL(openedTarget).search, ''); global.fetch = async () => Response.json({ slug: 'm-random123', domain: 'shop.example.com' }); await urls.openStorePreview('store-test'); assert.equal(openedTarget, 'https://shop.example.com/') } finally { global.fetch = priorFetch; global.window = priorWindow }

    assert.equal(effectiveStoreStatus(1,1,{status:'active',start_date:'2026-11-01',end_date:'2026-11-07'},Date.parse('2026-11-07T00:00:00Z')),'expired');
    assert.equal(needsStoreUpgrade(1,1,{status:'active',price:200,start_date:'2026-11-01',end_date:'2026-11-07'},Date.parse('2026-11-07T12:00:00Z')),true);
    let previewClosed=false;global.window={location:{origin:'https://test.example'},open:()=>({opener:null,location:{replace:()=>{}},close:()=>{previewClosed=true}})};global.fetch=async()=>new Response('{}',{status:503});
    try{await assert.rejects(()=>urls.openStorePreview('store-test'));assert.equal(previewClosed,true);await assert.rejects(()=>urls.preferredStorefrontUrl('store-test'))}finally{global.window=priorWindow;global.fetch=priorFetch}
    assert.equal(sqlite.prepare('SELECT count(*) AS n FROM users').get().n, 0);
    const now = Date.parse('2026-11-07T12:00:00Z');
    assert.equal(effectiveStoreStatus(1, 1, { status: 'active', start_date: '2026-11-01', end_date: '2026-11-30' }, now), 'active');
    assert.equal(effectiveStoreStatus(1, 1, { status: 'active', start_date: '2026-11-08', end_date: '2026-11-30' }, now), 'scheduled');
    assert.equal(effectiveStoreStatus(1, 1, { status: 'active', start_date: '2026-10-01', end_date: '2026-10-31' }, now), 'expired');
    assert.equal(effectiveStoreStatus(0, 1, { status: 'active', start_date: '2026-11-01', end_date: '2026-11-30' }, now), 'suspended');
    assert.equal(displayStorePlan({ plan_name: 'بانتظار التفعيل', price: 0 }), 'الباقة المجانية');
    assert.equal(displayStorePlan({ plan_name: 'الباقة الترحيبية', price: 0 }, false), 'Free Plan');
    assert.equal(displayStorePlan(null), 'الباقة المجانية');
    assert.equal(isPaidStoreSubscription({ plan_name: 'اشتراك مجاني', status: 'active', price: 0 }), false);
    assert.equal(isPaidStoreSubscription({ plan_name: 'الباقة الأساسية', status: 'active', price: 350 }), true);
    assert.equal(hasActivePaidSubscription(1, 1, { plan_name: 'اشتراك مجاني', status: 'active', start_date: '2026-11-01', end_date: '2027-11-01', price: 0 }, now), false);
    assert.equal(needsStoreUpgrade(1, 1, { plan_name: 'اشتراك مجاني', status: 'active', start_date: '2026-11-01', end_date: '2027-11-01', price: 0 }, now), true);
    assert.equal(hasActivePaidSubscription(1, 1, { plan_name: 'الباقة الأساسية', status: 'active', start_date: '2026-11-01', end_date: '2026-11-30', price: 350 }, now), true);
    assert.equal(needsStoreUpgrade(1, 1, { plan_name: 'الباقة الأساسية', status: 'active', start_date: '2026-11-01', end_date: '2026-11-30', price: 350 }, now), false);
    assert.equal(needsStoreUpgrade(1, 1, { plan_name: 'الباقة الأساسية', status: 'active', start_date: '2026-10-01', end_date: '2026-10-31', price: 350 }, now), true);
    const storeAdminApi = createStoreApi('/api/ecosystem/admin/store'), originalFetch = global.fetch; let activationRequest;
    global.fetch = async (url, options) => { activationRequest = { url: String(url), ...options }; return new Response(JSON.stringify({ success: true, is_active: 1 }), { status: 200, headers: { 'Content-Type': 'application/json' } }) };
    try { assert.equal(await storeAdminApi.toggleMerchantStatus('store-test'), 1) } finally { global.fetch = originalFetch }
    assert.equal(activationRequest.url, '/api/ecosystem/admin/store/admin/merchants/store-test/toggle-status'); assert.equal(activationRequest.method, 'PUT'); assert.equal(activationRequest.headers['Content-Type'], 'application/json'); assert.equal(activationRequest.body, '{}');
    let hubLogoutRequest; global.fetch = async (url, options) => { hubLogoutRequest = { url: String(url), ...options }; return new Response('{}', { status: 200 }) };
    try { await storeAdminApi.logoutHubSession() } finally { global.fetch = originalFetch }
    assert.equal(hubLogoutRequest.url, '/api/ecosystem/logout'); assert.equal(hubLogoutRequest.method, 'POST'); assert.equal(hubLogoutRequest.headers['Content-Type'], 'application/json');
    let orderStatusRequest; global.fetch = async (url, options) => { orderStatusRequest = { url: String(url), ...options }; return new Response('{"success":true}', { status: 200 }) };
    try { await storeAdminApi.updateOrderStatus('ord-test', 'store-test', 'shipped') } finally { global.fetch = originalFetch }
    assert.equal(orderStatusRequest.url, '/api/ecosystem/admin/store/orders?id=ord-test&store_id=store-test'); assert.equal(orderStatusRequest.method, 'PUT'); assert.equal(JSON.parse(orderStatusRequest.body).status, 'shipped');
    const ownerApi = createStoreApi(); let freeActivationRequest; global.fetch = async (url, options) => { freeActivationRequest = { url: String(url), ...options }; return new Response('{"success":true}', { status: 200 }) };
    try { await ownerApi.activateFreeStore() } finally { global.fetch = originalFetch }
    assert.equal(freeActivationRequest.url, '/api/store/auth/activate-free'); assert.equal(freeActivationRequest.method, 'POST');
    assert.equal((await call('admin/merchants')).status, 401);
    assert.equal((await call('auth/session')).status, 401);
    assert.equal((await call('auth/register', 'POST', {}, '', 'https://evil.example')).status, 403);
    const reg = (username) => ({ store_name: 'متجر ' + username, activity_type: 'عام', whatsapp_number: '01000000000', email: username + '@example.com', username, password: 'Unique password 123', role: 'super_admin' });
    assert.equal((await call('auth/register', 'POST', { ...reg('short'), password: '123' })).status, 400);
    assert.equal((await call('auth/register', 'POST', { ...reg('bad-theme'), theme_id: 'evil' })).status, 400);
    const r1 = await call('auth/register', 'POST', { ...reg('merchant1'), theme_id: 'boutique' }); const a = await data(r1), c1 = session(r1);
    assert.equal(a.user.role, 'merchant'); assert.equal(a.user.password, undefined); assert.equal(a.store.is_active, 1); assert.equal(a.store.effective_status, 'trial'); assert.equal(a.store.theme_id, 'boutique'); assert.equal(a.store.needs_upgrade, true); assert.equal(a.store.is_paid_subscription, false); assert.equal(a.subscription.status, 'trial'); assert.equal(a.subscription.is_trial, true); assert.equal(a.subscription.remaining_days, 14); assert.ok(a.subscription.start_date); assert.ok(a.subscription.end_date);
    assert.equal((await call('theme', 'PUT', { theme_id: 'tech' })).status, 401);
    assert.equal((await call('theme', 'PUT', { theme_id: 'tech' }, c1, 'https://evil.example')).status, 403);
    assert.equal((await call('theme', 'PUT', { theme_id: 'not-a-theme' }, c1)).status, 400);
    assert.equal((await data(await call('theme', 'PUT', { theme_id: 'tech' }, c1))).theme_id, 'tech');
    assert.equal((await data(await call('auth/session', 'GET', undefined, c1))).store.theme_id, 'tech');
    assert.match(r1.headers.get('set-cookie'), /HttpOnly; Secure; SameSite=Lax/);
    const hash = sqlite.prepare('SELECT password FROM users WHERE id=?').get(a.user.id).password; assert.match(hash, /^pbkdf2\$/); assert.notEqual(hash, reg('x').password);
    assert.equal((await data(await call('auth/session', 'GET', undefined, c1))).user.id, a.user.id);
    assert.equal((await call('admin/merchants', 'GET', undefined, c1)).status, 403);
    // Auto-activated 14-day trial storefront is immediately reachable to buyers, with strict buyer privacy (zero trial/plan fields leaked)
    const publicTrialStore = await data(await call('store?id=' + a.store.id));
    assert.equal(publicTrialStore.store.id, a.store.id);
    assert.equal(publicTrialStore.store.effective_status, undefined);
    assert.equal(publicTrialStore.store.needs_upgrade, undefined);
    assert.equal(publicTrialStore.store.plan_name, undefined);
    assert.equal(publicTrialStore.store.trial_eligible, undefined);
    // Merchant in active trial may manage catalog; expired/suspended remain strictly blocked (403).
    const draftProd = await data(await call('products', 'POST', { store_id: a.store.id, name: 'منتج تجهيز', price: 45, image_data: 'https://example.com/draft.png' }, c1));
    assert.ok(draftProd.product?.id);
    assert.equal((await call('products/' + draftProd.product.id, 'DELETE', undefined, c1)).status, 200);
    sqlite.prepare('UPDATE subscriptions SET notes=? WHERE store_id=?').run(JSON.stringify({plan_id:'basic'}),a.store.id);
    const fillProducts=sqlite.prepare("INSERT INTO products(id,store_id,name,price,image_data,is_available) VALUES(?,?,?,1,'https://example.com/p.png',1)");
    for(let i=0;i<99;i++)fillProducts.run(`cap-${i}`,a.store.id,`Cap ${i}`);
    const concurrentAdds=await Promise.all(['parallel-a','parallel-b'].map(name=>call('products','POST',{store_id:a.store.id,name,price:1,image_data:'https://example.com/p.png'},c1)));
    assert.deepEqual(concurrentAdds.map(r=>r.status).sort(),[200,409]);
    sqlite.prepare('DELETE FROM products WHERE store_id=?').run(a.store.id);
    const atLimit=sqlite.prepare("INSERT INTO products(id,store_id,name,price,image_data,is_available) VALUES(?,?,?,1,'https://example.com/p.png',1)");
    for(let i=0;i<100;i++)atLimit.run(`cap-reopen-${i}`,a.store.id,`Cap ${i}`);
    const inactiveProduct='cap-inactive';sqlite.prepare("INSERT INTO products(id,store_id,name,price,image_data,is_available) VALUES(?,?,?,1,'https://example.com/p.png',0)").run(inactiveProduct,a.store.id,'Inactive');
    assert.equal((await call('products/'+inactiveProduct,'PUT',{name:'Inactive',price:1,is_available:1},c1)).status,409);
    sqlite.prepare('DELETE FROM products WHERE store_id=?').run(a.store.id);
    sqlite.prepare("UPDATE subscriptions SET status='expired', end_date='2020-01-01' WHERE store_id=?").run(a.store.id);
    assert.equal((await call('products', 'POST', { store_id: a.store.id, name: 'منتج محظور', price: 50, image_data: 'https://example.com/p.png' }, c1)).status, 403);
    sqlite.prepare("UPDATE stores SET is_active=0 WHERE id=?").run(a.store.id);
    sqlite.prepare("UPDATE subscriptions SET plan_name='الباقة المجانية', status='awaiting_activation', end_date=date('now'), notes=NULL WHERE store_id=?").run(a.store.id);
    sqlite.prepare('UPDATE subscriptions SET price=1200 WHERE store_id=?').run(a.store.id); assert.equal((await call('auth/activate-free', 'POST', {}, c1)).status, 403); sqlite.prepare('UPDATE subscriptions SET price=0 WHERE store_id=?').run(a.store.id);
    assert.equal((await call('auth/login', 'POST', { username: 'merchant1', password: 'bad' })).status, 401);
    const login = await call('auth/login', 'POST', { username: 'merchant1', password: reg('x').password }); await data(login);
    const r2 = await call('auth/register', 'POST', reg('merchant2')); const b = await data(r2), c2 = session(r2);
    const receipt = 'data:image/png;base64,iVBORw0KGgo=';
    for (const feature of ['inventory', 'financial_accounts', 'backups', 'phone_notifications', 'whatsapp_management']) assert.equal((await call('subscription-requests', 'POST', { features: ['main_store', feature], proof: receipt }, c1)).status, 400);
    const bundle = await call('subscription-requests', 'POST', { features: ['main_store', 'protection_bundle'], proof: receipt, due_now: 1 }, c1); assert.equal(bundle.status, 400);
    const plans = load('matjari/lib/subscription-plans.ts');
    assert.deepEqual(Object.values(plans.STORE_PLANS).map(p=>[p.monthlyPrice,p.activeProductLimit,p.imagesPerProduct,p.themeLimit,p.nonOwnerStaffLimit]),[[200,100,3,5,0],[350,300,3,5,1],[550,500,3,5,3]]);
    assert.equal(plans.storePlanName(['main_store']), 'الباقة الأساسية'); assert.equal(plans.storePlanName(['main_store', 'protection_bundle']), 'باقة الحماية والمتابعة');
    assert.equal(plans.storePlanName(['main_store','store_plan:silver']), 'فضي');
    assert.equal(displayStorePlan({ price: 300, notes: JSON.stringify({ features: ['main_store', 'protection_bundle'] }) }), 'باقة الحماية والمتابعة');
    assert.equal((await call('subscription-requests', 'POST', { features: ['main_store', 'custom_domain'], proof: 'bad' }, c1)).status, 400);
    assert.equal((await call('subscription-requests', 'POST', { features: ['main_store', 'made_up'], proof: receipt }, c1)).status, 400);
    assert.equal((await call('subscription-requests', 'POST', { features: ['main_store', 'custom_domain'], proof: receipt }, c1)).status, 400);
    assert.equal((await call('subscription-requests', 'POST', { plan_id: 'invalid', proof: receipt }, c1)).status, 400);
    const paymentResult = await call('subscription-requests', 'POST', { plan_id:'silver', features: ['main_store','protection_bundle'], proof: receipt, monthly_total: 1, due_now: 1, theme_id: 'minimal' }, c1); assert.equal(paymentResult.status, 201); const paymentBody = await paymentResult.json(); assert.equal(paymentBody.request.monthly_total, 350); assert.equal(paymentBody.request.annual_total, 0); assert.equal(paymentBody.request.due_now, 350); assert.equal(paymentBody.request.status, 'pending'); assert.equal(paymentBody.theme_id, 'minimal');
    assert.equal((await data(await call('auth/session', 'GET', undefined, c1))).store.theme_id, 'minimal');
    assert.equal((await call('subscription-requests', 'POST', { plan_id:'basic', proof: receipt, theme_id: 'bad-theme' }, c2)).status, 400);
    assert.equal((await call('subscription-requests', 'POST', { plan_id:'gold', proof: receipt, theme_id: 'catalog' }, c2)).status, 201);
    assert.equal((await data(await call('auth/session', 'GET', undefined, c2))).store.theme_id, 'catalog');
    assert.equal((await data(await call('auth/session', 'GET', undefined, c1))).store.theme_id, 'minimal');
    const adminHash = await auth.passwordHash('Owner secure password'); sqlite.prepare("INSERT INTO users(id,username,password,role) VALUES('owner','owner',?,'super_admin')").run(adminHash);
    const ar = await call('auth/login', 'POST', { username: 'owner', password: 'Owner secure password' }); await data(ar); const ac = session(ar);
    const created = await data(await call('admin/merchants', 'POST', { store_name: 'New employee store', activity_type: 'عام', whatsapp_number: '01000000000', username: 'employee-inactive', password: 'eight123', price: 1200, duration_months: 12, is_active: 1 }, ac));
    assert.equal(created.merchant.store.is_active, 0); assert.equal(created.merchant.user.is_active, 1); assert.equal(created.merchant.subscription.status, 'awaiting_activation'); assert.equal(created.merchant.subscription.price, 0); assert.equal(created.merchant.subscription.start_date, created.merchant.subscription.end_date);
    const inactiveLogin = await call('auth/login', 'POST', { username: 'employee-inactive', password: 'eight123' }); await data(inactiveLogin); const inactiveCookie = session(inactiveLogin);
    assert.equal((await call('store?id=' + created.merchant.store.id)).status, 404); assert.equal((await call('auth/activate-free', 'POST', {}, inactiveCookie)).status, 403);
    sqlite.prepare("INSERT INTO employee_store_renewal_requests(id,store_id,employee_id,employee_name,employee_email,months,proof_mime,proof_base64,status) VALUES(?,?,?,?,?,3,'image/png','iVBORw0KGgo=','pending')").run('initial-subscription', created.merchant.store.id, 'employee-test', 'موظف', 'employee@example.com');
    assert.equal(sqlite.prepare('SELECT is_active FROM stores WHERE id=?').get(created.merchant.store.id).is_active, 0);
    assert.equal((await call('admin/employee-renewal-requests/initial-subscription/review', 'POST', { status: 'approved' }, ac)).status, 200);
    const initialSub = sqlite.prepare('SELECT * FROM subscriptions WHERE store_id=?').get(created.merchant.store.id); assert.equal(initialSub.status, 'active'); assert.equal(initialSub.price, 600); assert.equal(initialSub.plan_name, 'الباقة الأساسية'); assert.equal(sqlite.prepare('SELECT is_active FROM stores WHERE id=?').get(created.merchant.store.id).is_active, 1);
    const approvedEnd = initialSub.end_date; assert.equal((await call('admin/employee-renewal-requests/initial-subscription/review', 'POST', { status: 'approved' }, ac)).status, 409); assert.equal(sqlite.prepare('SELECT end_date FROM subscriptions WHERE store_id=?').get(created.merchant.store.id).end_date, approvedEnd);
    const cancelPath='admin/merchants/'+created.merchant.store.id+'/cancel-subscription';
    assert.equal((await call(cancelPath,'POST',{},c1)).status,403);
    assert.equal((await call(cancelPath,'POST',{},ac,'https://evil.example')).status,403);
    assert.equal((await call(cancelPath,'POST',{},ac)).status,200);assert.equal((await call(cancelPath,'POST',{},ac)).status,200);
    assert.equal(sqlite.prepare('SELECT is_active FROM stores WHERE id=?').get(created.merchant.store.id).is_active,1);
    const cancelled=await data(await call('auth/session','GET',undefined,inactiveCookie));assert.equal(cancelled.store.needs_upgrade,true);assert.equal(cancelled.store.is_paid_subscription,false);assert.equal(cancelled.subscription.status,'cancelled');
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM subscriptions WHERE store_id=?').get(created.merchant.store.id).n,1);
    assert.equal((await call('store?id='+created.merchant.store.id)).status,404);


    assert.equal((await call('admin/subscription-requests', 'GET', undefined, c1)).status, 403);
    const paymentQueue = await data(await call('admin/subscription-requests', 'GET', undefined, ac)); assert.equal(paymentQueue.requests.length, 2); assert.equal(paymentQueue.requests.find(x => x.id === paymentBody.request.id).store_name, 'متجر merchant1');
    assert.equal((await call(`admin/subscription-requests/${paymentBody.request.id}/proof`, 'GET', undefined, c1)).status, 403);
    const paymentProof = await call(`admin/subscription-requests/${paymentBody.request.id}/proof`, 'GET', undefined, ac); assert.equal(paymentProof.status, 200); assert.equal(paymentProof.headers.get('content-type'), 'image/png'); assert.equal((await paymentProof.arrayBuffer()).byteLength, 8);
    await data(await call(`admin/merchants/${a.store.id}/toggle-status`, 'PUT', undefined, ac));
    const activated = await data(await call('auth/session', 'GET', undefined, c1));
    assert.equal(activated.store.effective_status, 'active'); assert.equal(activated.subscription.status, 'active'); assert.equal(activated.store.needs_upgrade, true); assert.equal(activated.store.is_paid_subscription, false); assert.equal(activated.subscription.plan_name, 'الباقة المجانية'); assert.equal(activated.subscription.start_date, null); assert.equal(activated.subscription.end_date, null);
    // M11 Buyer privacy: anonymous storefront payload hides subscription/upgrade fields; owner sees them.
    const freePublicStore = await data(await call('store?id=' + a.store.id)); assert.equal(freePublicStore.store.needs_upgrade, undefined); assert.equal(freePublicStore.store.is_paid_subscription, undefined); assert.equal(freePublicStore.store.plan_name, undefined); assert.equal(freePublicStore.store.theme_id, 'minimal');
    const freeOwnerStore = await data(await call('store?id=' + a.store.id, 'GET', undefined, c1)); assert.equal(freeOwnerStore.store.needs_upgrade, true); assert.equal(freeOwnerStore.store.is_paid_subscription, false); assert.equal(freeOwnerStore.store.plan_name, 'الباقة المجانية');
    assert.ok((await data(await call('stores'))).stores.some(store => store.id === a.store.id));
    assert.equal((await call('visit', 'POST', { store_id: a.store.id })).status, 200);
    const p = await data(await call('products', 'POST', { store_id: a.store.id, name: 'منتج', price: 50, image_data: 'https://example.com/p.png' }, c1));
    assert.equal((await call('products/' + p.product.id, 'PUT', { name: 'اختراق', price: 1 }, c2)).status, 403);
    assert.equal((await call('products', 'POST', { store_id: a.store.id, name: 'اختراق', price: 1, image_data: 'https://example.com/p.png' }, c2)).status, 403);
    assert.equal((await call('orders?store_id=' + a.store.id, 'GET', undefined, c2)).status, 403);
    assert.equal((await call('stats?store_id=' + a.store.id, 'GET', undefined, c2)).status, 403);
    assert.equal((await call('store', 'POST', { id: a.store.id, name: 'اختراق' }, c2)).status, 403);
    const order = { store_id: a.store.id, customer_name: 'عميل تجريبي', customer_phone: '01000000000', customer_address: 'دمياط - العنوان التفصيلي', notes: 'اتصل قبل الوصول', items: [{ product: { id: p.product.id, price: 0 }, quantity: 2 }], total_price: 0 };
    const placedOrder = await data(await call('orders', 'POST', order));
    const orders = await data(await call('orders', 'GET', undefined, c1)); assert.equal(orders.orders[0].total_price, 100); assert.equal(orders.orders[0].notes, 'اتصل قبل الوصول'); assert.equal(orders.orders[0].customer_address, order.customer_address); assert.equal(JSON.parse(orders.orders[0].items_json)[0].product.name, 'منتج'); assert.equal((await call('orders', 'POST', { ...order, notes: 'x'.repeat(2001) })).status, 400);
    assert.equal(orders.orders[0].id, placedOrder.orderId); assert.equal(orders.orders[0].status, 'new');
    assert.equal((await call(`orders?id=${placedOrder.orderId}&store_id=${a.store.id}`, 'PUT', { status: 'contacted' }, c2)).status, 403);
    assert.equal((await call(`orders?id=${placedOrder.orderId}&store_id=${a.store.id}`, 'PUT', { status: 'unknown' }, c1)).status, 400);
    assert.equal((await call(`orders?id=${placedOrder.orderId}&store_id=${a.store.id}`, 'PUT', { status: 'shipped' }, c1)).status, 200);
    const updatedOrders = await data(await call('orders', 'GET', undefined, c1)); assert.equal(updatedOrders.orders[0].status, 'shipped');
    assert.equal((await call(`admin/subscription-requests/${paymentBody.request.id}/review`, 'POST', { status: 'approved' }, ac)).status, 200);
    assert.equal((await call(`admin/subscription-requests/${paymentBody.request.id}/review`, 'POST', { status: 'approved' }, ac)).status, 409);
    const approvedSub = sqlite.prepare('SELECT * FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').get(a.store.id); assert.equal(approvedSub.plan_name, 'فضي'); assert.equal(approvedSub.price, 350); assert.equal(JSON.parse(approvedSub.notes).plan_id,'silver'); assert.equal(JSON.parse(approvedSub.notes).annual_domain_fee, 0); assert.equal(sqlite.prepare('SELECT is_active FROM stores WHERE id=?').get(a.store.id).is_active, 1);
    const paidSession = await data(await call('auth/session', 'GET', undefined, c1)); assert.equal(paidSession.store.needs_upgrade, false); assert.equal(paidSession.store.is_paid_subscription, true); assert.equal(paidSession.subscription.plan_name, 'فضي'); assert.equal(paidSession.subscription.is_paid, true); assert.ok(paidSession.subscription.start_date); assert.ok(paidSession.subscription.end_date);
    const paidPublicStore = await data(await call('store?id=' + a.store.id)); assert.equal(paidPublicStore.store.needs_upgrade, undefined); assert.equal(paidPublicStore.store.is_paid_subscription, undefined); assert.equal(paidPublicStore.store.plan_name, undefined);
    const paidOwnerStore = await data(await call('store?id=' + a.store.id, 'GET', undefined, c1)); assert.equal(paidOwnerStore.store.needs_upgrade, false); assert.equal(paidOwnerStore.store.is_paid_subscription, true); assert.equal(paidOwnerStore.store.plan_name, 'فضي');
    const tinyPng = 'data:image/png;base64,iVBORw0KGgo=';
    assert.equal((await call('logo', 'PUT', { logo_data: tinyPng })).status, 401);
    assert.equal((await call('logo', 'PUT', { logo_data: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' }, c1)).status, 400);
    const savedLogo = await data(await call('logo', 'PUT', { logo_data: tinyPng }, c1)); assert.equal(savedLogo.logo_data, tinyPng);
    assert.equal((await data(await call('store?id=' + a.store.id))).store.logo_data, tinyPng);
    await data(await call('store', 'PUT', { id: a.store.id, name: 'متجر merchant1', activity_type: 'ملابس', whatsapp_number: '201012345678', currency: 'ج.م', bio: 'نبذة' }, c1));
    assert.equal((await data(await call('store?id=' + a.store.id))).store.logo_data, tinyPng);
    assert.equal((await data(await call('logo', 'PUT', { logo_data: '' }, c1))).logo_data, '');
    assert.equal((await data(await call('store?id=' + a.store.id))).store.logo_data, '');
    sqlite.prepare("INSERT INTO employee_store_renewal_requests(id,store_id,employee_id,employee_name,employee_email,months,proof_mime,proof_base64,source_payment_request_id,status) VALUES(?,?,?,?,?,?,?,?,?,'pending')").run('employee-renewal-test', a.store.id, 'employee-test', 'موظف تجريبي', 'employee@example.com', 1, 'image/png', 'iVBORw0KGgo=', paymentBody.request.id);
    const employeeRenewalQueue = await data(await call('admin/employee-renewal-requests', 'GET', undefined, ac)); assert.ok(employeeRenewalQueue.requests.some(r => r.id === 'employee-renewal-test' && r.store_name === 'متجر merchant1' && r.source_payment_status === 'approved'));
    const employeeRenewalProof = await call('admin/employee-renewal-requests/employee-renewal-test/proof', 'GET', undefined, ac); assert.equal(employeeRenewalProof.status, 200); assert.equal(employeeRenewalProof.headers.get('content-type'), 'image/png'); assert.equal((await employeeRenewalProof.arrayBuffer()).byteLength, 8);
    const beforeEmployeeRenewal = sqlite.prepare('SELECT end_date FROM subscriptions WHERE id=?').get(approvedSub.id).end_date;
    assert.equal((await call('admin/employee-renewal-requests/employee-renewal-test/review', 'POST', { status: 'approved' }, ac)).status, 409);
    assert.equal(sqlite.prepare("SELECT status FROM employee_store_renewal_requests WHERE id='employee-renewal-test'").get().status, 'pending');
    assert.equal(sqlite.prepare('SELECT end_date FROM subscriptions WHERE id=?').get(approvedSub.id).end_date, beforeEmployeeRenewal);
    assert.equal((await call('admin/employee-renewal-requests/employee-renewal-test/review', 'POST', { status: 'rejected' }, ac)).status, 200);
    assert.equal(sqlite.prepare("SELECT status FROM employee_store_renewal_requests WHERE id='employee-renewal-test'").get().status, 'rejected');
    const pendingPayment = paymentQueue.requests.find(x => x.id !== paymentBody.request.id);
    const pendingStore = sqlite.prepare('SELECT store_id FROM subscription_payment_requests WHERE id=?').get(pendingPayment.id).store_id;
    sqlite.prepare("INSERT INTO employee_store_renewal_requests(id,store_id,employee_id,employee_name,employee_email,months,proof_mime,proof_base64,source_payment_request_id,status) VALUES(?,?,?,?,?,?,?,?,?,'pending')").run('employee-renewal-pending-payment', pendingStore, 'employee-test', 'موظف تجريبي', 'employee@example.com', 1, 'image/png', 'iVBORw0KGgo=', pendingPayment.id);
    const subCountBeforeLinkedApproval = sqlite.prepare('SELECT COUNT(*) AS n FROM subscriptions WHERE store_id=?').get(pendingStore).n;
    assert.equal((await call('admin/employee-renewal-requests/employee-renewal-pending-payment/review', 'POST', { status: 'approved' }, ac)).status, 200);
    assert.equal(sqlite.prepare('SELECT status FROM subscription_payment_requests WHERE id=?').get(pendingPayment.id).status, 'approved');
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM subscriptions WHERE store_id=?').get(pendingStore).n, subCountBeforeLinkedApproval + 1);
    assert.equal((await call(`admin/subscription-requests/${pendingPayment.id}/review`, 'POST', { status: 'approved' }, ac)).status, 409);
    const analytics = await data(await call('admin/analytics', 'GET', undefined, ac)); assert.equal(analytics.analytics.totalOrders, 1); assert.equal(Object.values(analytics.analytics.monthMap)[0], 1);
    assert.equal((await call('orders')).status, 401);
    assert.equal((await data(await call('orders', 'GET', undefined, c2))).orders.length, 0);
    assert.equal((await call('orders', 'POST', { ...order, items: [{ product: { id: p.product.id }, quantity: -1 }] })).status, 400);
    assert.equal((await call('orders', 'POST', { ...order, store_id: b.store.id })).status, 400);
    assert.equal((await call('orders', 'POST', { ...order, store_id: 'missing-store' })).status, 404);
    assert.equal((await call('orders', 'POST', (({ store_id, ...withoutStore }) => withoutStore)(order))).status, 400);
    sqlite.prepare("UPDATE subscriptions SET plan_name='اشتراك مجاني',status='awaiting_activation',price=0 WHERE store_id=?").run(b.store.id);
    sqlite.prepare('UPDATE stores SET is_active=0 WHERE id=?').run(b.store.id);
    assert.equal((await call('auth/activate-free', 'POST', {}, c2)).status, 403);
    const freeStoreSession = await data(await call('auth/session', 'GET', undefined, c2)); assert.equal(freeStoreSession.store.is_active, 0); assert.equal(freeStoreSession.store.needs_upgrade, true); assert.equal(freeStoreSession.store.is_paid_subscription, false); assert.equal(freeStoreSession.subscription.plan_name, 'الباقة المجانية'); assert.equal(freeStoreSession.subscription.status, 'awaiting_activation'); assert.equal(freeStoreSession.subscription.start_date, null); assert.equal(freeStoreSession.subscription.end_date, null);
    // Regression: Admin renewing a legacy Free Plan (active, price=0, far-future end_date) must upgrade it to a paid Basic Plan and clear needs_upgrade
    sqlite.prepare("UPDATE subscriptions SET plan_name='اشتراك مجاني',status='active',price=0,end_date='2030-01-23' WHERE store_id=?").run(b.store.id);
    sqlite.prepare('UPDATE stores SET is_active=1 WHERE id=?').run(b.store.id);
    assert.equal((await data(await call('store?id=' + b.store.id, 'GET', undefined, c2))).store.needs_upgrade, true);
    const upgradedRenew = await data(await call(`admin/merchants/${b.store.id}/renew-subscription`, 'POST', { months: 12 }, ac));
    assert.equal(upgradedRenew.subscription.is_paid, true);
    assert.equal(upgradedRenew.subscription.plan_name, 'الباقة الأساسية');
    assert.equal(Number(upgradedRenew.subscription.price), 2400);
    assert.notEqual(upgradedRenew.subscription.end_date, '2031-01-23');
    assert.equal((await data(await call('store?id=' + b.store.id))).store.needs_upgrade, undefined);
    assert.equal((await data(await call('store?id=' + b.store.id, 'GET', undefined, c2))).store.needs_upgrade, false);
    assert.equal((await data(await call('store?id=' + b.store.id, 'GET', undefined, c2))).store.is_paid_subscription, true);
    assert.equal((await data(await call('auth/session', 'GET', undefined, c2))).store.needs_upgrade, false);
    // PWA Dynamic Manifest & Per-Store Isolation Tests
    const adminManifestRes = await call('manifest?mode=admin&lang=ar');
    assert.equal(adminManifestRes.status, 200);
    assert.match(adminManifestRes.headers.get('content-type') || '', /application\/manifest\+json/);
    assert.equal(adminManifestRes.headers.get('cache-control'), 'no-store');
    const adminManifest = await adminManifestRes.json();
    assert.equal(adminManifest.display, 'standalone');
    assert.equal(adminManifest.start_url, '/ar/hub/stores/?view=store_owner');
    assert.ok(adminManifest.icons.some(i => i.purpose === 'maskable'));
    const storeManifestRes = await call(`manifest?store_id=${b.store.id}&lang=ar`);
    assert.equal(storeManifestRes.status, 200);
    const storeManifest = await storeManifestRes.json();
    assert.equal(storeManifest.name, b.store.name);
    assert.equal(storeManifest.display, 'standalone');
    assert.notEqual(storeManifest.id, adminManifest.id);
    const customDomainManifest = await (await call(`manifest?store_id=${b.store.id}&custom_domain=1`)).json();
    assert.equal(customDomainManifest.start_url, '/');
    assert.equal(customDomainManifest.name, b.store.name);
    const fallbackIconRes = await call(`icon?store_id=${b.store.id}`);
    assert.equal(fallbackIconRes.status, 302);
    // Custom JPEG store logo must preserve valid 192x192 & 512x512 PNG icons in manifest
    const tinyJpeg = 'data:image/jpeg;base64,' + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9]).toString('base64');
    sqlite.prepare('UPDATE stores SET logo_data=? WHERE id=?').run(tinyJpeg, b.store.id);
    const logoManifest = await (await call(`manifest?store_id=${b.store.id}&lang=ar`)).json();
    assert.ok(logoManifest.icons.some(i => i.src.includes('/api/store/icon?store_id=') && i.type === 'image/jpeg'));
    assert.ok(logoManifest.icons.some(i => i.src === '/matjari/icons/icon-192.png' && i.sizes === '192x192' && i.type === 'image/png'));
    assert.ok(logoManifest.icons.some(i => i.src === '/matjari/icons/icon-512.png' && i.sizes === '512x512' && i.type === 'image/png'));
    sqlite.prepare('UPDATE stores SET logo_data=NULL WHERE id=?').run(b.store.id);
    // In-app browser detection & Android Chrome intent handoff tests
    const pwaBrowser = load('matjari/src/lib/pwa-browser.ts');
    const waCustomTab = pwaBrowser.detectInAppBrowser({
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
      referrer: 'android-app://com.whatsapp/',
    });
    assert.equal(waCustomTab.isInApp, true);
    assert.equal(waCustomTab.source, 'whatsapp');
    assert.equal(waCustomTab.appNameAr, 'واتساب');
    const waBusiness = pwaBrowser.detectInAppBrowser({
      userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/130.0.0.0 Mobile Safari/537.36',
      storedReferrer: 'android-app://com.whatsapp.w4b/',
    });
    assert.equal(waBusiness.isInApp, true);
    assert.equal(waBusiness.source, 'whatsapp');
    const fbInApp = pwaBrowser.detectInAppBrowser({
      userAgent: 'Mozilla/5.0 (Linux; Android 13; SM-A536E) AppleWebKit/537.36 [FBAN/FB4A;FBAV/440.0.0.0;]',
    });
    assert.equal(fbInApp.isInApp, true);
    assert.equal(fbInApp.source, 'facebook');
    const realAndroidChrome = pwaBrowser.detectInAppBrowser({
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
      referrer: 'https://daidarsoluations.com/ar/hub',
    });
    assert.equal(realAndroidChrome.isInApp, false);
    const desktopChrome = pwaBrowser.detectInAppBrowser({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    });
    assert.equal(desktopChrome.isInApp, false);
    const intentUrl = pwaBrowser.buildAndroidChromeIntentUrl('https://daidarsoluations.com/ar/hub/stores/?view=store_owner&tab=overview');
    assert.ok(intentUrl.startsWith('intent://daidarsoluations.com/ar/hub/stores/?view=store_owner&tab=overview&pwa_install=1#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url='));
    assert.ok(intentUrl.endsWith(';end'));
    assert.equal(pwaBrowser.buildAndroidChromeIntentUrl('javascript:alert(1)'), '');
    assert.equal(pwaBrowser.stripPwaInstallParam('https://daidarsoluations.com/ar/hub/stores/?view=storefront&store_id=abc&pwa_install=1'), '/ar/hub/stores/?view=storefront&store_id=abc');
    const originalSub = sqlite.prepare('SELECT start_date,end_date FROM subscriptions WHERE store_id=? ORDER BY created_at DESC LIMIT 1').get(a.store.id);
    sqlite.prepare("UPDATE subscriptions SET start_date='2020-01-01',end_date='2020-12-31' WHERE store_id=?").run(a.store.id);
    const expiredSession = await data(await call('auth/session', 'GET', undefined, c1)); assert.equal(expiredSession.store.effective_status, 'expired'); assert.equal(expiredSession.store.needs_upgrade, true); assert.equal(expiredSession.store.is_paid_subscription, false);
    for (const [start, end] of [['2099-01-01', '2099-12-31'], ['2020-01-01', '2020-12-31'], ['invalid', 'invalid']]) { sqlite.prepare('UPDATE subscriptions SET start_date=?,end_date=? WHERE store_id=?').run(start, end, a.store.id); assert.equal((await call('orders', 'POST', order)).status, 403); assert.equal((await call('products', 'POST', { store_id: a.store.id, name: 'ممنوع', price: 50 }, c1)).status, 403); }
    sqlite.prepare('UPDATE subscriptions SET start_date=?,end_date=? WHERE store_id=?').run(originalSub.start_date, originalSub.end_date, a.store.id);
    const before = sqlite.prepare('SELECT COUNT(*) AS n FROM stores').get().n; const originalBatch = DB.batch; DB.batch = async () => { throw new Error('Injected storage failure') };
    assert.equal((await call('auth/register', 'POST', reg('failed'))).status, 500); DB.batch = originalBatch; assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM stores').get().n, before);
    const ecoQueries = []; const ecoDB = { prepare(sql) { ecoQueries.push(sql); return { bind() { return this }, async run() { return {} }, async first() { return null }, async all() { return { results: [] } } } } };
    const localLogout = await call('auth/logout', 'POST', {}, c1 + '; __Host-eco=unified-session', 'https://test.example', '127.0.0.1', { DB, ECOSYSTEM_DB: ecoDB });
    await data(localLogout); assert.equal(ecoQueries.length, 0); assert.ok(!localLogout.headers.get('set-cookie')?.includes('__Host-eco='));
    assert.equal((await call('auth/session', 'GET', undefined, c1)).status, 401);
    await data(await call(`admin/merchants/${a.store.id}/toggle-status`, 'PUT', undefined, ac)); assert.equal((await call('auth/session', 'GET', undefined, session(login))).status, 401);
    assert.equal((await call('store?id=' + a.store.id)).status, 404);
    assert.ok(!(await data(await call('stores'))).stores.some(store => store.id === a.store.id));
    for (let i = 0; i < 21; i++)await call('auth/login', 'POST', { username: 'owner', password: 'bad' }, '', 'https://test.example', '198.51.100.2');
    assert.equal((await call('auth/login', 'POST', { username: 'owner', password: 'Owner secure password' }, '', 'https://test.example', '198.51.100.2')).status, 429);
    sqlite.close(); console.log('Matjari passed: sessions, password hashing, CSRF, signup, pending activation, administrator permissions, tenant isolation, product edits, server-calculated order totals, atomic signup, logout, suspension, and login throttling.');
}
test().catch(e => { console.error(e); process.exitCode = 1 });
