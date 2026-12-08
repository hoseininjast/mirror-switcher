'use strict';
const path = require('path');
const { execFileSync } = require('child_process');
const { readLine, setLine } = require('./rc');
const { npmProbe } = require('./npm');

const CLASSIC_RE = /^\s*registry\s+(.*?)\s*$/;
const BERRY_RE = /^\s*npmRegistryServer\s*:\s*(.*?)\s*$/;

/** Yarn 1 ("classic") and Yarn 2+ ("berry") keep the registry in different files. */
function yarnMajor(ctx) {
  if (ctx.yarnMajor != null) return ctx.yarnMajor;
  try {
    const v = execFileSync('yarn', ['--version'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      shell: ctx.platform === 'win32',
      timeout: 10000,
      cwd: ctx.home,
    }).trim();
    ctx.yarnMajor = parseInt(v, 10) || 1;
  } catch {
    ctx.yarnMajor = 1;
  }
  return ctx.yarnMajor;
}

const isBerry = (ctx) => yarnMajor(ctx) >= 2;

module.exports = {
  id: 'yarn',
  label: 'yarn',
  registry: 'npm',
  bins: ['yarn'],
  platforms: ['linux', 'darwin', 'win32'],
  configFile: (ctx) => path.join(ctx.home, isBerry(ctx) ? '.yarnrc.yml' : '.yarnrc'),
  readUrl: (content, ctx) => readLine(content, isBerry(ctx) ? BERRY_RE : CLASSIC_RE),
  writeUrl(content, mirror, ctx) {
    if (isBerry(ctx)) {
      return setLine(content, BERRY_RE, mirror.official ? null : `npmRegistryServer: "${mirror.url}"`);
    }
    return setLine(content, CLASSIC_RE, mirror.official ? null : `registry "${mirror.url}"`);
  },
  envOverride: (ctx) => ctx.env.YARN_NPM_REGISTRY_SERVER || ctx.env.YARN_REGISTRY || null,
  envOverrideName: 'YARN_NPM_REGISTRY_SERVER / YARN_REGISTRY',
  probe: npmProbe,
};
