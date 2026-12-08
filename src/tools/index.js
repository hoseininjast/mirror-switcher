'use strict';
const TOOLS = [
  require('./npm'),
  require('./yarn'),
  require('./pnpm'),
  require('./pip'),
  require('./composer'),
  require('./go'),
  require('./cargo'),
  require('./gem'),
  require('./bundler'),
  require('./nuget'),
  require('./maven'),
  require('./gradle'),
  require('./flutter'),
  require('./nvm'),
  require('./huggingface'),
  require('./docker'),
  require('./apt'),
  require('./alpine'),
];

const ALIASES = {
  pip3: 'pip', pypi: 'pip', python: 'pip',
  packagist: 'composer', php: 'composer',
  golang: 'go', goproxy: 'go',
  rust: 'cargo', crates: 'cargo',
  rubygems: 'gem', ruby: 'gem', bundle: 'bundler',
  dotnet: 'nuget',
  mvn: 'maven',
  android: 'gradle',
  dart: 'flutter', pub: 'flutter',
  node: 'nvm', nodejs: 'nvm', fnm: 'nvm', n: 'nvm',
  hf: 'huggingface',
  'apt-get': 'apt', ubuntu: 'apt', debian: 'apt',
  apk: 'alpine',
};

function getTool(id) {
  const key = String(id || '').toLowerCase();
  const alias = ALIASES[key] || key;
  return TOOLS.find((t) => t.id === alias) || null;
}

module.exports = { TOOLS, getTool, ALIASES };
