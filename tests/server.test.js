const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { createServer } = require('../server');

async function fixture(t) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'wt2-travel-'));
  const file = path.join(dir, 'history.json');
  const server = createServer({ historyFile: file, log() {} });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await fs.rm(dir, { recursive: true, force: true });
  });
  return { file, base: 'http://127.0.0.1:' + server.address().port };
}
const example = 'price=1000000&downPayment=20&annualRate=0&years=10';
const form = body => ({ method: 'POST', body: new URLSearchParams(body) });

test('form, stylesheet, about, status codes and Allow header', async t => {
  const { base } = await fixture(t);
  for (const [route, type] of [['/', 'text/html'], ['/style.css', 'text/css'], ['/about', 'text/html']]) {
    const res = await fetch(base + route);
    assert.equal(res.status, 200);
    assert.ok(res.headers.get('content-type').startsWith(type));
  }
  for (const [route, type] of [['/missing','text/html'], ['/api/missing','application/json']]) {
    const res = await fetch(base + route);
    assert.equal(res.status, 404);
    assert.ok(res.headers.get('content-type').startsWith(type));
  }
  const wrong = await fetch(base + '/api/history', { method: 'POST' });
  assert.equal(wrong.status, 405);
  assert.equal(wrong.headers.get('allow'), 'GET, DELETE');
});

test('invalid form preserves values and API reports every invalid field', async t => {
  const { base } = await fixture(t);
  const invalid = example.replace('years=10', 'years=0').replace('annualRate=0', 'annualRate=');
  const json = await fetch(base + '/api/calculate?' + invalid);
  assert.equal(json.status, 400);
  const error = await json.json();
  assert.equal(error.error, 'ValidationError');
  assert.deepEqual(Object.keys(error.details).sort(), ['annualRate','years']);
  const res = await fetch(base + '/calculate', form(invalid));
  assert.equal(res.status, 400);
  const html = await res.text();
  assert.match(html, /value="1000000"/);
  assert.match(html, /years-error/);
  assert.match(html, /annualRate-error/);
});

test('concurrent API and form calculations survive reload and clear correctly', async t => {
  const { base, file } = await fixture(t);
  const results = await Promise.all(Array.from({ length: 12 }, () => fetch(base + '/api/calculate?' + example)));
  for (const res of results) {
    assert.equal(res.status, 200);
    assert.equal((await res.json()).result.loanAmount, 800000);
  }
  const html = await fetch(base + '/calculate', form(example));
  assert.equal(html.status, 200);
  assert.match(await html.text(), /800,000 KZT/);
  const all = await (await fetch(base + '/api/history')).json();
  assert.equal(all.length, 13);
  assert.equal(new Set(all.map(row => row.id)).size, 13);
  const saved = JSON.parse(await fs.readFile(file, 'utf8'));
  assert.deepEqual(all, saved.reverse());
  const three = await (await fetch(base + '/api/history?limit=3')).json();
  assert.deepEqual(three, all.slice(0,3));
  for (const value of ['0','101','abc','1.1','']) {
    assert.equal((await fetch(base + '/api/history?limit=' + value)).status, 400);
  }
  assert.equal((await fetch(base + '/history')).status, 200);
  const cleared = await fetch(base + '/api/history', { method: 'DELETE' });
  assert.equal(cleared.status, 204);
  assert.equal(await cleared.text(), '');
  assert.deepEqual(JSON.parse(await fs.readFile(file, 'utf8')), []);
});

test('large known-length and streamed request bodies receive 413', async t => {
  const { base } = await fixture(t);
  const res = await fetch(base + '/calculate', form('distance=' + '9'.repeat(11000)));
  assert.equal(res.status, 413);
  const status = await new Promise((resolve, reject) => {
    const req = http.request(base + '/calculate', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    }, reply => { reply.resume(); resolve(reply.statusCode); });
    req.on('error', reject);
    req.write('distance=' + '9'.repeat(6000));
    req.end('9'.repeat(5000));
  });
  assert.equal(status, 413);
});

test('corrupt history gives generic 500 and preserves the file', async t => {
  const { base, file } = await fixture(t);
  await fs.writeFile(file, '{broken');
  const res = await fetch(base + '/api/calculate?' + example);
  assert.equal(res.status, 500);
  assert.deepEqual(await res.json(), { error: 'Internal server error' });
  assert.equal(await fs.readFile(file, 'utf8'), '{broken');
});
