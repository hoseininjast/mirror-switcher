'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { mirror, mirrors } = require('./helpers');
const go = require('../src/tools/go');
const cargo = require('../src/tools/cargo');
const gem = require('../src/tools/gem');
const bundler = require('../src/tools/bundler');
const nuget = require('../src/tools/nuget');
const maven = require('../src/tools/maven');
const gradle = require('../src/tools/gradle');
const alpine = require('../src/tools/alpine');
const flutter = require('../src/tools/flutter');
const nvm = require('../src/tools/nvm');
const docker = require('../src/tools/docker');
const { getTool } = require('../src/tools');

const ctxBash = { env: { SHELL: '/bin/bash' }, home: '/h', platform: 'linux' };

test('go: writes GOPROXY with ,direct and without a trailing slash', () => {
  const m = mirror('go', 'runflare');
  const out = go.writeUrl('GOFLAGS=-mod=mod\n', m);
  assert.equal(out, 'GOFLAGS=-mod=mod\nGOPROXY=https://mirror-go.runflare.com,direct\n');
  assert.equal(go.readUrl(out), m.url);
  assert.equal(go.writeUrl(out, mirror('go', 'golang')), 'GOFLAGS=-mod=mod\n');
  assert.equal(go.readUrl('GOPROXY=direct\n'), null);
  assert.equal(go.configFile({ env: {}, home: '/h', platform: 'linux' }), path.join('/h', '.config', 'go', 'env'));
  assert.equal(go.configFile({ env: { GOENV: '/x/env' }, home: '/h', platform: 'linux' }), '/x/env');
});

test('cargo: replace-with goes inside [source.crates-io] (regression)', () => {
  const m = mirror('cargo', 'iranserver');
  const out = cargo.writeUrl(null, m);
  assert.equal(out, '[source.crates-io]\nreplace-with = "mirror-switcher"\n\n[source.mirror-switcher]\nregistry = "sparse+https://crates.iranserver.com/"\n');
  assert.equal(cargo.readUrl(out), m.url);
});

test('cargo: keeps other settings, switches mirrors, and official removes only ours', () => {
  const before = '[net]\ngit-fetch-with-cli = true\n';
  const a = cargo.writeUrl(before, mirror('cargo', 'iranserver'));
  const b = cargo.writeUrl(a, mirror('cargo', 'devneeds'));
  assert.equal(cargo.readUrl(b), 'https://cargo.devneeds.ir/');
  assert.equal((b.match(/replace-with/g) || []).length, 1);
  assert.equal(cargo.writeUrl(b, mirror('cargo', 'crates-io')), before);
  const own = '[source.crates-io]\nreplace-with = "vendored"\n\n[source.vendored]\ndirectory = "vendor"\n';
  assert.equal(cargo.writeUrl(own, mirror('cargo', 'crates-io')), own, 'a replace-with you set yourself is kept');
});

test('gem: .gemrc :sources: list', () => {
  const m = mirror('gem', 'iranserver');
  const out = gem.writeUrl('---\ngem: --no-document\n:sources:\n- https://rubygems.org/\n', m);
  assert.equal(out, `---\ngem: --no-document\n:sources:\n- ${m.url}\n`);
  assert.equal(gem.readUrl(out), m.url);
  assert.equal(gem.writeUrl(out, mirror('gem', 'rubygems')), '---\ngem: --no-document\n');
});

test('bundler: mirror for rubygems.org', () => {
  const m = mirror('gem', 'iranserver');
  const out = bundler.writeUrl(null, m);
  assert.equal(out, `---\nBUNDLE_MIRROR__HTTPS://RUBYGEMS__ORG/: "${m.url}"\n`);
  assert.equal(bundler.readUrl(out), m.url);
  assert.equal(bundler.writeUrl(out, mirror('gem', 'rubygems')), '---\n');
});

test('nuget: creates a config, or repoints only the nuget.org source', () => {
  const m = mirror('nuget', 'liara');
  const fresh = nuget.writeUrl(null, m);
  assert.match(fresh, /<add key="nuget\.org" value="https:\/\/package-mirror\.liara\.ir\/repository\/nuget\/index\.json" protocolVersion="3" \/>/);
  assert.equal(nuget.readUrl(fresh), m.url);
  const existing = '<?xml version="1.0"?>\n<configuration>\n  <packageSources>\n    <add key="nuget.org" value="https://api.nuget.org/v3/index.json" protocolVersion="3" />\n    <add key="corp" value="https://corp/nuget" />\n  </packageSources>\n</configuration>\n';
  const out = nuget.writeUrl(existing, m);
  assert.equal(nuget.readUrl(out), m.url);
  assert.match(out, /key="corp" value="https:\/\/corp\/nuget"/);
  const noSrc = nuget.writeUrl('<configuration>\n</configuration>\n', m);
  assert.equal(nuget.readUrl(noSrc), m.url);
});

