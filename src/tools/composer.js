'use strict';
const fs = require('fs');
const path = require('path');

function composerHome(ctx) {
  const env = ctx.env;
  if (env.COMPOSER_HOME) return env.COMPOSER_HOME;
  if (ctx.platform === 'win32') {
    return path.join(env.APPDATA || path.join(ctx.home, 'AppData', 'Roaming'), 'Composer');
  }
  const classic = path.join(ctx.home, '.composer');
  if (fs.existsSync(classic)) return classic;
  // Composer switches to XDG paths on Linux when any XDG_* variable is set.
  if (ctx.platform === 'linux' && Object.keys(env).some((k) => k.startsWith('XDG_'))) {
    return path.join(env.XDG_CONFIG_HOME || path.join(ctx.home, '.config'), 'composer');
  }
  return classic;
}

function parse(content, file) {
  if (!content || !content.trim()) return {};
  try {
    return JSON.parse(content);
  } catch (err) {
    throw new Error(`${file || 'composer config.json'} is not valid JSON (${err.message}); fix it first`);
  }
}

function packagistEntry(json) {
  const repos = json.repositories;
  if (!repos || Array.isArray(repos)) return null;
  return repos.packagist || repos['packagist.org'] || null;
}

module.exports = {
  id: 'composer',
  label: 'composer',
  registry: 'composer',
  bins: ['composer', 'composer.phar'],
  platforms: ['linux', 'darwin', 'win32'],
  configFile: (ctx) => path.join(composerHome(ctx), 'config.json'),
  readUrl(content) {
    const entry = packagistEntry(parse(content));
    return entry && typeof entry === 'object' ? entry.url || null : null;
  },
  writeUrl(content, mirror, ctx) {
    const json = parse(content, ctx && ctx.file);
    if (Array.isArray(json.repositories)) {
      throw new Error('Your global composer config.json lists "repositories" as an array. '
        + 'mirror-switcher only edits the object form; change it by hand or run '
        + `\`composer config -g repos.packagist composer ${mirror.url}\``);
    }
    const repos = { ...(json.repositories || {}) };
    delete repos['packagist.org'];
    delete repos.packagist;
    if (!mirror.official) repos.packagist = { type: 'composer', url: mirror.url };
    if (Object.keys(repos).length) json.repositories = repos;
    else delete json.repositories;
    if (!Object.keys(json).length) return '{}\n';
    return JSON.stringify(json, null, 4) + '\n';
  },
  probe: () => ({ path: 'packages.json', okStatus: [200] }),
  composerHome,
};
