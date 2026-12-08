'use strict';
const path = require('path');

const OURS_RE = /[ \t]*<mirror>\s*<id>mirror-switcher<\/id>[\s\S]*?<\/mirror>[ \t]*\r?\n?/;

function settingsPath(ctx) {
  return path.join(ctx.home, '.m2', 'settings.xml');
}

const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function mirrorBlock(m, indent = '    ') {
  return `${indent}<mirror>
${indent}  <id>mirror-switcher</id>
${indent}  <name>${xml(m.name)} (set by mirror-switcher)</name>
${indent}  <url>${xml(m.url)}</url>
${indent}  <mirrorOf>central</mirrorOf>
${indent}</mirror>
`;
}

module.exports = {
  id: 'maven',
  label: 'maven',
  registry: 'maven',
  bins: ['mvn'],
  platforms: ['linux', 'darwin', 'win32'],
  configFile: settingsPath,
  readUrl(content) {
    if (!content) return null;
    const ours = content.match(OURS_RE);
    const pick = ours ? [ours[0]] : (content.match(/<mirror>[\s\S]*?<\/mirror>/g) || [])
      .filter((b) => /<mirrorOf>\s*(\*|[^<]*\bcentral\b[^<]*)\s*<\/mirrorOf>/.test(b));
    const u = pick[0] && pick[0].match(/<url>\s*([^<]+?)\s*<\/url>/);
    return u ? u[1].replace(/&amp;/g, '&') : null;
  },
  writeUrl(content, mirror) {
    if (mirror.official) return content ? content.replace(OURS_RE, '') : content;
    const block = mirrorBlock(mirror);
    if (!content || !content.trim()) {
      return `<?xml version="1.0" encoding="UTF-8"?>
<settings xmlns="http://maven.apache.org/SETTINGS/1.0.0"
          xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
          xsi:schemaLocation="http://maven.apache.org/SETTINGS/1.0.0 https://maven.apache.org/xsd/settings-1.0.0.xsd">
  <mirrors>
${block}  </mirrors>
</settings>
`;
    }
    if (OURS_RE.test(content)) return content.replace(OURS_RE, block);
    if (/<mirrors\s*>/.test(content)) return content.replace(/(<mirrors\s*>[ \t]*\r?\n?)/, `$1${block}`);
    if (/<mirrors\s*\/>/.test(content)) return content.replace(/<mirrors\s*\/>/, `<mirrors>\n${block}  </mirrors>`);
    if (/<\/settings>/.test(content)) return content.replace(/<\/settings>/, `  <mirrors>\n${block}  </mirrors>\n</settings>`);
    throw new Error('~/.m2/settings.xml has no <settings> element; fix it first');
  },
  probe: () => ({ path: 'junit/junit/4.13.2/junit-4.13.2.pom', okStatus: [200] }),
};
