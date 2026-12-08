'use strict';
const { TOOLS } = require('../tools');
const { detectTool } = require('../context');
const { table } = require('../output');
const { currentSetting } = require('./shared');

async function status(ctx) {
  const c = ctx.colors;
  const rows = [];
  const report = [];
  const warnings = [];
  for (const adapter of TOOLS) {
    const det = detectTool(adapter, ctx);
    if (!det.installed) {
      report.push({ tool: adapter.id, installed: false, reason: det.reason });
      rows.push([adapter.label, c.dim('no'), c.dim(det.reason), '', '']);
      continue;
    }
    const cur = currentSetting(adapter, ctx);
    report.push({ tool: adapter.id, installed: true, ...cur });
    let registry;
    if (cur.error) registry = c.red(cur.error);
    else if (cur.isDefault) registry = c.dim(`default (${cur.defaultUrl || 'built-in'})`);
    else registry = cur.url;
    rows.push([adapter.label, c.green('yes'), cur.file, registry, cur.name || (cur.isDefault ? '' : c.yellow('custom'))]);
    if (cur.envOverride) {
      warnings.push(`${adapter.id}: environment variable ${cur.envOverride.name}=${cur.envOverride.url} overrides the config file.`);
    }
  }
  if (ctx.json) {
    ctx.out(JSON.stringify(report, null, 2));
    return 0;
  }
  ctx.out(table(['Tool', 'Installed', 'Config file', 'Current registry', 'Mirror'], rows));
  if (ctx.platform === 'linux' && !ctx.distro) {
    ctx.out(c.dim('\napt: this does not look like Ubuntu or Debian, so apt is skipped.'));
  }
  for (const w of warnings) ctx.out(c.yellow(`\nNote: ${w}`));
  return 0;
}

module.exports = status;
