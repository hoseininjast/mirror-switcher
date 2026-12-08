'use strict';
// The only network code in mirror-switcher. It sends one GET request per
// mirror to a small, well-known path and records status and latency.
const http = require('http');
const https = require('https');

const USER_AGENT = 'mirror-switcher (+https://github.com/hoseininjast/mirror-switcher)';

function request(url, { timeout, redirectsLeft }) {
  return new Promise((resolve) => {
    let u;
    try {
      u = new URL(url);
    } catch (err) {
      resolve({ ok: false, status: null, error: 'invalid URL' });
      return;
    }
    const lib = u.protocol === 'http:' ? http : https;
    const started = process.hrtime.bigint();
    let settled = false;
    const done = (r) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(r);
    };
    const req = lib.get(u, {
      headers: { 'user-agent': USER_AGENT, accept: '*/*' },
      agent: false,
    }, (res) => {
      const ms = Number(process.hrtime.bigint() - started) / 1e6;
      res.resume();
      req.destroy();
      const loc = res.headers.location;
      if (res.statusCode >= 300 && res.statusCode < 400 && loc && redirectsLeft > 0) {
        const next = new URL(loc, u).toString();
        request(next, { timeout, redirectsLeft: redirectsLeft - 1 }).then((r) =>
          done({ ...r, ms: r.ms == null ? null : ms + r.ms, redirectedTo: r.redirectedTo || next }));
        return;
      }
      done({ status: res.statusCode, ms });
    });
    const timer = setTimeout(() => {
      req.destroy();
      done({ status: null, ms: null, error: `timeout after ${timeout} ms` });
    }, timeout);
    req.on('error', (err) => done({ status: null, ms: null, error: err.code || err.message }));
  });
}

/**
 * Probe one mirror. `adapter.probe(mirror, ctx)` returns { path, okStatus }.
 */
async function probeMirror(mirror, adapter, ctx = {}) {
  const spec = adapter.probe(mirror, ctx);
  const url = new URL(spec.path, mirror.url).toString();
  const r = await request(url, { timeout: ctx.timeout || 5000, redirectsLeft: 3 });
  const ok = r.status != null && spec.okStatus.includes(r.status);
  return { mirror, url, ok, status: r.status, ms: r.ms, error: r.error || null };
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
  return out;
}

/** Working mirrors first, fastest first; failures after, in list order. */
function rank(results) {
  return results
    .map((r, i) => ({ r, i }))
    .sort((a, b) => {
      if (a.r.ok !== b.r.ok) return a.r.ok ? -1 : 1;
      if (a.r.ok) return a.r.ms - b.r.ms;
      return a.i - b.i;
    })
    .map((x) => x.r);
}

async function probeAll(mirrors, adapter, ctx = {}) {
  const probeOne = ctx.probeMirror || probeMirror;
  const results = await mapLimit(mirrors, ctx.concurrency || 6, (m) => probeOne(m, adapter, ctx));
  return rank(results);
}

module.exports = { request, probeMirror, probeAll, rank, mapLimit, USER_AGENT };
