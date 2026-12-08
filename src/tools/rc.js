'use strict';
// Helpers for line-based config files (.npmrc, .yarnrc, .yarnrc.yml).

const EOL = (content) => (content && content.includes('\r\n') ? '\r\n' : '\n');

/** Find the value of the first active line matched by `re` (group 1 = value). */
function readLine(content, re) {
  if (!content) return null;
  for (const line of content.split(/\r?\n/)) {
    const m = line.match(re);
    if (m) return m[1].trim().replace(/^["'](.*)["']$/, '$1');
  }
  return null;
}

/**
 * Replace every line matched by `re` with `newLine` (first one only; later
 * duplicates are dropped). Appends if no line matched. newLine = null removes.
 */
function setLine(content, re, newLine) {
  const eol = EOL(content);
  const lines = content ? content.split(/\r?\n/) : [];
  let replaced = false;
  const out = [];
  for (const line of lines) {
    if (re.test(line)) {
      if (!replaced && newLine != null) out.push(newLine);
      replaced = true;
      continue;
    }
    out.push(line);
  }
  if (!replaced && newLine != null) {
    while (out.length && out[out.length - 1] === '') out.pop();
    out.push(newLine);
  }
  while (out.length && out[out.length - 1] === '') out.pop();
  return out.length ? out.join(eol) + eol : '';
}

module.exports = { readLine, setLine };
