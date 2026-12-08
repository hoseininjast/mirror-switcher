'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const composer = require('../src/tools/composer');
const docker = require('../src/tools/docker');
const { mirror } = require('./helpers');

test('composer: sets repositories.packagist and keeps other config', () => {
  const before = JSON.stringify({ config: { 'process-timeout': 600 }, repositories: { 'packagist.org': false, corp: { type: 'vcs', url: 'x' } } });
  const m = mirror('composer', 'runflare');
  const json = JSON.parse(composer.writeUrl(before, m));
  assert.deepEqual(json.config, { 'process-timeout': 600 });
  assert.deepEqual(json.repositories.packagist, { type: 'composer', url: m.url });
  assert.deepEqual(json.repositories.corp, { type: 'vcs', url: 'x' });
  assert.equal('packagist.org' in json.repositories, false);
  assert.equal(composer.readUrl(JSON.stringify(json)), m.url);
});

test('composer: official removes the override', () => {
  const m = mirror('composer', 'runflare');
  const after = composer.writeUrl(composer.writeUrl(null, m), mirror('composer', 'packagist'));
  assert.equal(after, '{}\n');
  assert.equal(composer.readUrl(after), null);
});

test('composer: refuses array-style repositories and invalid JSON with a clear message', () => {
  assert.throws(() => composer.writeUrl('{"repositories":[]}', mirror('composer', 'liara')), /array/);
  assert.throws(() => composer.writeUrl('{nope', mirror('composer', 'liara')), /not valid JSON/);
});

test('composer: COMPOSER_HOME wins', () => {
  assert.equal(composer.configFile({ env: { COMPOSER_HOME: '/c' }, home: '/h', platform: 'linux' }), path.join('/c', 'config.json'));
});

test('docker: sets registry-mirrors without a trailing slash and keeps other keys', () => {
  const m = mirror('docker', 'liara');
  const after = docker.writeUrl('{"log-driver":"json-file","registry-mirrors":["https://old"]}', m);
  assert.deepEqual(JSON.parse(after), { 'log-driver': 'json-file', 'registry-mirrors': ['https://docker-mirror.liara.ir'] });
  assert.equal(docker.readUrl(after), 'https://docker-mirror.liara.ir');
});

test('docker: official (Docker Hub) removes registry-mirrors', () => {
  const after = docker.writeUrl('{"registry-mirrors":["https://x"]}', mirror('docker', 'dockerhub'));
  assert.deepEqual(JSON.parse(after), {});
});

test('docker: daemon.json location', () => {
  assert.equal(docker.configFile({ platform: 'linux', root: '/' }), path.join('/', 'etc', 'docker', 'daemon.json'));
  assert.equal(docker.configFile({ platform: 'darwin', home: '/Users/a' }), path.join('/Users/a', '.docker', 'daemon.json'));
});
