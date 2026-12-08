'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const npm = require('../src/tools/npm');
const yarn = require('../src/tools/yarn');
const pnpm = require('../src/tools/pnpm');
const { mirror } = require('./helpers');

const liara = mirror('npm', 'liara');
const official = mirror('npm', 'npmjs');

test('npm: adds registry to an empty .npmrc', () => {
  assert.equal(npm.writeUrl(null, liara), `registry=${liara.url}\n`);
});

test('npm: replaces registry and keeps other settings, including scoped registries', () => {
  const before = 'save-exact=true\n@corp:registry=https://npm.corp.example/\nregistry = https://old.example/\n';
  const after = npm.writeUrl(before, liara);
  assert.equal(after, `save-exact=true\n@corp:registry=https://npm.corp.example/\nregistry=${liara.url}\n`);
  assert.equal(npm.readUrl(after), liara.url);
});

test('npm: choosing the official registry removes the line', () => {
  const after = npm.writeUrl(`a=1\nregistry=${liara.url}\n`, official);
  assert.equal(after, 'a=1\n');
  assert.equal(npm.readUrl(after), null);
});

test('npm: keeps CRLF line endings', () => {
  assert.equal(npm.writeUrl('a=1\r\nregistry=x\r\n', liara), `a=1\r\nregistry=${liara.url}\r\n`);
});

test('npm: honours NPM_CONFIG_USERCONFIG', () => {
  const ctx = { env: { NPM_CONFIG_USERCONFIG: '/x/npmrc' }, home: '/h' };
  assert.equal(npm.configFile(ctx), '/x/npmrc');
  assert.equal(npm.configFile({ env: {}, home: '/h' }), path.join('/h', '.npmrc'));
});

test('yarn classic: writes ~/.yarnrc', () => {
  const ctx = { env: {}, home: '/h', yarnMajor: 1 };
  assert.equal(yarn.configFile(ctx), path.join('/h', '.yarnrc'));
  const after = yarn.writeUrl('# yarn lockfile v1\nregistry "https://old/"\n', liara, ctx);
  assert.equal(after, `# yarn lockfile v1\nregistry "${liara.url}"\n`);
  assert.equal(yarn.readUrl(after, ctx), liara.url);
});

test('yarn berry: writes ~/.yarnrc.yml', () => {
  const ctx = { env: {}, home: '/h', yarnMajor: 4 };
  assert.equal(yarn.configFile(ctx), path.join('/h', '.yarnrc.yml'));
  const after = yarn.writeUrl('enableTelemetry: false\n', liara, ctx);
  assert.equal(after, `enableTelemetry: false\nnpmRegistryServer: "${liara.url}"\n`);
  assert.equal(yarn.readUrl(after, ctx), liara.url);
  assert.equal(yarn.writeUrl(after, official, ctx), 'enableTelemetry: false\n');
});

test('pnpm: global rc location per platform', () => {
  assert.equal(pnpm.configFile({ env: {}, home: '/h', platform: 'linux' }), path.join('/h', '.config', 'pnpm', 'rc'));
  assert.equal(pnpm.configFile({ env: {}, home: '/h', platform: 'darwin' }), path.join('/h', 'Library', 'Preferences', 'pnpm', 'rc'));
  assert.equal(pnpm.configFile({ env: { XDG_CONFIG_HOME: '/x' }, home: '/h', platform: 'linux' }), path.join('/x', 'pnpm', 'rc'));
  assert.equal(pnpm.configFile({ env: { LOCALAPPDATA: 'C:\\L' }, home: 'C:\\h', platform: 'win32' }), path.join('C:\\L', 'pnpm', 'config', 'rc'));
});
