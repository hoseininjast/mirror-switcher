'use strict';
const fs = require('fs');
const path = require('path');
const { normalizeUrl } = require('../mirrors');

const OFFICIAL = {
  ubuntu: /^https?:\/\/([a-z]{2}\.)?archive\.ubuntu\.com\/ubuntu\/?$/i,
  debian: /^https?:\/\/(deb|ftp(\.[a-z]{2})?|http)\.debian\.org\/debian\/?$/i,
};

const DEFAULT_CODENAME = { ubuntu: 'noble', debian: 'bookworm' };

/** Prefer the deb822 file used by Ubuntu 24.04+ / Debian 12+, fall back to sources.list. */
function sourcesPath(ctx) {
  const root = ctx.root || '/';
  const d822 = path.join(root, 'etc/apt/sources.list.d', `${ctx.distro || 'ubuntu'}.sources`);
  if (fs.existsSync(d822)) return d822;
  return path.join(root, 'etc/apt/sources.list');
}

/**
 * A URI we may replace: the distro's main archive, or a mirror from our
 * list for that distro. Security, ports and third-party repos are left alone.
 */
function isReplaceable(uri, ctx) {
  const distro = ctx.distro;
  if (OFFICIAL[distro] && OFFICIAL[distro].test(uri)) return true;
  const known = (ctx.allMirrors || []).filter((m) => m.tool === 'apt' && m.distro === distro);
  return known.some((m) => normalizeUrl(m.url) === normalizeUrl(uri));
}

/** Calls fn(uri) for every repository URI; fn returns a replacement or undefined. */
function mapUris(content, fn) {
  const eol = content.includes('\r\n') ? '\r\n' : '\n';
  return content.split(/\r?\n/).map((line) => {
    if (/^\s*#/.test(line)) return line;
    const d822 = line.match(/^(\s*URIs:\s*)(.*)$/i);
    if (d822) {
      const uris = d822[2].split(/\s+/).filter(Boolean).map((u) => fn(u) ?? u);
      return d822[1] + uris.join(' ');
    }
    const one = line.match(/^(\s*deb(?:-src)?\s+(?:\[[^\]]*\]\s+)?)(\S+)(.*)$/);
    if (one) return one[1] + (fn(one[2]) ?? one[2]) + one[3];
    return line;
  }).join(eol);
}

module.exports = {
  id: 'apt',
  label: 'apt',
  registry: 'apt',
  bins: ['apt-get'],
  platforms: ['linux'],
  configFile: sourcesPath,
  isAvailable: (ctx) => Boolean(ctx.distro),
  readUrl(content, ctx) {
    if (!content) return null;
    let found = null;
    mapUris(content, (u) => {
      if (!found && isReplaceable(u, ctx)) found = u;
      return undefined;
    });
    return found;
  },
  writeUrl(content, mirror, ctx) {
    if (!content) {
      throw new Error(`No apt sources found in ${ctx.file || sourcesPath(ctx)}`);
    }
    if (mirror.distro !== ctx.distro) {
      throw new Error(`Mirror ${mirror.name} is for ${mirror.distro}, but this system is ${ctx.distro}`);
    }
    let count = 0;
    const out = mapUris(content, (u) => {
      if (!isReplaceable(u, ctx)) return undefined;
      count++;
      return mirror.url;
    });
    if (!count) {
      throw new Error(`Found no ${ctx.distro} archive URI to replace in ${ctx.file || sourcesPath(ctx)}. `
        + 'mirror-switcher only replaces the main archive (security, ports and third-party repos are left alone).');
    }
    return out;
  },
  probe: (mirror, ctx) => ({
    path: `dists/${(ctx.distro === mirror.distro && ctx.codename) || DEFAULT_CODENAME[mirror.distro]}/Release`,
    okStatus: [200],
  }),
  afterChange: () => ['sudo apt-get update'],
  mapUris,
  isReplaceable,
};
