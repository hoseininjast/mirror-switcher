'use strict';
const fs = require('fs');
const path = require('path');

const DEFAULT_FILE = path.join(__dirname, '..', 'mirrors.json');

function loadMirrors(file = DEFAULT_FILE) {
  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    throw new Error(`Cannot read mirror list ${file}: ${err.message}`);
  }
  if (!data || !Array.isArray(data.mirrors)) {
    throw new Error(`Mirror list ${file} has no "mirrors" array`);
  }
  return data.mirrors;
}

/** Mirrors usable by a tool adapter (yarn/pnpm share the npm list, apt is per distro). */
function mirrorsFor(all, adapter, ctx = {}) {
  return all.filter((m) => {
    if (m.tool !== adapter.registry) return false;
    if (adapter.registry === 'apt' && ctx.distro && m.distro !== ctx.distro) return false;
    return true;
  });
}

function findMirror(list, name) {
  const n = String(name).toLowerCase();
  return list.find((m) => m.name === n)
    || list.find((m) => m.official && ['default', 'official'].includes(n))
    || null;
}

/** Compare URLs ignoring scheme, case of host, and trailing slash. */
function normalizeUrl(u) {
  if (!u) return '';
  return String(u).trim().replace(/^[a-z]+:\/\//i, '').replace(/\/+$/, '').toLowerCase();
}

function sameUrl(a, b) {
  return normalizeUrl(a) === normalizeUrl(b);
}

function nameForUrl(list, url) {
  const hit = list.find((m) => sameUrl(m.url, url));
  return hit ? hit.name : null;
}

module.exports = { DEFAULT_FILE, loadMirrors, mirrorsFor, findMirror, normalizeUrl, sameUrl, nameForUrl };