test('maven: adds a mirrorOf=central entry, keeps other mirrors, official removes ours', () => {
  const m = mirror('maven', 'runflare');
  const fresh = maven.writeUrl(null, m);
  assert.match(fresh, /<mirrorOf>central<\/mirrorOf>/);
  assert.equal(maven.readUrl(fresh), m.url);
  const other = '<settings>\n  <mirrors>\n    <mirror>\n      <id>corp</id>\n      <url>https://corp/m2</url>\n      <mirrorOf>corp-repo</mirrorOf>\n    </mirror>\n  </mirrors>\n</settings>\n';
  const a = maven.writeUrl(other, m);
  const b = maven.writeUrl(a, mirror('maven', 'kargadan'));
  assert.equal(maven.readUrl(b), mirror('maven', 'kargadan').url);
  assert.equal((b.match(/mirror-switcher<\/id>/g) || []).length, 1);
  assert.equal(maven.writeUrl(b, mirror('maven', 'central')), other);
  assert.equal(maven.readUrl(maven.writeUrl('<settings>\n</settings>\n', m)), m.url);
});

test('gradle: init script per mirror, official deletes it', () => {
  const m = mirror('gradle', 'myket');
  const s = gradle.writeUrl(null, m);
  assert.match(s, /def MIRROR_SWITCHER_URL = 'https:\/\/maven\.myket\.ir\/'/);
  assert.match(s, /addFirst/);
  assert.equal(gradle.readUrl(s), m.url);
  assert.equal(gradle.writeUrl(s, mirror('gradle', 'google')), null);
  assert.equal(gradle.configFile({ env: {}, home: '/h' }), path.join('/h', '.gradle', 'init.d', 'mirror-switcher.gradle'));
  assert.equal(gradle.configFile({ env: { GRADLE_USER_HOME: '/g' }, home: '/h' }), path.join('/g', 'init.d', 'mirror-switcher.gradle'));
});

test('alpine: replaces the CDN prefix, keeps version, tags and other repos', () => {
  const ctx = { allMirrors: mirrors };
  const before = 'https://dl-cdn.alpinelinux.org/alpine/v3.20/main\n@edge https://dl-cdn.alpinelinux.org/alpine/edge/testing\n#https://dl-cdn.alpinelinux.org/alpine/v3.20/community\nhttps://packages.example.com/alpine/v3.20/main\n';
  const m = mirror('alpine', 'arvancloud');
  const out = alpine.writeUrl(before, m, ctx);
  assert.equal(out, 'https://mirror.arvancloud.ir/alpine/v3.20/main\n@edge https://mirror.arvancloud.ir/alpine/edge/testing\n#https://dl-cdn.alpinelinux.org/alpine/v3.20/community\nhttps://packages.example.com/alpine/v3.20/main\n');
  assert.equal(alpine.readUrl(out, ctx), m.url);
  const back = alpine.writeUrl(out, mirror('alpine', 'alpine-cdn'), ctx);
  assert.equal(back, before);
});

test('flutter: env block in the shell profile, reset puts back only that block', () => {
  const m = mirror('flutter', 'devneeds');
  const original = 'alias ll="ls -l"\n';
  const out = flutter.writeUrl(original, m, ctxBash);
  assert.match(out, /export PUB_HOSTED_URL="https:\/\/dart\.devneeds\.ir"/);
  assert.match(out, /export FLUTTER_STORAGE_BASE_URL="https:\/\/flutter\.devneeds\.ir"/);
  assert.equal(flutter.readUrl(out), m.url);
  const userEdited = out + 'export EDITOR=vim\n';
  assert.equal(flutter.restore(userEdited, original), 'alias ll="ls -l"\nexport EDITOR=vim\n');
  assert.equal(flutter.writeUrl(out, mirror('flutter', 'pubdev'), ctxBash), original);
});

test('env tools: profile per shell, fish syntax', () => {
  assert.equal(flutter.configFile({ env: { SHELL: '/bin/zsh' }, home: '/h', platform: 'linux' }), path.join('/h', '.zshrc'));
  assert.equal(flutter.configFile({ env: { SHELL: '/bin/bash' }, home: '/h', platform: 'darwin' }), path.join('/h', '.bash_profile'));
  const fish = { env: { SHELL: '/usr/bin/fish' }, home: '/h', platform: 'linux' };
  assert.equal(flutter.configFile(fish), path.join('/h', '.config', 'fish', 'conf.d', 'mirror-switcher.fish'));
  assert.match(nvm.writeUrl('', mirror('node', 'runflare'), fish), /set -gx NVM_NODEJS_ORG_MIRROR "https:\/\/mirror-nodejs\.runflare\.com\/dist"/);
});

test('docker: several mirrors in order when fallbacks are given', () => {
  const out = docker.writeUrl('{}', mirror('docker', 'liara'), { extraMirrors: [mirror('docker', 'arvancloud'), mirror('docker', 'runflare')] });
  assert.deepEqual(JSON.parse(out)['registry-mirrors'], ['https://docker-mirror.liara.ir', 'https://docker.arvancloud.ir', 'https://mirror-docker.runflare.com']);
});

test('tool aliases', () => {
  for (const [a, id] of [['golang', 'go'], ['rust', 'cargo'], ['android', 'gradle'], ['dart', 'flutter'], ['hf', 'huggingface'], ['dotnet', 'nuget'], ['apk', 'alpine'], ['node', 'nvm']]) {
    assert.equal(getTool(a).id, id, a);
  }
});
