'use strict';
// The single place that touches config files. Every change:
//   1. names the file and shows the lines that change,
//   2. stops there under --dry-run,
//   3. backs up the current content,
//   4. writes the file, or, if it needs root, stages a copy and prints the
//      exact sudo commands instead of failing.
const fs = require('fs');
const path = require('path');
const { readFileOrNull, canWrite, writeFileAtomic, shQuote } = require('./fsutil');
const { diffLines } = require('./output');
const backup = require('./backup');

function readConfig(file) {
  try {
    return { content: readFileOrNull(file) };
  } catch (err) {
    if (err.code === 'EACCES' || err.code === 'EPERM') {
      return { error: `Cannot read ${file} (permission denied). Run with sudo or make it readable.` };
    }
    throw err;
  }
}

/**
 * @param after  new content, or null to delete the file
 * @returns { status: 'unchanged'|'dry-run'|'written'|'staged', file, backupPath?, commands? }
 */
function applyChange(ctx, tool, file, before, after) {
  const c = ctx.colors;
  if (before === after || (before == null && after == null)) {
    return { status: 'unchanged', file };
  }
  ctx.out(`  File: ${c.bold(file)}${before == null ? ' (will be created)' : ''}${after == null ? ' (will be deleted)' : ''}`);
  for (const l of diffLines(before, after)) {
    ctx.out('    ' + (l.startsWith('+') ? c.green(l) : c.red(l)));
  }
  if (ctx.dryRun) {
    ctx.out(c.yellow('  Dry run: nothing was written.'));
    return { status: 'dry-run', file };
  }

  const { backupPath, isOriginal } = backup.backupFile(ctx, tool, file, before);
  ctx.out(`  Backup: ${backupPath}${isOriginal ? ' (original, used by `reset`)' : ''}`);

  if (ctx.isRoot || (ctx.canWrite || canWrite)(file)) {
    if (after == null) fs.rmSync(file, { force: true });
    else writeFileAtomic(file, after);
    ctx.out(c.green(`  ${after == null ? 'Deleted' : 'Updated'} ${file}`));
    return { status: 'written', file, backupPath };
  }

  const commands = [];
  if (after == null) {
    commands.push(`sudo rm -f ${shQuote(file)}`);
  } else {
    const staged = backup.stagedPath(ctx, tool, file);
    writeFileAtomic(staged, after);
    if (!fs.existsSync(path.dirname(file))) commands.push(`sudo mkdir -p ${shQuote(path.dirname(file))}`);
    commands.push(`sudo cp ${shQuote(staged)} ${shQuote(file)}`);
    ctx.out(`  ${file} needs root. The new version is ready at:`);
    ctx.out(`    ${staged}`);
  }
  ctx.out(c.yellow('  Run this to apply it:'));
  for (const cmd of commands) ctx.out(`    ${c.cyan(cmd)}`);
  return { status: 'staged', file, backupPath, commands };
}

module.exports = { readConfig, applyChange };
