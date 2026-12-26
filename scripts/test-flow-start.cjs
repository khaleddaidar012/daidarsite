const assert = require('node:assert/strict')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const source = require('node:fs').readFileSync('src/components/hub/FlowStart.tsx', 'utf8')
const component = {}
new Function('require','exports',ts.transpileModule(source, {
  fileName: 'FlowStart.tsx',
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 }
}).outputText)(require, component)

const active = { status:'active', starts_at:1, expires_at:101 }
const expired = { ...active, expires_at:100 }
const pending = { status:'under_review', orderNumber:'ABC-42' }
const release = { id:'file-1', version:'1.2' }
for (const ar of [true,false]) {
  for (const [plans, order, file, action, label] of [
    [[], undefined, undefined, 'start', ar?'/ar/hub/subscriptions':'/en/hub/subscriptions'],
    [[expired], pending, release, 'track', 'ABC-42'],
    [[active], undefined, release, 'download', '/api/hub/download/file-1'],
    [[{ ...active, status:'awaiting_activation', starts_at:null, expires_at:null }], undefined, undefined, 'waiting', 'wa.me'],
    [[expired], undefined, release, 'renew', 'D_hub'],
    [[{ ...active, status:'suspended' }], undefined, release, 'support', 'wa.me'],
    [[{ ...active, starts_at:101 }], undefined, release, 'support', 'wa.me']
  ]) {
    assert.equal(component.flowAction(plans,order,!!file,100),action)
    const html = renderToStaticMarkup(React.createElement(component.default, {
      ar, plans, pending:order, release:file, now:100, open:()=>{}
    }))
    assert.ok(html.includes(label), action)
    assert.equal(html.includes('/api/hub/download/'), action === 'download')
    assert.equal(html.match(/<(button|a) /g)?.length,1)
  }
}
console.log('14 Flow start cases passed')
