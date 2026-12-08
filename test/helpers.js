'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadMirrors } = require('../src/mirrors');
const { run } = require('../src/cli');

function tmpdir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'mirror-switcher-test-'));
}

function sink() {
  let buf = '';
  return { write: (s) => { buf += s; return true; }, get text() { return buf; }, isTTY: false };
}

/**
 * Run the CLI against a throwaway HOME / root. `installed` lists which tool
 * binaries "exist"; `working` maps mirror name -> latency for the fake probe.
 */
async function cli(argv, opts = {}) {
  const home = opts.home || tmpdir();
  const root = opts.root || tmpdir();
  const stdout = sink();
  const stderr = sink();
  const installed = new Set(opts.installed || ['npm', 'pip', 'composer', 'yarn', 'pnpm', 'docker']);
  const working = opts.working || { liara: 40, runflare: 20 };
  const probed = [];
  const code = await run(argv, {
    stdout,
    stderr,
    context: {
      home,
      root,
      platform: opts.platform || 'linux',
      env: { PATH: '/nonexistent', MIRROR_SWITCHER_HOME: path.join(home, '.ms'), ...(opts.env || {}) },
      stdout,
      stderr,
      isRoot: opts.isRoot ?? false,
      canWrite: opts.canWrite,
      yarnMajor: opts.yarnMajor ?? 1,
      findBinary: (name) => (installed.has(name) ? `/usr/bin/${name}` : null),
      probeMirror: async (mirror) => {
        probed.push(mirror.name);
        const ms = working[mirror.name];
        return ms == null
          ? { mirror, url: mirror.url, ok: false, status: null, ms: null, error: 'ENOTFOUND' }
          : { mirror, url: mirror.url, ok: true, status: 200, ms, error: null };
      },
    },
  });
  return { code, out: stdout.text, err: stderr.text, home, root, probed, stateDir: path.join(home, '.ms') };
}

const mirrors = loadMirrors();
const mirror = (tool, name) => mirrors.find((m) => m.tool === tool && m.name === name);

module.exports = { tmpdir, sink, cli, mirrors, mirror };
