'use strict';
const { envTool, noSlash } = require('./envblock');

module.exports = envTool({
  id: 'flutter',
  label: 'flutter / dart',
  registry: 'flutter',
  bins: ['flutter', 'dart'],
  vars: (m) => [['PUB_HOSTED_URL', noSlash(m.url)], ['FLUTTER_STORAGE_BASE_URL', noSlash(m.storageUrl)]],
  probe: () => ({ path: 'api/packages/http', okStatus: [200] }),
});
