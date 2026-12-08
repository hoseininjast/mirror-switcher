'use strict';
const { detectTool } = require('../context');
const { mirrorsFor, findMirror } = require('../mirrors');
const { readConfig, applyChange } = require('../change');
const { UserError, requireTool, probeFor, currentSetting } = require('./shared');

async function pickMirror(adapter, ctx, name, cache) {
  const list = mirrorsFor(ctx.allMirrors, adapter, ctx);
  if (name) {
    const m = findMirror(list, name);
    if (!m) {
      throw new UserError(`No ${adapter.registry} mirror named "${name}". Available: ${list.map((x) => x.name).join(', ')}`);
    }
    return { mirror: m };
  }
  ctx.out(`  Probing ${list.length} ${adapter.registry} mirrors to find the fastest...`);
  const results = await probeFor(adapter, ctx, cache);
  const best = results.find((r) => r.ok);
  if (!best) {
    throw new UserError(`None of the ${adapter.registry} mirrors answered from this network. `
      + `Run \`mirror-switcher test ${adapter.id}\` to see the errors.`);
  }
  ctx.out(`  Fastest working mirror: ${ctx.colors.bold(best.mirror.name)} (${Math.round(best.ms)} ms)`);
  // Docker accepts several registry mirrors and falls back in order.
  let extra = [];
  if (adapter.maxMirrors > 1 && !best.mirror.official) {
    extra = results.filter((r) => r.ok && r !== best && !r.mirror.official)
      .slice(0, adapter.maxMirrors - 1).map((r) => r.mirror);
    if (extra.length) ctx.out(`  Fallbacks: ${extra.map((m) => m.name).join(', ')}`);
  }
  return { mirror: best.mirror, extra, probe: best };
}

/** Switch one tool. Returns the applyChange result plus the mirror used. */
async function useOne(ctx, adapter, mirrorName, cache) {
  const c = ctx.colors;
  ctx.out(c.bold(`\n${adapter.label}`));
  if (adapter.registry === 'apt' && !ctx.distro) {
    throw new UserError('apt: this does not look like Ubuntu or Debian (checked /etc/os-release).');
  }
  const det = detectTool(adapter, ctx);
  if (!det.installed) ctx.out(c.yellow(`  Warning: ${adapter.id} is ${det.reason}; writing its config anyway.`));
  const { mirror, extra = [] } = await pickMirror(adapter, ctx, mirrorName, cache);
  if (!mirror.verified && !mirror.official) {
    ctx.out(c.yellow(`  Note: "${mirror.name}" is not verified in mirrors.json yet. Please report whether it works.`));
  }

  const file = adapter.configFile(ctx);
  const { content, error } = readConfig(file);
  if (error) throw new UserError(error);
  // No config file and the official registry chosen: that is already the default.
  const after = content == null && mirror.official ? null : adapter.writeUrl(content, mirror, { ...ctx, file, extraMirrors: extra });
  const res = applyChange(ctx, adapter.id, file, content, after);
  if (res.status === 'unchanged') {
    ctx.out(`  Already using ${mirror.name} (${file}). Nothing to do.`);
  } else if (res.status !== 'dry-run' && adapter.afterChange) {
    const cmds = adapter.afterChange(ctx);
    ctx.out(c.yellow('  Then apply it:'));
    for (const cmd of cmds) ctx.out(`    ${c.cyan(cmd)}`);
  }
  for (const note of adapter.notes || []) ctx.out(c.dim(`  ${note}`));
  const cur = currentSetting(adapter, ctx);
  if (cur.envOverride) {
    ctx.out(c.yellow(`  Note: ${cur.envOverride.name} is set in your environment and overrides this file.`));
  }
  return { ...res, tool: adapter.id, mirror: mirror.name };
}

async function use(ctx, toolId, mirrorName) {
  if (!toolId) throw new UserError('Usage: mirror-switcher use <tool> [mirror-name]');
  const adapter = requireTool(toolId);
  await useOne(ctx, adapter, mirrorName, new Map());
  return 0;
}

module.exports = use;
module.exports.useOne = useOne;
