'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const pip = require('../src/tools/pip');
const { mirror, mirrors, tmpdir } = require('./helpers');

const ctx = { allMirrors: mirrors };
const liara = mirror('pip', 'liara');

test('pip: creates [global] index-url', () => {
  const after = pip.writeUrl(null, liara, ctx);
  assert.equal(after, `[global]\nindex-url = ${liara.url}\n`);
  assert.equal(pip.readUrl(after), liara.url);
});

test('pip: edits only the [global] section and keeps comments', () => {
  const before = '# my pip\n[install]\nindex-url = https://keep.me/\n\n[global]\ntimeout = 60\nindex-url=https://old/simple\n';
  const after = pip.writeUrl(before, liara, ctx);
  assert.equal(after, `# my pip\n[install]\nindex-url = https://keep.me/\n\n[global]\ntimeout = 60\nindex-url = ${liara.url}\n`);
});

test('pip: adds [global] key before the next section', () => {
  const after = pip.writeUrl('[global]\ntimeout = 60\n\n[list]\nformat = columns\n', liara, ctx);
  assert.equal(after, `[global]\ntimeout = 60\nindex-url = ${liara.url}\n\n[list]\nformat = columns\n`);
});

test('pip: official removes index-url', () => {
  const after = pip.writeUrl(`[global]\nindex-url = ${liara.url}\n`, mirror('pip', 'pypi'), ctx);
  assert.equal(pip.readUrl(after), null);
});

test('pip: http mirrors get trusted-host, which is removed again later', () => {
  const httpMirror = { ...liara, name: 'plain', url: 'http://pypi.example.ir/simple/' };
  const c = { allMirrors: [...mirrors, httpMirror] };
  const a = pip.writeUrl(null, httpMirror, c);
  assert.equal(pip.iniGet(a, 'global', 'trusted-host'), 'pypi.example.ir');
  const b = pip.writeUrl(a, liara, c);
  assert.equal(pip.iniGet(b, 'global', 'trusted-host'), null);
});

test('pip: config path honours PIP_CONFIG_FILE, XDG and Windows APPDATA', () => {
  const home = tmpdir();
  assert.equal(pip.configFile({ env: { PIP_CONFIG_FILE: '/p.conf' }, home, platform: 'linux' }), '/p.conf');
  assert.equal(pip.configFile({ env: {}, home, platform: 'linux' }), path.join(home, '.config', 'pip', 'pip.conf'));
  assert.equal(pip.configFile({ env: { APPDATA: 'C:\\A' }, home, platform: 'win32' }), path.join('C:\\A', 'pip', 'pip.ini'));
});

test('pip: keeps using a legacy ~/.pip/pip.conf if that is the only one', () => {
  const home = tmpdir();
  fs.mkdirSync(path.join(home, '.pip'));
  fs.writeFileSync(path.join(home, '.pip', 'pip.conf'), '[global]\n');
  assert.equal(pip.configFile({ env: {}, home, platform: 'linux' }), path.join(home, '.pip', 'pip.conf'));
});
