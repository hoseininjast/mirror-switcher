#!/usr/bin/env node
'use strict';
// Validates mirrors.json against mirrors.schema.json plus a few rules a
// JSON schema cannot express. Used by CI and `npm run validate:mirrors`.
const fs = require('fs');
const path = require('path');
const Ajv = require('ajv');

const root = path.join(__dirname, '..');
const file = process.argv[2] || path.join(root, 'mirrors.json');

function validate(data, today = new Date()) {
  const schema = JSON.parse(fs.readFileSync(path.join(root, 'mirrors.schema.json'), 'utf8'));
  const ajv = new Ajv({ allErrors: true, strict: false });
  const check = ajv.compile(schema);
  const errors = [];
  if (!check(data)) {
    for (const e of check.errors) {
      errors.push(`${e.instancePath || '(root)'} ${e.message}`);
    }
    return errors;
  }
  const seen = new Set();
  const seenUrl = new Set();
  const officialPerTool = {};
  const todayStr = today.toISOString().slice(0, 10);
  data.mirrors.forEach((m, i) => {
    const where = `/mirrors/${i} (${m.tool}/${m.name})`;
    const key = `${m.tool}/${m.name}`;
    if (seen.has(key)) errors.push(`${where} duplicate name for tool ${m.tool}`);
    seen.add(key);
    const urlKey = `${m.tool} ${m.url.toLowerCase()}`;
    if (seenUrl.has(urlKey)) errors.push(`${where} duplicate url ${m.url}`);
    seenUrl.add(urlKey);
    if (m.lastVerified) {
      const d = new Date(m.lastVerified + 'T00:00:00Z');
      if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== m.lastVerified) {
        errors.push(`${where} lastVerified is not a real date: ${m.lastVerified}`);
      } else if (m.lastVerified > todayStr) {
        errors.push(`${where} lastVerified is in the future: ${m.lastVerified}`);
      }
    }
    if (m.official) {
      const k = m.tool === 'apt' ? `apt/${m.distro}` : m.tool;
      if (officialPerTool[k]) errors.push(`${where} more than one official entry for ${k}`);
      officialPerTool[k] = true;
    }
  });
  return errors;
}

module.exports = { validate };

if (require.main === module) {
  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    console.error(`Cannot read ${file}: ${err.message}`);
    process.exit(1);
  }
  const errors = validate(data);
  if (errors.length) {
    console.error(`${file} is invalid:`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  const counts = {};
  for (const m of data.mirrors) counts[m.tool] = (counts[m.tool] || 0) + 1;
  const verified = data.mirrors.filter((m) => m.verified).length;
  console.log(`${file} is valid: ${data.mirrors.length} mirrors (${verified} verified)`);
  console.log('  ' + Object.entries(counts).map(([k, v]) => `${k}: ${v}`).join(', '));
}
