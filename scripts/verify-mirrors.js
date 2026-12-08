#!/usr/bin/env node
'use strict';
// For maintainers: probe every mirror in mirrors.json from *your* network and,
// with --write, set verified/lastVerified for the ones that answered.
//
//   node scripts/verify-mirrors.js            # report only
//   node scripts/verify-mirrors.js --write    # also update mirrors.json
//
// A mirror that fails is never marked unverified automatically, because many
// Iranian mirrors only answer from Iranian IPs; open a "broken mirror" issue instead.
const fs = require('fs');
const path = require('path');
const { probeMirror, mapLimit } = require('../src/probe');
const { TOOLS } = require('../src/tools');

const file = path.join(__dirname, '..', 'mirrors.json');
const write = process.argv.includes('--write');
const timeoutArg = process.argv.find((a) => a.startsWith('--timeout='));
const timeout = timeoutArg ? Number(timeoutArg.split('=')[1]) : 8000;

const adapterFor = (tool) => TOOLS.find((t) => (t.registry || t.id) === tool);

async function main() {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const today = new Date().toISOString().slice(0, 10);
  const results = await mapLimit(data.mirrors, 8, (m) =>
    probeMirror(m, adapterFor(m.tool), { timeout, distro: null, codename: null }));
  let ok = 0;
  for (const r of results) {
    const m = r.mirror;
    const label = `${m.tool}/${m.name}`.padEnd(28);
    if (r.ok) {
      ok++;
      console.log(`OK    ${label} ${String(r.status).padEnd(4)} ${Math.round(r.ms)} ms  ${r.url}`);
      if (write) {
        m.verified = true;
        m.lastVerified = today;
      }
    } else {
      console.log(`FAIL  ${label} ${String(r.status ?? '-').padEnd(4)} ${r.error || ''}  ${r.url}`);
    }
  }
  console.log(`\n${ok}/${results.length} mirrors answered.`);
  if (write) {
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
    console.log(`Updated ${file}. Review the diff before committing.`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
