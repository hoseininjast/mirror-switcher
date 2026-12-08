#!/usr/bin/env node
'use strict';

const major = Number(process.versions.node.split('.')[0]);
if (major < 18) {
  process.stderr.write(`mirror-switcher needs Node.js 18 or newer (you have ${process.versions.node}).\n`);
  process.exit(1);
}

require('../src/cli').run(process.argv.slice(2)).then((code) => {
  process.exitCode = code;
});
