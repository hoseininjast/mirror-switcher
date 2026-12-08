'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { cli, tmpdir, mirror } = require('./helpers');
const { parseArgs } = require('../src/cli');

const npmrc = (home) => path.join(home, '.npmrc');

test('parseArgs: flags and positionals', () => {
  const o = parseArgs(['use', 'npm', '--dry-run', '--timeout=100', 'liara']);
  assert.deepEqual(o._, ['use', 'npm', 'liara']);
  assert.equal(o.dryRun, true);
  assert.equal(o.timeout, 100);
  assert.throws(() => parseArgs(['--timeout', 'abc']), /positive/);
  assert.throws(() => parseArgs(['--bogus']), /Unknown option/);
});

test('help, version and unknown commands', async () => {
  assert.equal((await cli(['--help'])).code, 0);
  assert.match((await cli(['--version'])).out, /^\d+\.\d+\.\d+/);
  const r = await cli(['frobnicate']);
  assert.equal(r.code, 2);
  assert.match(r.err, /Unknown command/);
});

test('use npm <name>: writes .npmrc, names the file, backs up the original', async () => {
  const home = tmpdir();
  fs.writeFileSync(npmrc(home), 'save-exact=true\n');
  const r = await cli(['use', 'npm', 'liara'], { home });
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, new RegExp(`File: ${npmrc(home).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
  assert.match(r.out, /Backup: /);
  assert.equal(fs.readFileSync(npmrc(home), 'utf8'), `save-exact=true\nregistry=${mirror('npm', 'liara').url}\n`);
  assert.deepEqual(r.probed, [], 'naming a mirror must not probe');
  const state = JSON.parse(fs.readFileSync(path.join(r.stateDir, 'state.json'), 'utf8'));
  assert.equal(state.originals.npm.file, npmrc(home));
  assert.equal(fs.readFileSync(state.originals.npm.backup, 'utf8'), 'save-exact=true\n');
});

test('--dry-run writes nothing, not even backups', async () => {
  const home = tmpdir();
  fs.writeFileSync(npmrc(home), 'a=1\n');
  const r = await cli(['use', 'npm', 'liara', '--dry-run'], { home });
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /Dry run/);
  assert.match(r.out, /\+ registry=/);
  assert.equal(fs.readFileSync(npmrc(home), 'utf8'), 'a=1\n');
  assert.equal(fs.existsSync(r.stateDir), false);
});

test('use without a mirror picks the fastest working one', async () => {
  const home = tmpdir();
  const r = await cli(['use', 'npm'], { home, working: { liara: 80, runflare: 15, kargadan: 30 } });
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /Fastest working mirror: runflare/);
  assert.match(fs.readFileSync(npmrc(home), 'utf8'), /mirror-npm\.runflare\.com/);
});

test('use fails cleanly when no mirror answers', async () => {
  const home = tmpdir();
  const r = await cli(['use', 'pip'], { home, working: {} });
  assert.equal(r.code, 1);
  assert.match(r.err, /None of the pip mirrors answered/);
  assert.equal(fs.existsSync(path.join(home, '.config', 'pip', 'pip.conf')), false);
});

test('unknown tool / mirror names give helpful errors', async () => {
  assert.match((await cli(['use', 'cobol'])).err, /Unknown tool "cobol"/);
  assert.match((await cli(['use', 'npm', 'nope'])).err, /Available: npmjs, runflare/);
});

test('reset restores the original, even after several switches', async () => {
  const home = tmpdir();
  fs.writeFileSync(npmrc(home), 'orig=1\n');
  await cli(['use', 'npm', 'liara'], { home });
  await cli(['use', 'npm', 'runflare'], { home });
  const r = await cli(['reset', 'npm'], { home });
  assert.equal(r.code, 0, r.err);
  assert.equal(fs.readFileSync(npmrc(home), 'utf8'), 'orig=1\n');
  const again = await cli(['reset'], { home });
  assert.match(again.out, /Nothing to reset/);
});

test('reset deletes a config file that did not exist before', async () => {
  const home = tmpdir();
  await cli(['use', 'npm', 'liara'], { home });
  assert.equal(fs.existsSync(npmrc(home)), true);
  await cli(['reset', 'npm'], { home });
  assert.equal(fs.existsSync(npmrc(home)), false);
});

test('reset --dry-run leaves everything in place', async () => {
  const home = tmpdir();
  await cli(['use', 'npm', 'liara'], { home });
  const before = fs.readFileSync(npmrc(home), 'utf8');
  const r = await cli(['reset', '--dry-run'], { home });
  assert.match(r.out, /will be deleted/);
  assert.equal(fs.readFileSync(npmrc(home), 'utf8'), before);
});

test('docker as non-root: stages the file and prints the exact sudo commands', async () => {
  const home = tmpdir();
  const root = tmpdir();
  fs.mkdirSync(path.join(root, 'etc', 'docker'), { recursive: true });
  const target = path.join(root, 'etc', 'docker', 'daemon.json');
  fs.writeFileSync(target, '{"log-level":"warn"}\n');
  const r = await cli(['use', 'docker', 'liara'], { home, root, canWrite: () => false });
  assert.equal(r.code, 0, r.err);
  assert.equal(fs.readFileSync(target, 'utf8'), '{"log-level":"warn"}\n', 'root-owned file must not be touched');
  const staged = r.out.match(/sudo cp '?([^'\s]+)'? '?([^'\s]+)'?/);
  assert.ok(staged, r.out);
  assert.equal(staged[2], target);
  assert.deepEqual(JSON.parse(fs.readFileSync(staged[1], 'utf8')), {
    'log-level': 'warn', 'registry-mirrors': ['https://docker-mirror.liara.ir'],
  });
  assert.match(r.out, /sudo systemctl restart docker/);
});

test('apt on Ubuntu: stages sources and prints sudo apt-get update', async () => {
  const home = tmpdir();
  const root = tmpdir();
  fs.mkdirSync(path.join(root, 'etc', 'apt', 'sources.list.d'), { recursive: true });
  fs.writeFileSync(path.join(root, 'etc', 'os-release'), 'ID=ubuntu\nVERSION_CODENAME=noble\n');
  const src = path.join(root, 'etc', 'apt', 'sources.list.d', 'ubuntu.sources');
  fs.writeFileSync(src, 'Types: deb\nURIs: http://archive.ubuntu.com/ubuntu/\nSuites: noble\nComponents: main\n');
  const r = await cli(['use', 'apt', 'ubuntu-arvancloud'], { home, root, installed: ['apt-get'], canWrite: () => false });
  assert.equal(r.code, 0, r.err);
  const cp = r.out.match(/sudo cp '?([^'\s]+)'? '?([^'\s]+)'?/);
  assert.ok(cp, r.out);
  assert.equal(cp[2], src);
  assert.match(r.out, /sudo apt-get update/);
  const t = await cli(['test', 'apt'], { home, root, working: { 'ubuntu-arvancloud': 10 } });
  assert.doesNotMatch(t.out, /debian-/, 'only mirrors for the detected distro are probed');
});

test('apt is refused on non-Debian systems', async () => {
  const r = await cli(['use', 'apt', 'ubuntu-arvancloud'], {});
  assert.equal(r.code, 1);
  assert.match(r.err, /does not look like Ubuntu or Debian/);
});

test('status shows detected tools and their config files', async () => {
  const home = tmpdir();
  fs.writeFileSync(npmrc(home), `registry=${mirror('npm', 'liara').url}\n`);
  const r = await cli(['status'], { home, installed: ['npm'] });
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /npm\s+yes\s+\S+\.npmrc\s+https:\/\/package-mirror\.liara\.ir\/repository\/npm\/\s+liara/);
  assert.match(r.out, /pip\s+no\s+not found on PATH/);
  const j = JSON.parse((await cli(['status', '--json'], { home, installed: ['npm'] })).out);
  assert.equal(j.find((x) => x.tool === 'npm').name, 'liara');
});

test('status warns when an environment variable overrides the file', async () => {
  const r = await cli(['status'], { installed: ['pip'], env: { PIP_INDEX_URL: 'https://x/simple' } });
  assert.match(r.out, /PIP_INDEX_URL=https:\/\/x\/simple overrides/);
});

test('test prints a ranked table and --json output', async () => {
  const r = await cli(['test', 'pip'], { working: { liara: 50, runflare: 20 } });
  assert.equal(r.code, 0);
  const lines = r.out.split('\n').filter((l) => /^\d+\s/.test(l));
  assert.match(lines[0], /runflare\s+OK\s+200\s+20 ms/);
  assert.match(lines[1], /liara\s+OK/);
  assert.match(lines[2], /FAIL: ENOTFOUND/);
  const j = JSON.parse((await cli(['test', 'yarn', '--json'], { working: { liara: 5 } })).out);
  assert.equal(j.yarn[0].name, 'liara');
  assert.equal((await cli(['test', 'pip'], { working: {} })).code, 1);
});

test('auto configures every detected tool and probes each registry once', async () => {
  const home = tmpdir();
  const r = await cli(['auto'], { home, installed: ['npm', 'pnpm', 'pip'], working: { liara: 10 } });
  assert.equal(r.code, 0, r.err);
  assert.match(fs.readFileSync(npmrc(home), 'utf8'), /liara/);
  assert.match(fs.readFileSync(path.join(home, '.config', 'pnpm', 'rc'), 'utf8'), /liara/);
  assert.match(fs.readFileSync(path.join(home, '.config', 'pip', 'pip.conf'), 'utf8'), /liara/);
  const npmProbes = r.probed.filter((n) => n === 'npmjs').length;
  assert.equal(npmProbes, 1, 'npm list probed once for npm + pnpm');
});

test('use npm default goes back to the official registry', async () => {
  const home = tmpdir();
  fs.writeFileSync(npmrc(home), `a=1\nregistry=${mirror('npm', 'liara').url}\n`);
  const r = await cli(['use', 'npm', 'default'], { home });
  assert.equal(r.code, 0, r.err);
  assert.equal(fs.readFileSync(npmrc(home), 'utf8'), 'a=1\n');
});

test('choosing the official registry with no config file creates nothing', async () => {
  const home = tmpdir();
  const r = await cli(['auto'], { home, installed: ['npm', 'pip'], working: { npmjs: 5, pypi: 5 } });
  assert.equal(r.code, 0, r.err);
  assert.match(r.out, /Already using npmjs/);
  assert.equal(fs.existsSync(npmrc(home)), false);
  assert.equal(fs.existsSync(path.join(home, '.config', 'pip', 'pip.conf')), false);
});

test('use docker without a name keeps the fastest 3 mirrors as fallbacks', async () => {
  const home = tmpdir();
  const root = tmpdir();
  const r = await cli(['use', 'docker'], { home, root, isRoot: true, working: { liara: 30, arvancloud: 10, runflare: 50, kernel: 70, dockerhub: 500 } });
  assert.equal(r.code, 0, r.err);
  const json = JSON.parse(fs.readFileSync(path.join(root, 'etc', 'docker', 'daemon.json'), 'utf8'));
  assert.deepEqual(json['registry-mirrors'], ['https://docker.arvancloud.ir', 'https://docker-mirror.liara.ir', 'https://mirror-docker.runflare.com']);
});

test('reset of an env tool keeps later edits to the shell profile', async () => {
  const home = tmpdir();
  const profile = path.join(home, '.bashrc');
  fs.writeFileSync(profile, 'alias ll=ls\n');
  const env = { SHELL: '/bin/bash' };
  await cli(['use', 'flutter', 'devneeds'], { home, env, installed: ['flutter'] });
  assert.match(fs.readFileSync(profile, 'utf8'), /PUB_HOSTED_URL/);
  fs.appendFileSync(profile, 'export EDITOR=vim\n');
  const r = await cli(['reset', 'flutter'], { home, env });
  assert.equal(r.code, 0, r.err);
  assert.equal(fs.readFileSync(profile, 'utf8'), 'alias ll=ls\nexport EDITOR=vim\n');
});
