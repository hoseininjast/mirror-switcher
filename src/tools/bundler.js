'use strict';
const path = require('path');
const { readLine, setLine } = require('./rc');

const KEY = 'BUNDLE_MIRROR__HTTPS://RUBYGEMS__ORG/';
const RE = /^\s*BUNDLE_MIRROR__HTTPS:\/\/RUBYGEMS__ORG\/:\s*(.*?)\s*$/;

const bundleConfigPath = (ctx) => ctx.env.BUNDLE_USER_CONFIG || path.join(ctx.env.BUNDLE_USER_HOME || path.join(ctx.home, '.bundle'), 'config');

module.exports = {
  id: 'bundler',
  label: 'bundler',
  registry: 'gem',
  bins: ['bundle'],
  platforms: ['linux', 'darwin', 'win32'],
  configFile: bundleConfigPath,
  readUrl: (content) => readLine(content, RE),
  writeUrl(content, mirror) {
    const base = content && content.trim() ? content : '---\n';
    const out = setLine(base, RE, mirror.official ? null : `${KEY}: "${mirror.url}"`);
    return out.trim() === '---' && content == null ? null : out;
  },
  probe: () => ({ path: 'specs.4.8.gz', okStatus: [200] }),
};
