'use strict';
const { TOOLS } = require('../tools');
const { table } = require('../output');
const { requireTool, probeFor } = require('./shared');

function formatResults(results, ctx) {
  const c = ctx.colors;
  return table(
    ['#', 'Mirror', 'Result', 'HTTP', 'Latency', 'Listed as', 'URL'],
    results.map((r, i) => [
      String(i + 1),
      r.mirror.name + (r.mirror.official ? c.dim(' (official)') : ''),
      r.ok ? c.green('OK') : c.red(r.error ? `FAIL: ${r.error}` : 'FAIL'),
      r.status == null ? '-' : String(r.status),
      r.ms == null ? '-' : `${Math.round(r.ms)} ms`,
      r.mirror.verified ? `verified ${r.mirror.lastVerified}` : c.dim('unverified'),
      r.mirror.url,
    ]),
  );
}

async function test(ctx, toolId) {
  const c = ctx.colors;
  let adapters;
  if (toolId) {
    adapters = [requireTool(toolId)];
  } else {
    // One adapter per registry: yarn and pnpm share npm's list.
    const seen = new Set();
    adapters = TOOLS.filter((t) => {
      if (seen.has(t.registry)) return false;
      seen.add(t.registry);
      return true;
    });
  }
  const json = {};
  let anyOk = false;
  for (const adapter of adapters) {
    const label = adapter.registry === adapter.id ? adapter.id : `${adapter.id} (uses the ${adapter.registry} list)`;
    const scope = adapter.registry === 'apt' && ctx.distro ? ` for ${ctx.distro}` : '';
    if (!ctx.json) ctx.out(c.bold(`\n${label}${scope}: probing mirrors (timeout ${ctx.timeout} ms)...`));
    const results = await probeFor(adapter, ctx);
    anyOk = anyOk || results.some((r) => r.ok);
    if (ctx.json) {
      json[adapter.id] = results.map((r) => ({
        name: r.mirror.name, url: r.mirror.url, probe: r.url, ok: r.ok, status: r.status,
        latencyMs: r.ms == null ? null : Math.round(r.ms), error: r.error,
      }));
    } else if (!results.length) {
      ctx.out('  No mirrors listed.');
    } else {
      ctx.out(formatResults(results, ctx));
    }
  }
  if (ctx.json) ctx.out(JSON.stringify(json, null, 2));
  return anyOk ? 0 : 1;
}

module.exports = test;
module.exports.formatResults = formatResults;
