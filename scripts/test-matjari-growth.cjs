const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { DatabaseSync } = require('node:sqlite');

const modules = new Map();
function load(file) {
  const absolute = path.resolve(file);
  if (modules.has(absolute)) return modules.get(absolute).exports;
  const mod = { exports: {} };
  modules.set(absolute, mod);
  const source = ts.transpileModule(fs.readFileSync(absolute, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  new Function('require', 'module', 'exports', source)(
    name => name.startsWith('.') ? load(path.resolve(path.dirname(absolute), name) + '.ts') : require(name),
    mod, mod.exports,
  );
  return mod.exports;
}

async function main() {
  const sqlite = new DatabaseSync(':memory:');
  for (const file of ['0001_initial_schema.sql','0014_orders_idempotency_and_analytics.sql','0017_growth_measurement.sql']) {
    sqlite.exec(fs.readFileSync('matjari/migrations/' + file, 'utf8'));
  }
  sqlite.exec('CREATE TABLE deleted_stores(store_id TEXT,restored_at TEXT)');
  const db = { prepare(sql) {
    const query = sqlite.prepare(sql);
    return { bind(...args) { return { run:async()=>query.run(...args), first:async()=>query.get(...args) }; },
      first:async()=>query.get(), all:async()=>({results:query.all()}) };
  } };
  const privacy = load('shared/growth-context.ts');
  const { saveGrowthContext, recordGrowthAuth } = load('shared/growth-server.ts');
  const { growthReport } = load('matjari/lib/growth-report.ts');
  const { metaLandingEvent, sendMetaGrowth, sendMetaGrowthOnce } = load('shared/growth-meta.ts');
  const data = {
    visitor:crypto.randomUUID(), session:crypto.randomUUID(),
    first:{utm_source:'instagram'}, last:{utm_source:'facebook',utm_campaign:'winter',campaign_id:'120123456789123',utm_term:'john@example.com'},
    referrer:'www.facebook.com', landing:'/ar/hub/stores', device:'mobile', browser:'facebook',
  };
  const contextCookie = privacy.GROWTH_CONTEXT + '=' + encodeURIComponent(JSON.stringify(data));
  const request = consent => new Request('https://daidarsoluations.com/api/store/events', {
    headers: { Cookie:privacy.GROWTH_CONSENT+'='+consent+'; '+contextCookie, 'User-Agent':'Synthetic Browser' },
  });
  assert.equal(privacy.growthContextFromCookies(request('essential').headers.get('cookie')), null);
  {
    const draft = load('shared/store-draft.ts');
    const before = new Map(['window', 'location', 'localStorage', 'sessionStorage', 'document', 'navigator']
      .map(key => [key, Object.getOwnPropertyDescriptor(globalThis,key)]));
    const jar = new Map([[privacy.GROWTH_CONSENT,'analytics']]);
    const cookies = {
      get cookie() { return [...jar].map(([k,v])=>k+'='+v).join('; '); },
      set cookie(value) {
        const [entry,...attrs]=value.split(';');
        const split=entry.indexOf('=');
        if (attrs.some(attr=>attr.trim()==='Max-Age=0')) jar.delete(entry.slice(0,split));
        else jar.set(entry.slice(0,split),entry.slice(split+1));
      },
      referrer:'https://m.facebook.com/',
    };
    const unavailable = { getItem() { throw Error('Storage blocked'); }, setItem() { throw Error('Storage blocked'); }, removeItem() { throw Error('Storage blocked'); } };
    const site = new URL('https://daidarsoluations.com/ar/hub/stores');
    for (const [key, value] of Object.entries({ window: { localStorage: unavailable, sessionStorage: unavailable }, location: site,
      localStorage: unavailable, sessionStorage: unavailable, document: cookies, navigator: { userAgent:'Android Mobile [FB_IAB/FB4A;FBAV/500.1]' } })) {
      Object.defineProperty(globalThis,key,{ configurable:true, value });
    }
    try {
      const context = privacy.captureGrowthContext();
      assert.equal(context.browser,'facebook');
      assert.equal(context.last.utm_source,'facebook');
      assert.equal(privacy.captureGrowthContext().session,context.session);
      const saved = draft.saveStoreDraft({ name:'متجر تجربة', slug:'facebook-trial' });
      assert.equal(draft.readStoreDraft().name,saved.name);
      const external = draft.addStoreDraftToHandoff(new URL('https://daidarsoluations.com/ar/hub/stores?view=store_owner&onboarding=1'),saved);
      draft.clearStoreDraft();
      assert.equal(draft.readStoreDraft(),null);
      assert.equal(draft.receiveStoreDraftHandoff(external).slug,'facebook-trial');
      assert.equal(external.searchParams.has('draft_name'),false);
      assert.equal(draft.readStoreDraft().slug,'facebook-trial');
      jar.set(privacy.GROWTH_CONSENT,'essential');
      assert.equal(privacy.captureGrowthContext(),null);
    } finally {
      for (const [key,descriptor] of before) {
        if (descriptor) Object.defineProperty(globalThis,key,descriptor);
        else delete globalThis[key];
      }
    }
  }
  const allowed = privacy.growthContextFromCookies(request('marketing').headers.get('cookie'));
  assert.equal(allowed.last.utm_term, undefined);
  assert.equal(allowed.last.campaign_id, data.last.campaign_id);
  assert.equal(allowed.first.utm_source,'instagram');
  const metaEnv = {MATJARI_META_ENABLED:'1',MATJARI_META_PIXEL_ID:'123456',MATJARI_META_GRAPH_VERSION:'v25.0',MATJARI_META_CAPI_TOKEN:'fixture'};
  assert.equal(metaLandingEvent(metaEnv,request('analytics'),'campaign_visit','test-a'),null);
  assert.equal(metaLandingEvent({},request('marketing'),'campaign_visit','test-a'),null);
  const meta = metaLandingEvent(metaEnv,request('marketing'),'campaign_visit','test-a');
  const originalFetch = global.fetch;
  let sent;
  global.fetch = async (_url, options) => { sent=JSON.parse(options.body); return Response.json({events_received:1}); };
  try { assert.equal(await sendMetaGrowth(metaEnv,request('marketing'),meta),true); }
  finally { global.fetch = originalFetch; }
  assert.equal(sent.data[0].event_id,meta.eventId);
  assert.equal(sent.data[0].event_name,'PageView');
  assert.equal(sent.data[0].user_data.client_ip_address,undefined);
  assert.equal(sent.data[0].user_data.external_id[0].length,64);
  assert.equal(sent.test_event_code,undefined);

  const { CRO_PREVIEW_ORIGIN } = load('shared/cro-preview.ts');
  const previewRequest = new Request(CRO_PREVIEW_ORIGIN+'/api/store/events', { headers:request('marketing').headers });
  sent = undefined;
  global.fetch = async (_url, options) => { sent = JSON.parse(options.body); return Response.json({events_received:1}); };
  try {
    assert.equal(await sendMetaGrowth(metaEnv,previewRequest,meta),false);
    assert.equal(sent,undefined);
    assert.equal(await sendMetaGrowth({...metaEnv,MATJARI_META_TEST_EVENT_CODE:'TEST123'},previewRequest,meta),true);
    assert.equal(sent.test_event_code,'TEST123');
    assert.equal(sent.data[0].event_source_url,CRO_PREVIEW_ORIGIN+'/ar/hub/stores');
  } finally { global.fetch = originalFetch; }

  const oldWarn = console.warn;
  const reports = [];
  console.warn = (...entry) => reports.push(entry);
  try {
    global.fetch = async () => Response.json({error:{code:100,error_subcode:42,message:'private provider text'}},{status:400});
    assert.equal(await sendMetaGrowth(metaEnv,request('marketing'),meta),false);
    assert.deepEqual(reports.pop(),['matjari-meta-delivery',{
      event:'PageView',httpStatus:400,eventsReceived:null,graphCode:100,graphSubcode:42,
    }]);
    global.fetch = async () => Response.json({events_received:0});
    assert.equal(await sendMetaGrowth(metaEnv,request('marketing'),meta),false);
    assert.equal(reports.pop()[1].eventsReceived,0);
  } finally {
    global.fetch = originalFetch;
    console.warn = oldWarn;
  }

  const visitId = 'campaign_visit:global:' + crypto.randomUUID();
  const visit = sqlite.prepare("INSERT OR IGNORE INTO conversion_events(id,dedupe_key,event_name,source) VALUES(?,?,'campaign_visit','client')");
  assert.equal(visit.run(crypto.randomUUID(),visitId).changes,1);
  assert.equal(metaLandingEvent(metaEnv,request('essential'),'campaign_visit',visitId),null);
  assert.equal(visit.run(crypto.randomUUID(),visitId).changes,0);
  let deliveryCalls = 0;
  global.fetch = async () => {
    deliveryCalls++;
    return Response.json({events_received:1});
  };
  try {
    const consented = metaLandingEvent(metaEnv,request('marketing'),'campaign_visit',visitId);
    assert.deepEqual(await Promise.all([
      sendMetaGrowthOnce(db,metaEnv,request('marketing'),consented),
      sendMetaGrowthOnce(db,metaEnv,request('marketing'),consented),
    ]),[true,null]);
    assert.equal(await sendMetaGrowthOnce(db,metaEnv,request('marketing'),consented),null);
    assert.equal(deliveryCalls,1);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM conversion_events WHERE dedupe_key=?').get(visitId).n,1);
    assert.ok(sqlite.prepare('SELECT sent_at FROM growth_meta_delivery WHERE event_id=?').get(visitId).sent_at);
  } finally { global.fetch = originalFetch; }
  sqlite.prepare('DELETE FROM conversion_events WHERE dedupe_key=?').run(visitId);

  const add = sqlite.prepare("INSERT INTO conversion_events(id,dedupe_key,event_name,source,store_id,is_test,is_demo,created_at,meta_json) VALUES(?,?,?,'server',?,?,?,datetime('now',?),?)");
  for(const [key,event,store,time,demo] of [
    ['visit','campaign_visit',null,'-5 minutes',0],['start','start_clicked',null,'-4 minutes',0],
    ['store_created:shop-test','store_created','shop-test','-3 minutes',0],
    ['trial','trial_published','shop-test','-2 minutes',0],['product','first_product_added','shop-test','-1 minute',0],
    ['paid','paid_activated','shop-test','-1 minute',0],['demo','demo_opened',null,'+0 seconds',1],
  ]) add.run(key,key,event,store,0,demo,time,event==='paid_activated' ? '{"value_egp":400}' : null);
  add.run('test','test','campaign_visit',null,1,0,'+0 seconds',null);
  for(const key of ['visit','start','store_created:shop-test','demo']) await saveGrowthContext(db,request('analytics'),key);
  await recordGrowthAuth(db,request('analytics'),'auth_succeeded',{actor:'merchant',store:'shop-test'});
  await recordGrowthAuth(db,request('analytics'),'auth_succeeded',{actor:'merchant',store:'shop-test'});
  assert.equal(sqlite.prepare("SELECT count(*) AS n FROM conversion_events WHERE event_name='auth_succeeded'").get().n,1);
  sqlite.exec("INSERT INTO growth_campaign_spend VALUES('facebook','winter',date('now'),20000)");
  sqlite.exec("INSERT INTO stores(id,name,activity_type,is_active) VALUES('shop-test','Demo test store','Fashion',1); INSERT INTO subscriptions(id,store_id,plan_name,status,start_date,end_date,price,notes) VALUES('sub','shop-test','Trial','trial',datetime('now','-1 day'),datetime('now','+1 day'),0,'{\"is_trial\":true}')");
  const result = await growthReport(db,"datetime('now','-30 days')",false);
  assert.equal(result.totals.visits,1);
  assert.equal(result.totals.visitors,1);
  assert.equal(result.journey.created,1);
  assert.equal(result.journey.trial_rate,100);
  assert.equal(result.campaigns[0].cac,200);
  assert.equal(result.campaigns[0].roas,2);
  assert.equal(result.campaigns[0].cost_per_registration,null);
  assert.equal(result.cohorts[0].ended_unconverted,0);
  assert.equal(result.followup[0].state,'ending');
  sqlite.close();
  console.log('Growth SQL, cohort intersections, cost ratios, consent, and Meta deduplication contract passed.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
