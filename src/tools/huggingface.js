'use strict';
const { envTool, noSlash } = require('./envblock');

module.exports = envTool({
  id: 'huggingface',
  label: 'huggingface',
  registry: 'huggingface',
  bins: ['hf', 'huggingface-cli'],
  vars: (m) => [['HF_ENDPOINT', noSlash(m.url)]],
  probe: () => ({ path: 'api/models/gpt2', okStatus: [200] }),
});
