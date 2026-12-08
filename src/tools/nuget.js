'use strict';
const path = require('path');

const ADD_RE = /<add\s+[^>]*key\s*=\s*"nuget\.org"[^>]*?\/>/i;

function nugetConfigPath(ctx) {
  if (ctx.platform === 'win32') {
    return path.join(ctx.env.APPDATA || path.join(ctx.home, 'AppData', 'Roaming'), 'NuGet', 'NuGet.Config');
  }
  return path.join(ctx.home, '.nuget', 'NuGet', 'NuGet.Config');
}

const xmlAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function freshConfig(url) {
  return `<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <packageSources>
    <add key="nuget.org" value="${xmlAttr(url)}" protocolVersion="3" />
  </packageSources>
</configuration>
`;
}

module.exports = {
  id: 'nuget',
  label: 'nuget / dotnet',
  registry: 'nuget',
  bins: ['dotnet', 'nuget'],
  platforms: ['linux', 'darwin', 'win32'],
  configFile: nugetConfigPath,
  readUrl(content) {
    const m = content && content.match(ADD_RE);
    if (!m) return null;
    const v = m[0].match(/value\s*=\s*"([^"]*)"/i);
    return v ? v[1].replace(/&amp;/g, '&') : null;
  },
  /** The "nuget.org" source is pointed at the mirror; other sources are left alone. */
  writeUrl(content, mirror) {
    const url = mirror.url;
    if (!content || !content.trim()) return freshConfig(url);
    if (ADD_RE.test(content)) {
      return content.replace(ADD_RE, (tag) => tag.replace(/value\s*=\s*"[^"]*"/i, `value="${xmlAttr(url)}"`));
    }
    const line = `<add key="nuget.org" value="${xmlAttr(url)}" protocolVersion="3" />`;
    if (/<packageSources\s*>/i.test(content)) {
      return content.replace(/(<packageSources\s*>)/i, `$1\n    ${line}`);
    }
    if (/<packageSources\s*\/>/i.test(content)) {
      return content.replace(/<packageSources\s*\/>/i, `<packageSources>\n    ${line}\n  </packageSources>`);
    }
    if (/<\/configuration>/i.test(content)) {
      return content.replace(/<\/configuration>/i, `  <packageSources>\n    ${line}\n  </packageSources>\n</configuration>`);
    }
    throw new Error('NuGet.Config has no <configuration> element; fix it first');
  },
  probe: () => ({ path: '', okStatus: [200] }),
};
