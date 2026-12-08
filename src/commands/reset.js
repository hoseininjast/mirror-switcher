'use strict';
const fs = require('fs');
const { TOOLS } = require('../tools');
const backup = require('../backup');
const { readConfig, applyChange } = require('../change');
const { UserError, requireTool } = require('./shared');

function resetOne(ctx, toolId) {
  const c = ctx.colors;
  ctx.out(c.bold(`\n${toolId}`));
  const orig = backup.getOriginal(ctx, toolId);
  if (!orig) {
    ctx.out('  No backup found: mirror-switcher has not changed this tool. Nothing to do.');
    return 'none';
  }
  let original = null;
  if (orig.existed) {
    try {
      original = fs.readFileSync(orig.backup, 'utf8');
    } catch (err) {
      throw new UserError(`Backup ${orig.backup} is missing (${err.message}); cannot reset ${toolId}.`);
    }
  }
  const { content, error } = readConfig(orig.file);
  if (error) throw new UserError(error);
  const adapter = requireTool(toolId);
  ctx.out(`  Restoring the original from ${orig.backup}`);
  // Tools that own only a block of a shared file (shell profiles) put back
  // just that block, keeping everything else you changed since.
  const target = adapter.restore ? adapter.restore(content, original, { ...ctx, file: orig.file }) : original;
  const res = applyChange(ctx, toolId, orig.file, content, target);
  if (res.status === 'unchanged' || res.status === 'written') {
    backup.forgetOriginal(ctx, toolId);
    if (res.status === 'unchanged') ctx.out(`  ${orig.file} already matches the original.`);
  } else if (res.status === 'staged') {
    ctx.out(c.dim('  After running the command, run `mirror-switcher reset` again to clear the saved backup.'));
  }
  if ((res.status === 'written' || res.status === 'staged') && adapter.afterChange) {
    ctx.out(c.yellow('  Then apply it:'));
    for (const cmd of adapter.afterChange(ctx)) ctx.out(`    ${c.cyan(cmd)}`);
  }
  return res.status;
}

async function reset(ctx, toolId) {
  let ids;
  if (toolId) {
    ids = [requireTool(toolId).id];
  } else {
    const state = backup.loadState(ctx);
    ids = TOOLS.map((t) => t.id).filter((id) => state.originals[id]);
    if (!ids.length) {
      ctx.out('Nothing to reset: mirror-switcher has not changed any config yet.');
      return 0;
    }
  }
  for (const id of ids) resetOne(ctx, id);
  return 0;
}

module.exports = reset;
