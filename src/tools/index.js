'use strict';
const npm = require('./npm');
const yarn = require('./yarn');
const pnpm = require('./pnpm');
const pip = require('./pip');
const composer = require('./composer');
const docker = require('./docker');
const apt = require('./apt');

const TOOLS = [npm, yarn, pnpm, pip, composer, docker, apt];

function getTool(id) {
  const key = String(id || '').toLowerCase();
  const alias = { pip3: 'pip', pypi: 'pip', python: 'pip', packagist: 'composer', 'apt-get': 'apt' }[key] || key;
  return TOOLS.find((t) => t.id === alias) || null;
}

module.exports = { TOOLS, getTool };
