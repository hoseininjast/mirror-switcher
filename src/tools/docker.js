'use strict';
const path = require('path');

function daemonJsonPath(ctx) {
  // Docker Desktop (macOS/Windows) reads the daemon config from ~/.docker.
  if (ctx.platform === 'darwin' || ctx.platform === 'win32') {
    return path.join(ctx.home, '.docker', 'daemon.json');
  }
  return path.join(ctx.root || '/', 'etc', 'docker', 'daemon.json');
}

function parse(content, file) {
  if (!content || !content.trim()) return {};
  try {
    return JSON.parse(content);
  } catch (err) {
    throw new Error(`${file || 'daemon.json'} is not valid JSON (${err.message}); fix it first`);
  }
}

module.exports = {
  id: 'docker',
  label: 'docker',
  registry: 'docker',
  bins: ['docker', 'dockerd'],
  platforms: ['linux', 'darwin', 'win32'],
  configFile: daemonJsonPath,
  readUrl(content) {
    const list = parse(content)['registry-mirrors'];
    return Array.isArray(list) && list.length ? list[0] : null;
  },
  writeUrl(content, mirror, ctx) {
    const json = parse(content, ctx && ctx.file);
    if (mirror.official) delete json['registry-mirrors'];
    else json['registry-mirrors'] = [mirror, ...((ctx && ctx.extraMirrors) || [])].map((m) => m.url.replace(/\/+$/, ''));
    return JSON.stringify(json, null, 2) + '\n';
  },
  // A registry answers /v2/ with 200, or 401 when it wants a token first.
  probe: () => ({ path: 'v2/', okStatus: [200, 401] }),
  // `use docker` without a name keeps the 3 fastest as fallbacks.
  maxMirrors: 3,
  afterChange(ctx) {
    if (ctx.platform === 'linux') return ['sudo systemctl restart docker'];
    return ['Restart Docker Desktop to apply the change.'];
  },
};
