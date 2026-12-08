'use strict';
// Backups live in ~/.mirror-switcher (or $MIRROR_SWITCHER_HOME):
//   backups/<tool>/<timestamp>__<file name>   a copy taken before every change
//   state.json                                which backup is the *original* per tool
// `reset` restores the original, i.e. the config as it was before
// mirror-switcher first touched it.
const fs = require('fs');
const os = require('os');
const path = require('path');

function stateDir(ctx) {
  const env = ctx.env || process.env;
  return env.MIRROR_SWITCHER_HOME || path.join(ctx.home || os.homedir(), '.mirror-switcher');
}

function statePath(ctx) {
  return path.join(stateDir(ctx), 'state.json');
}

function loadState(ctx) {
  try {
    const s = JSON.parse(fs.readFileSync(statePath(ctx), 'utf8'));
    if (!s.originals) s.originals = {};
    return s;
  } catch (err) {
    if (err.code === 'ENOENT') return { originals: {} };
    throw new Error(`Cannot read ${statePath(ctx)}: ${err.message}`);
  }
}

function saveState(ctx, state) {
  const file = statePath(ctx);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(state, null, 2) + '\n');
}

function timestamp(now = new Date()) {
  return now.toISOString().replace(/[:.]/g, '-');
}

/**
 * Copy the current content of `file` (null = file does not exist) into the
 * backup folder. The first backup per tool is remembered as the original.
 * Returns { backupPath, isOriginal }.
 */
function backupFile(ctx, tool, file, content) {
  const dir = path.join(stateDir(ctx), 'backups', tool);
  fs.mkdirSync(dir, { recursive: true });
  const base = `${timestamp(ctx.now ? ctx.now() : new Date())}__${path.basename(file)}${content == null ? '.absent' : ''}`;
  let backupPath = path.join(dir, base);
  for (let n = 1; fs.existsSync(backupPath); n++) backupPath = path.join(dir, `${base}.${n}`);
  fs.writeFileSync(backupPath, content == null ? '' : content, { flag: 'wx' });
  const state = loadState(ctx);
  let isOriginal = false;
  if (!state.originals[tool]) {
    state.originals[tool] = {
      file,
      existed: content != null,
      backup: backupPath,
      createdAt: new Date().toISOString(),
    };
    saveState(ctx, state);
    isOriginal = true;
  }
  return { backupPath, isOriginal };
}

function getOriginal(ctx, tool) {
  return loadState(ctx).originals[tool] || null;
}

function forgetOriginal(ctx, tool) {
  const state = loadState(ctx);
  delete state.originals[tool];
  saveState(ctx, state);
}

/** Where to put a ready-to-copy file when the real target needs root. */
function stagedPath(ctx, tool, file) {
  return path.join(stateDir(ctx), 'staged', `${tool}__${path.basename(file)}`);
}

module.exports = { stateDir, loadState, saveState, backupFile, getOriginal, forgetOriginal, stagedPath, timestamp };
