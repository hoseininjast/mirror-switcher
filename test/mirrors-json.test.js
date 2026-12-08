'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { validate } = require('../scripts/validate-mirrors');

const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'mirrors.json'), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(data));

test('mirrors.json is valid', () => {
  assert.deepEqual(validate(data), []);
});

test('every tool has exactly one official entry (apt: one per distro)', () => {
  for (const key of ['npm', 'pip', 'composer', 'docker', 'apt/ubuntu', 'apt/debian']) {
    const [tool, distro] = key.split('/');
    const n = data.mirrors.filter((m) => m.tool === tool && m.official && (!distro || m.distro === distro)).length;
    assert.equal(n, 1, key);
  }
});

test('validator rejects bad entries', () => {
  const cases = [
    [(d) => { d.mirrors[1].url = 'ftp://x/'; }, /url/],
    [(d) => { d.mirrors[1].url = 'https://no-trailing-slash'; }, /url/],
    [(d) => { delete d.mirrors[1].source; }, /source/],
    [(d) => { d.mirrors[1].tool = 'gradle'; }, /tool/],
    [(d) => { d.mirrors[2].name = d.mirrors[1].name; }, /duplicate name/],
    [(d) => { d.mirrors[1].verified = true; d.mirrors[1].lastVerified = null; }, /lastVerified/],
    [(d) => { d.mirrors[1].lastVerified = '2026-02-30'; }, /not a real date/],
    [(d) => { d.mirrors[1].lastVerified = '2999-01-01'; }, /future/],
    [(d) => { delete d.mirrors.find((m) => m.tool === 'apt').distro; }, /distro/],
    [(d) => { d.mirrors[1].extra = 1; }, /additional/],
  ];
  for (const [mutate, re] of cases) {
    const d = clone();
    mutate(d);
    const errors = validate(d);
    assert.ok(errors.some((e) => re.test(e)), `${re} not in ${JSON.stringify(errors)}`);
  }
});
