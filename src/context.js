'use strict';
const os = require('os');
const { loadMirrors, DEFAULT_FILE } = require('./mirrors');
const { detectDistro, findBinary } = require('./detect');
const { makeColors } = require('./output');

function createContext(opts = {}) {
  const env = opts.env || process.env;
  const platform = opts.platform || process.platform;
  const root = opts.root || env.MIRROR_SWITCHER_ROOT || '/';
  const distroInfo = platform === 'linux' ? detectDistro(root) : { distro: null, codename: null };
  const stdout = opts.stdout || process.stdout;
  const stderr = opts.stderr || process.stderr;
  const ctx = {
    env,
    platform,
    root,
    home: opts.home || env.HOME || env.USERPROFILE || os.homedir(),
    distro: distroInfo.distro,
    codename: distroInfo.codename,
    dryRun: Boolean(opts.dryRun),
    json: Boolean(opts.json),
    timeout: opts.timeout || 5000,
    isRoot: opts.isRoot != null ? opts.isRoot : typeof process.getuid === 'function' && process.getuid() === 0,
    canWrite: opts.canWrite,
    allMirrors: opts.mirrors || loadMirrors(opts.mirrorsFile || DEFAULT_FILE),
    colors: makeColors(stdout, env),
    out: (s = '') => stdout.write(s + '\n'),
    err: (s = '') => stderr.write(s + '\n'),
    probeMirror: opts.probeMirror,
    findBinary: opts.findBinary || ((name) => findBinary(name, env, platform)),
    now: opts.now,
  };
  if (opts.yarnMajor != null) ctx.yarnMajor = opts.yarnMajor;
  return ctx;
}

/** Is the tool installed and usable on this system? */
function detectTool(adapter, ctx) {
  if (!adapter.platforms.includes(ctx.platform)) {
    return { installed: false, reason: `not supported on ${ctx.platform}` };
  }
  if (adapter.isAvailable && !adapter.isAvailable(ctx)) {
    return { installed: false, reason: 'not an Ubuntu/Debian system' };
  }
  if (adapter.requireDetect && !adapter.detect(ctx)) {
    return { installed: false, reason: `not an ${adapter.id} system` };
  }
  for (const bin of adapter.bins) {
    const p = ctx.findBinary(bin);
    if (p) return { installed: true, bin: p };
  }
  if (!adapter.requireDetect && adapter.detect && adapter.detect(ctx)) return { installed: true };
  return { installed: false, reason: 'not found on PATH' };
}

module.exports = { createContext, detectTool };
