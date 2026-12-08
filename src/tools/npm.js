'use strict';
const path = require('path');
const { readLine, setLine } = require('./rc');

const REGISTRY_RE = /^\s*registry\s*=\s*(.*?)\s*$/;

function npmrcPath(ctx) {
  const env = ctx.env;
  return env.NPM_CONFIG_USERCONFIG || env.npm_config_userconfig || path.join(ctx.home, '.npmrc');
}

const npmProbe = () => ({ path: 'is-number', okStatus: [200] });

module.exports = {
  id: 'npm',
  label: 'npm',
  registry: 'npm',
  bins: ['npm'],
  platforms: ['linux', 'darwin', 'win32'],
  configFile: npmrcPath,
  readUrl: (content) => readLine(content, REGISTRY_RE),
  writeUrl(content, mirror) {
    return setLine(content, REGISTRY_RE, mirror.official ? null : `registry=${mirror.url}`);
  },
  envOverride: (ctx) => ctx.env.NPM_CONFIG_REGISTRY || ctx.env.npm_config_registry || null,
  envOverrideName: 'NPM_CONFIG_REGISTRY',
  probe: npmProbe,
  REGISTRY_RE,
  npmrcPath,
  npmProbe,
};
