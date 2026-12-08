'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const { request, probeMirror, probeAll, rank } = require('../src/probe');
const npm = require('../src/tools/npm');
const docker = require('../src/tools/docker');

function server(handler) {
  return new Promise((resolve) => {
    const s = http.createServer(handler);
    s.listen(0, '127.0.0.1', () => resolve({ s, base: `http://127.0.0.1:${s.address().port}` }));
  });
}

test('probe: OK on the expected status and records latency', async (t) => {
  const seen = [];
  const { s, base } = await server((req, res) => {
    seen.push(req.url);
    res.statusCode = req.url === '/npm/is-number' ? 200 : 404;
    res.end('{}');
  });
  t.after(() => s.close());
  const r = await probeMirror({ name: 'local', url: `${base}/npm/` }, npm, { timeout: 2000 });
  assert.equal(r.ok, true);
  assert.equal(r.status, 200);
  assert.ok(r.ms >= 0);
  assert.deepEqual(seen, ['/npm/is-number']);
  const bad = await probeMirror({ name: 'local', url: `${base}/nothing/` }, npm, { timeout: 2000 });
  assert.equal(bad.ok, false);
  assert.equal(bad.status, 404);
});

test('probe: docker treats 401 on /v2/ as working', async (t) => {
  const { s, base } = await server((req, res) => { res.statusCode = 401; res.end(); });
  t.after(() => s.close());
  const r = await probeMirror({ name: 'reg', url: `${base}/` }, docker, { timeout: 2000 });
  assert.equal(r.ok, true);
});

test('probe: follows redirects', async (t) => {
  const { s, base } = await server((req, res) => {
    if (req.url === '/a') { res.writeHead(302, { location: '/b' }); res.end(); return; }
    res.statusCode = 200; res.end();
  });
  t.after(() => s.close());
  const r = await request(`${base}/a`, { timeout: 2000, redirectsLeft: 3 });
  assert.equal(r.status, 200);
  assert.equal(r.redirectedTo, `${base}/b`);
});

test('probe: times out on a server that never answers', async (t) => {
  const { s, base } = await server(() => { /* never respond */ });
  t.after(() => { s.closeAllConnections(); s.close(); });
  const r = await request(`${base}/`, { timeout: 150, redirectsLeft: 0 });
  assert.equal(r.status, null);
  assert.match(r.error, /timeout/);
});

test('probe: connection refused is reported, not thrown', async () => {
  const r = await request('http://127.0.0.1:1/', { timeout: 1000, redirectsLeft: 0 });
  assert.equal(r.status, null);
  assert.ok(r.error);
});

test('rank: working first by latency, failures keep list order', () => {
  const m = (name) => ({ name });
  const ranked = rank([
    { mirror: m('a'), ok: false }, { mirror: m('b'), ok: true, ms: 50 },
    { mirror: m('c'), ok: true, ms: 10 }, { mirror: m('d'), ok: false },
  ]);
  assert.deepEqual(ranked.map((r) => r.mirror.name), ['c', 'b', 'a', 'd']);
});

test('probeAll: uses an injected prober and ranks', async () => {
  const list = [{ name: 'x' }, { name: 'y' }];
  const res = await probeAll(list, npm, {
    probeMirror: async (mirror) => ({ mirror, ok: true, ms: mirror.name === 'x' ? 30 : 5 }),
  });
  assert.deepEqual(res.map((r) => r.mirror.name), ['y', 'x']);
});
