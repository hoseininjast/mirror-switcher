'use strict';
const fs = require('fs');
const path = require('path');
const { normalizeUrl } = require('../mirrors');

const OFFICIAL_RE = /^https?:\/\/dl-(cdn|\d+)\.alpinelinux\.org\/alpine\/?$/i;

function bases(ctx) {
  return (ctx.allMirrors || []).filter((m) => m.tool === 'alpine').map((m) => m.url);
}

/** For a repository line, return the base URL part (…/alpine/) if we may replace it. */
function replaceableBase(line, ctx) {
  const m = line.match(/^(\s*(?:@\S+\s+)?)(https?:\/\/\S+?\/)((?:v\d+\.\d+|edge|latest-stable)\/\S+)\s*$/);
  if (!m) return null;
  const base = m[2];
  const known = OFFICIAL_RE.test(base) || bases(ctx).some((u) => normalizeUrl(u) === normalizeUrl(base));
  return known ? { prefix: m[1], base, rest: m[3] } : null;
}

module.exports = {
  id: 'alpine',
  label: 'alpine (apk)',
  registry: 'alpine',
  bins: ['apk'],
  platforms: ['linux'],
  detect: (ctx) => fs.existsSync(path.join(ctx.root || '/', 'etc', 'alpine-release')),
  requireDetect: true,
  configFile: (ctx) => path.join(ctx.root || '/', 'etc', 'apk', 'repositories'),
  readUrl(content, ctx) {
    for (const line of (content || '').split(/\r?\n/)) {
      if (/^\s*#/.test(line)) continue;
      const r = replaceableBase(line, ctx);
      if (r) return r.base;
    }
    return null;
  },
  writeUrl(content, mirror, ctx) {
    if (!content) throw new Error(`No repositories found in ${ctx.file || '/etc/apk/repositories'}`);
    let count = 0;
    const eol = content.includes('\r\n') ? '\r\n' : '\n';
    const out = content.split(/\r?\n/).map((line) => {
      if (/^\s*#/.test(line)) return line;
      const r = replaceableBase(line, ctx);
      if (!r) return line;
      count++;
      return r.prefix + mirror.url + r.rest;
    }).join(eol);
    if (!count) throw new Error('Found no Alpine repository line to replace in /etc/apk/repositories.');
    return out;
  },
  probe: () => ({ path: 'latest-stable/main/x86_64/APKINDEX.tar.gz', okStatus: [200] }),
  afterChange: () => ['apk update   (prefix with sudo if you are not root)'],
};
