'use strict';
const fs = require('fs');
const path = require('path');
const { envTool, noSlash } = require('./envblock');

// Node.js binaries for nvm, fnm and n. Each reads its own variable.
module.exports = envTool({
  id: 'nvm',
  label: 'node (nvm/fnm/n)',
  registry: 'node',
  bins: ['fnm', 'n'],
  detect(ctx) {
    const dir = ctx.env.NVM_DIR || path.join(ctx.home, '.nvm');
    return fs.existsSync(path.join(dir, 'nvm.sh'));
  },
  vars: (m) => [
    ['NVM_NODEJS_ORG_MIRROR', noSlash(m.url)],
    ['FNM_NODE_DIST_MIRROR', noSlash(m.url)],
    ['N_NODE_MIRROR', noSlash(m.url)],
  ],
  probe: () => ({ path: 'index.json', okStatus: [200] }),
});
