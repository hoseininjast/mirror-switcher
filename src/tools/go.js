'use strict';
const path = require('path');
const { readLine, setLine } = require('./rc');

const GOPROXY_RE = /^\s*GOPROXY\s*=\s*(.*?)\s*$/;

/** The file `go env -w` writes: $GOENV or <os.UserConfigDir>/go/env. */
function goEnvPath(ctx) {
  const env = ctx.env;
  if (env.GOENV && env.GOENV !== 'off') return env.GOENV;
  let base;
  if (ctx.platform === 'win32') base = env.APPDATA || path.join(ctx.home, 'AppData', 'Roaming');
  else if (ctx.platform === 'darwin') base = path.join(ctx.home, 'Library', 'Application Support');
  else base = env.XDG_CONFIG_HOME || path.join(ctx.home, '.config');
  return path.join(base, 'go', 'env');
}

module.exports = {
  id: 'go',
  label: 'go',
  registry: 'go',
  bins: ['go'],
  platforms: ['linux', 'darwin', 'win32'],
  configFile: goEnvPath,
  readUrl(content) {
    const v = readLine(content, GOPROXY_RE);
    if (!v) return null;
    const first = v.split(/[,|]/)[0].trim();
    return first && first !== 'direct' && first !== 'off' ? first.replace(/\/*$/, '/') : null;
  },
  writeUrl(content, mirror) {
    // ",direct" lets go fall back to the origin for modules the mirror lacks.
    return setLine(content, GOPROXY_RE, mirror.official ? null : `GOPROXY=${mirror.url.replace(/\/+$/, '')},direct`);
  },
  envOverride: (ctx) => ctx.env.GOPROXY || null,
  envOverrideName: 'GOPROXY',
  probe: () => ({ path: 'github.com/google/uuid/@v/list', okStatus: [200] }),
  notes: ['If `go` reports checksum errors, see the GOSUMDB note in the README.'],
  goEnvPath,
};
