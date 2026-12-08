'use strict';
const { table } = require('../output');
const { detectedTools } = require('./shared');
const { useOne } = require('./use');

async function auto(ctx) {
  const c = ctx.colors;
  const tools = detectedTools(ctx);
  if (!tools.length) {
    ctx.out('No supported tools found on PATH (npm, yarn, pnpm, pip, composer, docker, apt).');
    return 1;
  }
  ctx.out(`Detected: ${tools.map((t) => t.id).join(', ')}`);
  const cache = new Map();
  const summary = [];
  let failed = 0;
  for (const adapter of tools) {
    try {
      const r = await useOne(ctx, adapter, null, cache);
      summary.push([adapter.id, r.mirror, r.status === 'staged' ? c.yellow('needs sudo (see above)') : r.status]);
    } catch (err) {
      failed++;
      ctx.out(c.red(`  ${err.message}`));
      summary.push([adapter.id, '-', c.red('failed')]);
    }
  }
  ctx.out(c.bold('\nSummary'));
  ctx.out(table(['Tool', 'Mirror', 'Result'], summary));
  return failed ? 1 : 0;
}

module.exports = auto;
