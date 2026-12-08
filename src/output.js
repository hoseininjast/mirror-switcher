'use strict';

function makeColors(stream = process.stdout, env = process.env) {
  const on = Boolean(stream.isTTY) && !('NO_COLOR' in env) && env.TERM !== 'dumb';
  const wrap = (code) => (s) => (on ? `\x1b[${code}m${s}\x1b[0m` : String(s));
  return {
    bold: wrap('1'), dim: wrap('2'), red: wrap('31'), green: wrap('32'),
    yellow: wrap('33'), cyan: wrap('36'),
  };
}

// eslint-disable-next-line no-control-regex
const ANSI = /\x1b\[[0-9;]*m/g;
const visibleLength = (s) => String(s).replace(ANSI, '').length;

function table(headers, rows) {
  const all = [headers, ...rows].map((r) => r.map((c) => (c == null ? '' : String(c))));
  const widths = headers.map((_, i) => Math.max(...all.map((r) => visibleLength(r[i]))));
  const line = (r) => r.map((c, i) => c + ' '.repeat(widths[i] - visibleLength(c))).join('  ').trimEnd();
  return [line(all[0]), widths.map((w) => '-'.repeat(w)).join('  '), ...all.slice(1).map(line)].join('\n');
}

/** Tiny line diff for showing what a config change does (not a real LCS diff). */
function diffLines(before, after) {
  const a = before == null ? [] : before.split(/\r?\n/);
  const b = after == null ? [] : after.split(/\r?\n/);
  const aSet = new Set(a);
  const bSet = new Set(b);
  const out = [];
  for (const l of a) if (!bSet.has(l) && l.trim() !== '') out.push(`- ${l}`);
  for (const l of b) if (!aSet.has(l) && l.trim() !== '') out.push(`+ ${l}`);
  return out;
}

module.exports = { makeColors, table, diffLines };
