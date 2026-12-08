'use strict';
const path = require('path');

const gemrcPath = (ctx) => ctx.env.GEMRC || path.join(ctx.home, '.gemrc');

/** Drop the `:sources:` key and its list items from a .gemrc (YAML). */
function withoutSources(content) {
  const out = [];
  let inSources = false;
  for (const line of (content || '').split(/\r?\n/)) {
    if (/^:sources:/.test(line)) { inSources = true; continue; }
    if (inSources && /^\s*-\s/.test(line)) continue;
    inSources = false;
    out.push(line);
  }
  return out.join('\n');
}

module.exports = {
  id: 'gem',
  label: 'gem',
  registry: 'gem',
  bins: ['gem'],
  platforms: ['linux', 'darwin', 'win32'],
  configFile: gemrcPath,
  readUrl(content) {
    const m = (content || '').match(/^:sources:\s*\r?\n\s*-\s*["']?([^"'\s]+)/m);
    return m ? m[1] : null;
  },
  writeUrl(content, mirror) {
    let body = withoutSources(content).replace(/\s+$/, '');
    if (mirror.official) return body && body !== '---' ? body + '\n' : (content == null ? null : '');
    if (!body) body = '---';
    return `${body}\n:sources:\n- ${mirror.url}\n`;
  },
  probe: () => ({ path: 'specs.4.8.gz', okStatus: [200] }),
};
