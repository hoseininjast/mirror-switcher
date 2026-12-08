'use strict';
const fs = require('fs');
const path = require('path');

/** Minimal INI editing that keeps comments and unrelated keys untouched. */
function iniGet(content, section, key) {
  if (!content) return null;
  let current = null;
  for (const raw of content.split(/\r?\n/)) {
    const line = raw.trim();
    const sec = line.match(/^\[([^\]]+)\]$/);
    if (sec) { current = sec[1].trim(); continue; }
    if (current !== section || line.startsWith('#') || line.startsWith(';')) continue;
    const kv = line.match(/^([^=:]+?)\s*[=:]\s*(.*)$/);
    if (kv && kv[1].trim().toLowerCase() === key) return kv[2].trim();
  }
  return null;
}

function iniSet(content, section, key, value) {
  const eol = content && content.includes('\r\n') ? '\r\n' : '\n';
  const lines = content ? content.split(/\r?\n/) : [];
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  let current = null;
  let sectionEnd = -1;
  let found = false;
  const out = [];
  for (const raw of lines) {
    const line = raw.trim();
    const sec = line.match(/^\[([^\]]+)\]$/);
    if (sec) {
      if (current === section) sectionEnd = out.length;
      current = sec[1].trim();
      out.push(raw);
      continue;
    }
    const kv = line.match(/^([^=:#;]+?)\s*[=:]\s*(.*)$/);
    if (current === section && kv && kv[1].trim().toLowerCase() === key) {
      if (!found && value != null) out.push(`${key} = ${value}`);
      found = true;
      continue;
    }
    out.push(raw);
  }
  if (current === section) sectionEnd = out.length;
  if (!found && value != null) {
    if (sectionEnd === -1) {
      if (out.length) out.push('');
      out.push(`[${section}]`, `${key} = ${value}`);
    } else {
      let at = sectionEnd;
      while (at > 0 && out[at - 1].trim() === '') at--;
      out.splice(at, 0, `${key} = ${value}`);
    }
  }
  while (out.length && out[out.length - 1] === '') out.pop();
  return out.length ? out.join(eol) + eol : '';
}

function pipConfigPath(ctx) {
  const env = ctx.env;
  if (env.PIP_CONFIG_FILE && env.PIP_CONFIG_FILE !== 'os.devnull') return env.PIP_CONFIG_FILE;
  if (ctx.platform === 'win32') {
    return path.join(env.APPDATA || path.join(ctx.home, 'AppData', 'Roaming'), 'pip', 'pip.ini');
  }
  const legacy = path.join(ctx.home, '.pip', 'pip.conf');
  let modern;
  if (ctx.platform === 'darwin') {
    const appSupport = path.join(ctx.home, 'Library', 'Application Support', 'pip');
    modern = fs.existsSync(appSupport)
      ? path.join(appSupport, 'pip.conf')
      : path.join(ctx.home, '.config', 'pip', 'pip.conf');
  } else {
    modern = path.join(env.XDG_CONFIG_HOME || path.join(ctx.home, '.config'), 'pip', 'pip.conf');
  }
  // Only the legacy file exists: keep editing it rather than creating a second one.
  if (!fs.existsSync(modern) && fs.existsSync(legacy)) return legacy;
  return modern;
}

module.exports = {
  id: 'pip',
  label: 'pip',
  registry: 'pip',
  bins: ['pip', 'pip3'],
  platforms: ['linux', 'darwin', 'win32'],
  configFile: pipConfigPath,
  readUrl: (content) => iniGet(content, 'global', 'index-url'),
  writeUrl(content, mirror, ctx) {
    let out = iniSet(content, 'global', 'index-url', mirror.official ? null : mirror.url);
    // trusted-host is only needed for plain-http mirrors. Drop one we could
    // have written for another mirror in the list; leave anything else alone.
    const knownHosts = new Set((ctx.allMirrors || []).map((m) => new URL(m.url).host));
    const current = iniGet(out, 'global', 'trusted-host');
    const host = new URL(mirror.url).host;
    if (!mirror.official && mirror.url.startsWith('http:')) {
      out = iniSet(out, 'global', 'trusted-host', host);
    } else if (current && knownHosts.has(current)) {
      out = iniSet(out, 'global', 'trusted-host', null);
    }
    return out;
  },
  envOverride: (ctx) => ctx.env.PIP_INDEX_URL || null,
  envOverrideName: 'PIP_INDEX_URL',
  probe: () => ({ path: 'pip/', okStatus: [200] }),
  iniGet,
  iniSet,
};
