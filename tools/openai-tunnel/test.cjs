const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const pac = fs.readFileSync(path.join(__dirname, 'filter.pac'), 'utf8');
const route = vm.runInNewContext(pac + '\nFindProxyForURL');
for (const host of ['chatgpt.com', 'API.OpenAI.com.', 'cdn.oaistatic.com', 'files.oaiusercontent.com']) {
  assert.equal(route('https://' + host, host), 'SOCKS5 127.0.0.1:40000; PROXY 127.0.0.1:40000');
}
for (const host of ['localhost', '127.0.0.1', 'github.com', 'notopenai.com', 'chatgpt.com.example.org', 'openai.org']) {
  assert.equal(route('https://' + host + '/chatgpt.com', host), 'DIRECT');
}
console.log('PAC routing checks passed');
