'use strict';
const path = require('path');
const { createContext } = require('./context');
const { UserError } = require('./commands/shared');

const pkg = require('../package.json');

const HELP = `mirror-switcher ${pkg.version}
Switch package managers to mirrors that work from your network.

Usage:
  mirror-switcher status                  show installed tools and their current registry
  mirror-switcher test [tool]             probe every mirror and print a ranked table
  mirror-switcher use <tool> [mirror]     switch a tool (fastest working mirror if none given)
  mirror-switcher use <tool> default      switch back to the official registry
  mirror-switcher auto                    run \`use\` for every detected tool
  mirror-switcher reset [tool]            restore the config from before the first change
  mirror-switcher list [tool]             list the mirrors in mirrors.json

Tools: npm, yarn, pnpm, nvm, pip, huggingface, composer, go, cargo, gem,
       bundler, nuget, maven, gradle, flutter, docker, apt, alpine

Options:
  -n, --dry-run        show which files would change and how, write nothing
      --timeout <ms>   probe timeout per mirror (default 5000)
      --mirrors <file> use another mirror list instead of the bundled mirrors.json
      --json           machine-readable output (status, test, list)
  -h, --help           show this help
  -v, --version        show the version

Backups are kept in ~/.mirror-switcher (override with MIRROR_SWITCHER_HOME).
No telemetry: the only network requests are the mirror probes.`;

function parseArgs(argv) {
  const opts = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const [flag, inline] = a.startsWith('--') && a.includes('=') ? [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)] : [a, undefined];
    const value = () => {
      if (inline !== undefined) return inline;
      if (i + 1 >= argv.length) throw new UserError(`${flag} needs a value`);
      return argv[++i];
    };
    switch (flag) {
      case '-n': case '--dry-run': opts.dryRun = true; break;
      case '--json': opts.json = true; break;
      case '-h': case '--help': opts.help = true; break;
      case '-v': case '--version': opts.version = true; break;
      case '--timeout': {
        const n = Number(value());
        if (!Number.isFinite(n) || n <= 0) throw new UserError('--timeout must be a positive number of milliseconds');
        opts.timeout = n;
        break;
      }
      case '--mirrors': opts.mirrorsFile = path.resolve(value()); break;
      default:
        if (a.startsWith('-') && a !== '-') throw new UserError(`Unknown option ${a}. See --help.`);
        opts._.push(a);
    }
  }
  return opts;
}

async function list(ctx, toolId) {
  const { requireTool } = require('./commands/shared');
  const { table } = require('./output');
  const registry = toolId ? requireTool(toolId).registry : null;
  const rows = ctx.allMirrors.filter((m) => !registry || m.tool === registry);
  if (ctx.json) {
    ctx.out(JSON.stringify(rows, null, 2));
    return 0;
  }
  ctx.out(table(['Tool', 'Name', 'URL', 'Maintainer', 'Verified'], rows.map((m) => [
    m.tool + (m.distro ? `/${m.distro}` : ''), m.name + (m.official ? ' (official)' : ''), m.url, m.maintainer,
    m.verified ? m.lastVerified : 'no',
  ])));
  return 0;
}

async function run(argv, io = {}) {
  let opts;
  const err = io.stderr || process.stderr;
  try {
    opts = parseArgs(argv);
  } catch (e) {
    err.write(`Error: ${e.message}\n`);
    return 2;
  }
  const out = io.stdout || process.stdout;
  if (opts.version) { out.write(pkg.version + '\n'); return 0; }
  const [cmd, ...rest] = opts._;
  if (opts.help || !cmd || cmd === 'help') { out.write(HELP + '\n'); return opts.help || cmd === 'help' ? 0 : 1; }

  try {
    const ctx = createContext({ ...io.context, ...opts });
    if (ctx.dryRun && !ctx.json) ctx.out(ctx.colors.yellow('Dry run: no files will be changed.'));
    switch (cmd) {
      case 'status': return await require('./commands/status')(ctx);
      case 'test': return await require('./commands/test')(ctx, rest[0]);
      case 'use': return await require('./commands/use')(ctx, rest[0], rest[1]);
      case 'auto': return await require('./commands/auto')(ctx);
      case 'reset': return await require('./commands/reset')(ctx, rest[0]);
      case 'list': case 'ls': return await list(ctx, rest[0]);
      default:
        err.write(`Unknown command "${cmd}". See --help.\n`);
        return 2;
    }
  } catch (e) {
    if (e instanceof UserError || (e && !e.stack)) {
      err.write(`Error: ${e.message}\n`);
    } else {
      err.write(`Error: ${e.message}\n`);
      if (process.env.MIRROR_SWITCHER_DEBUG) err.write(e.stack + '\n');
    }
    return 1;
  }
}

module.exports = { run, parseArgs, HELP };
