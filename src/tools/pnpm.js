'use strict';
const path = require('path');
const { readLine, setLine } = require('./rc');
const { REGISTRY_RE, npmProbe } = require('./npm');

/** pnpm's own global rc file (what `pnpm config set --global` writes). */
function pnpmRcPath(ctx) {
  const env = ctx.env;
  if (env.XDG_CONFIG_HOME) return path.join(env.XDG_CONFIG_HOME, 'pnpm', 'rc');
  if (ctx.platform === 'win32') {
    return path.join(env.LOCALAPPDATA || path.join(ctx.home, 'AppData', 'Local'), 'pnpm', 'config', 'rc');
  }
  if (ctx.platform === 'darwin') return path.join(ctx.home, 'Library', 'Preferences', 'pnpm', 'rc');
  return path.join(ctx.home, '.config', 'pnpm', 'rc');
}

module.exports = {
  id: 'pnpm',
  label: 'pnpm',
  registry: 'npm',
  bins: ['pnpm'],
  platforms: ['linux', 'darwin', 'win32'],
  configFile: pnpmRcPath,
  readUrl: (content) => readLine(content, REGISTRY_RE),
  writeUrl(content, mirror) {
    return setLine(content, REGISTRY_RE, mirror.official ? null : `registry=${mirror.url}`);
  },
  envOverride: (ctx) => ctx.env.NPM_CONFIG_REGISTRY || ctx.env.npm_config_registry || null,
  envOverrideName: 'NPM_CONFIG_REGISTRY',
  probe: npmProbe,
  notes: ['pnpm also reads ~/.npmrc. If pnpm still uses another registry, run `mirror-switcher use npm` too.'],
};
