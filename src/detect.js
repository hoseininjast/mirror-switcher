'use strict';
const fs = require('fs');
const path = require('path');

/** Look a command up on PATH without spawning anything. */
function findBinary(name, env = process.env, platform = process.platform) {
  const dirs = (env.PATH || env.Path || '').split(platform === 'win32' ? ';' : ':').filter(Boolean);
  const exts = platform === 'win32'
    ? (env.PATHEXT || '.COM;.EXE;.BAT;.CMD').split(';').filter(Boolean).concat([''])
    : [''];
  for (const dir of dirs) {
    for (const ext of exts) {
      const full = path.join(dir, name + ext);
      try {
        const st = fs.statSync(full);
        if (!st.isFile()) continue;
        if (platform !== 'win32') fs.accessSync(full, fs.constants.X_OK);
        return full;
      } catch {
        // keep looking
      }
    }
  }
  return null;
}

function parseOsRelease(text) {
  const out = {};
  for (const line of String(text || '').split(/\r?\n/)) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (!m) continue;
    out[m[1]] = m[2].replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
  }
  return out;
}

/** Returns { distro: 'ubuntu'|'debian'|null, codename } for apt-based Linux. */
function detectDistro(root = '/') {
  let text;
  try {
    text = fs.readFileSync(path.join(root, 'etc/os-release'), 'utf8');
  } catch {
    return { distro: null, codename: null };
  }
  const os = parseOsRelease(text);
  const ids = [os.ID, ...(os.ID_LIKE || '').split(/\s+/)].filter(Boolean);
  let distro = null;
  // Prefer the exact ID so Ubuntu derivatives with ID_LIKE="ubuntu debian" count as ubuntu.
  if (os.ID === 'ubuntu' || os.ID === 'debian') distro = os.ID;
  else if (ids.includes('ubuntu')) distro = 'ubuntu';
  else if (ids.includes('debian')) distro = 'debian';
  const codename = (distro === 'ubuntu' && os.UBUNTU_CODENAME) || os.VERSION_CODENAME || null;
  return { distro, codename, id: os.ID || null };
}

module.exports = { findBinary, parseOsRelease, detectDistro };
