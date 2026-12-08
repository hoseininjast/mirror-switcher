'use strict';
const fs = require('fs');
const path = require('path');

function readFileOrNull(file) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

/** Can the current user write `file` (or create it in its nearest existing parent)? */
function canWrite(file) {
  try {
    fs.accessSync(file, fs.constants.W_OK);
    return true;
  } catch (err) {
    if (err.code !== 'ENOENT') return false;
  }
  let dir = path.dirname(file);
  while (!fs.existsSync(dir)) {
    const parent = path.dirname(dir);
    if (parent === dir) return false;
    dir = parent;
  }
  try {
    fs.accessSync(dir, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

/** Write through a temp file + rename so a crash never leaves a half-written config. */
function writeFileAtomic(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  let mode;
  try {
    mode = fs.statSync(file).mode & 0o777;
  } catch {
    mode = undefined;
  }
  const tmp = `${file}.mirror-switcher-${process.pid}.tmp`;
  fs.writeFileSync(tmp, content, mode === undefined ? undefined : { mode });
  try {
    fs.renameSync(tmp, file);
  } catch (err) {
    // Windows can refuse to rename over a file that another process holds open.
    fs.rmSync(tmp, { force: true });
    if (err.code === 'EPERM' || err.code === 'EBUSY') {
      fs.writeFileSync(file, content);
    } else {
      throw err;
    }
  }
}

/** Quote a path for a POSIX shell command we print for the user to copy. */
function shQuote(s) {
  return /^[A-Za-z0-9_./:@%+=-]+$/.test(s) ? s : `'${String(s).replace(/'/g, `'\\''`)}'`;
}

module.exports = { readFileOrNull, canWrite, writeFileAtomic, shQuote };
