const fs = require('node:fs'), path = require('node:path'), ts = require('typescript');
const { DatabaseSync } = require('node:sqlite');
const cache = new Map();
function load(file) {
  file = path.resolve(file);
  if (cache.has(file)) return cache.get(file).exports;
  const m = { exports: {} }; cache.set(file, m);
  const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function('require', 'module', 'exports', compiled)(n => n.startsWith('.') ? load(path.resolve(path.dirname(file), n) + '.ts') : require(n), m, m.exports);
  return m.exports;
}
function fixture() {
  const sqlite = new DatabaseSync(':memory:'); sqlite.exec('PRAGMA foreign_keys=ON');
  for (const file of fs.readdirSync('matjari/migrations').filter(f => /^\d+.*\.sql$/.test(f)).sort()) sqlite.exec(fs.readFileSync('matjari/migrations/' + file, 'utf8'));
  const DB = {
    failBatchAt: -1,
    prepare(sql) { let args = []; const run = () => sqlite.prepare(sql).run(...args); return {
      bind(...values) { args = values; return this; }, rawRun: run,
      async first() { return sqlite.prepare(sql).get(...args) || null; },
      async all() { return { results: sqlite.prepare(sql).all(...args) }; }, async run() { return run(); }
    }; },
    async batch(statements) {
      sqlite.exec('BEGIN');
      try { const results = statements.map((s, i) => { if (this.failBatchAt === i) throw Error('Injected failure'); return s.rawRun(); }); sqlite.exec('COMMIT'); return results; }
      catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    }
  };
  sqlite.exec(`
    INSERT INTO stores(id,name,activity_type) VALUES('a','A','shop'),('b','B','shop');
    INSERT INTO users(id,username,password,role,store_id) VALUES('ua','owner-a','test-hash','merchant','a'),('ub','owner-b','test-hash','merchant','b'),('admin','admin','test-hash','super_admin',NULL);
    INSERT INTO subscriptions(id,store_id,status,start_date,end_date,price) VALUES('suba','a','active',date('now','-1 day'),date('now','+1 month'),200),('subb','b','active',date('now','-1 day'),date('now','+1 month'),200);
  `);
  const actor = id => sqlite.prepare('SELECT * FROM users WHERE id=?').get(id);
  return { sqlite, DB, actor };
}
async function apiClient(DB, user) {
  const { newSession } = load('matjari/lib/auth.ts');
  const cookie = user ? (await newSession(DB, user)).split(';')[0] : '';
  const { onRequest } = load('matjari/functions/api/[[route]].ts');
  return (route, method = 'GET', body, extra = {}) => onRequest({ env: { DB, ...extra.env }, request: new Request('https://test.example/api/' + route, {
    method, headers: { Cookie: cookie, Origin: extra.origin || 'https://test.example', 'Content-Type': 'application/json', ...extra.headers },
    body: body === undefined ? undefined : JSON.stringify(body)
  }) });
}
module.exports = { load, fixture, apiClient };
