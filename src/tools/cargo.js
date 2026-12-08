'use strict';
const fs = require('fs');
const path = require('path');

const OURS = 'mirror-switcher';

function cargoConfigPath(ctx) {
  const home = ctx.env.CARGO_HOME || path.join(ctx.home, '.cargo');
  const toml = path.join(home, 'config.toml');
  const legacy = path.join(home, 'config');
  return !fs.existsSync(toml) && fs.existsSync(legacy) ? legacy : toml;
}

/** Split TOML into [{ header, lines }] by table headers. Good enough for config files. */
function sections(content) {
  const out = [{ header: null, lines: [] }];
  for (const line of (content || '').split(/\r?\n/)) {
    const h = line.match(/^\s*\[([^\]]+)\]\s*(#.*)?$/);
    if (h) out.push({ header: h[1].trim().replace(/\s+/g, ''), lines: [line] });
    else out[out.length - 1].lines.push(line);
  }
  return out;
}

function join(secs) {
  const text = secs.map((s) => s.lines.join('\n')).join('\n').replace(/\n{3,}/g, '\n\n').replace(/^\n+/, '');
  return text.trim() ? text.replace(/\n*$/, '\n') : '';
}

const keyRe = (k) => new RegExp(`^\\s*${k}\\s*=\\s*"([^"]*)"`);
const getKey = (sec, k) => {
  for (const l of sec ? sec.lines : []) { const m = l.match(keyRe(k)); if (m) return m[1]; }
  return null;
};

module.exports = {
  id: 'cargo',
  label: 'cargo',
  registry: 'cargo',
  bins: ['cargo'],
  platforms: ['linux', 'darwin', 'win32'],
  configFile: cargoConfigPath,
  readUrl(content) {
    const secs = sections(content);
    const target = getKey(secs.find((s) => s.header === 'source.crates-io'), 'replace-with');
    if (!target) return null;
    const reg = getKey(secs.find((s) => s.header === `source.${target}`), 'registry');
    return reg ? reg.replace(/^sparse\+/, '') : null;
  },
  writeUrl(content, mirror) {
    let secs = sections(content).filter((s) => s.header !== `source.${OURS}`);
    let crates = secs.find((s) => s.header === 'source.crates-io');
    if (crates) {
      // Setting a mirror replaces any replace-with; going back to official only
      // removes ours, so a replace-with you set yourself is kept.
      crates.lines = crates.lines.filter((l) => {
        const v = getKey({ lines: [l] }, 'replace-with');
        if (v == null) return true;
        return mirror.official && v !== OURS;
      });
    }
    if (mirror.official) {
      const meaningful = crates ? crates.lines.filter((l) => l.trim() && !l.trim().startsWith('#')) : [];
      if (crates && meaningful.length <= 1) secs = secs.filter((s) => s !== crates);
      return join(secs);
    }
    if (!crates) {
      crates = { header: 'source.crates-io', lines: ['', '[source.crates-io]'] };
      secs.push(crates);
    }
    const at = crates.lines.findIndex((l) => /^\s*\[/.test(l));
    crates.lines.splice(at + 1, 0, `replace-with = "${OURS}"`);
    secs.push({ header: `source.${OURS}`, lines: ['', `[source.${OURS}]`, `registry = "sparse+${mirror.url}"`] });
    return join(secs);
  },
  probe: () => ({ path: 'config.json', okStatus: [200] }),
  sections,
};
