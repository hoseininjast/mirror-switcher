'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const apt = require('../src/tools/apt');
const { mirror, mirrors } = require('./helpers');
const { parseOsRelease } = require('../src/detect');

const ubuntu = { distro: 'ubuntu', codename: 'noble', allMirrors: mirrors };
const debian = { distro: 'debian', codename: 'bookworm', allMirrors: mirrors };

const CLASSIC = `# comment http://archive.ubuntu.com/ubuntu/
deb http://archive.ubuntu.com/ubuntu/ jammy main restricted
deb [arch=amd64] http://ir.archive.ubuntu.com/ubuntu jammy-updates main
deb http://security.ubuntu.com/ubuntu jammy-security main
deb https://download.docker.com/linux/ubuntu jammy stable
`;

test('apt: replaces only the main archive in sources.list', () => {
  const m = mirror('apt', 'ubuntu-arvancloud');
  const after = apt.writeUrl(CLASSIC, m, ubuntu);
  assert.equal(after, `# comment http://archive.ubuntu.com/ubuntu/
deb ${m.url} jammy main restricted
deb [arch=amd64] ${m.url} jammy-updates main
deb http://security.ubuntu.com/ubuntu jammy-security main
deb https://download.docker.com/linux/ubuntu jammy stable
`);
  assert.equal(apt.readUrl(after, ubuntu), m.url);
});

test('apt: handles deb822 .sources files', () => {
  const before = `Types: deb
URIs: http://archive.ubuntu.com/ubuntu/
Suites: noble noble-updates
Components: main

Types: deb
URIs: http://security.ubuntu.com/ubuntu/
Suites: noble-security
Components: main
`;
  const m = mirror('apt', 'ubuntu-iranserver');
  const after = apt.writeUrl(before, m, ubuntu);
  assert.match(after, new RegExp(`URIs: ${m.url}\\n`));
  assert.match(after, /URIs: http:\/\/security\.ubuntu\.com\/ubuntu\//);
});

test('apt: can switch from one known mirror to another and back to official', () => {
  const a = mirror('apt', 'ubuntu-arvancloud');
  const b = mirror('apt', 'ubuntu-mobinhost');
  const once = apt.writeUrl(CLASSIC, a, ubuntu);
  const twice = apt.writeUrl(once, b, ubuntu);
  assert.equal(apt.readUrl(twice, ubuntu), b.url);
  const back = apt.writeUrl(twice, mirror('apt', 'ubuntu-official'), ubuntu);
  assert.equal(apt.readUrl(back, ubuntu), 'http://archive.ubuntu.com/ubuntu/');
});

test('apt: debian archive is recognised, debian-security is not touched', () => {
  const before = 'deb http://deb.debian.org/debian bookworm main\ndeb http://deb.debian.org/debian-security bookworm-security main\n';
  const m = mirror('apt', 'debian-arvancloud');
  const after = apt.writeUrl(before, m, debian);
  assert.equal(after, `deb ${m.url} bookworm main\ndeb http://deb.debian.org/debian-security bookworm-security main\n`);
});

test('apt: refuses a mirror for the wrong distro and files with nothing to replace', () => {
  assert.throws(() => apt.writeUrl(CLASSIC, mirror('apt', 'debian-arvancloud'), ubuntu), /is for debian/);
  assert.throws(() => apt.writeUrl('deb https://download.docker.com/linux/ubuntu jammy stable\n', mirror('apt', 'ubuntu-arvancloud'), ubuntu), /no ubuntu archive URI/);
});

test('apt: probe path uses the system codename', () => {
  assert.equal(apt.probe(mirror('apt', 'ubuntu-arvancloud'), ubuntu).path, 'dists/noble/Release');
  assert.equal(apt.probe(mirror('apt', 'debian-arvancloud'), ubuntu).path, 'dists/bookworm/Release');
});

test('detect: parses /etc/os-release', () => {
  const os = parseOsRelease('NAME="Ubuntu"\nID=ubuntu\nVERSION_CODENAME=noble\n');
  assert.equal(os.ID, 'ubuntu');
  assert.equal(os.NAME, 'Ubuntu');
  assert.equal(os.VERSION_CODENAME, 'noble');
});
