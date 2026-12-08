'use strict';
// Some tools are configured only through environment variables (Flutter's
// PUB_HOSTED_URL, Hugging Face's HF_ENDPOINT, nvm's NVM_NODEJS_ORG_MIRROR).
// For those we keep a clearly marked block in the user's shell profile:
//
//   # >>> mirror-switcher flutter >>>
//   export PUB_HOSTED_URL="https://..."
//   # <<< mirror-switcher flutter <<<
//
// Each tool owns its own block, and `reset` only puts that block back, so
// other edits to the profile (yours or another tool's) are kept.
const fs = require('fs');
const path = require('path');

function shellKind(ctx) {
  const sh = path.basename(ctx.env.SHELL || '');
  if (sh.includes('zsh')) return 'zsh';
  if (sh.includes('fish')) return 'fish';
  if (sh.includes('bash')) return 'bash';
  return 'sh';
}

function profilePath(ctx) {
  if (ctx.env.MIRROR_SWITCHER_PROFILE) return ctx.env.MIRROR_SWITCHER_PROFILE;
  switch (shellKind(ctx)) {
    case 'zsh': return path.join(ctx.env.ZDOTDIR || ctx.home, '.zshrc');
    case 'fish': return path.join(ctx.env.XDG_CONFIG_HOME || path.join(ctx.home, '.config'), 'fish', 'conf.d', 'mirror-switcher.fish');
    case 'bash': return path.join(ctx.home, ctx.platform === 'darwin' ? '.bash_profile' : '.bashrc');
    default: return path.join(ctx.home, '.profile');
  }
}

const markers = (id) => [`# >>> mirror-switcher ${id} >>>`, `# <<< mirror-switcher ${id} <<<`];

/** Split content into [before, block|null, after]. */
function findBlock(content, id) {
  if (!content) return [content || '', null, ''];
  const [start, end] = markers(id);
  const s = content.indexOf(start);
  if (s === -1) return [content, null, ''];
  const e = content.indexOf(end, s);
  if (e === -1) return [content, null, ''];
  let stop = e + end.length;
  if (content[stop] === '\r') stop++;
  if (content[stop] === '\n') stop++;
  return [content.slice(0, s), content.slice(s, stop), content.slice(stop)];
}

function renderBlock(id, vars, fish) {
  const [start, end] = markers(id);
  const lines = vars.map(([k, v]) => (fish ? `set -gx ${k} "${v}"` : `export ${k}="${v}"`));
  return [start, ...lines, end].join('\n') + '\n';
}

function readVar(block, key) {
  if (!block) return null;
  const re = new RegExp(`^\\s*(?:export\\s+${key}=|set\\s+-gx\\s+${key}\\s+)["']?([^"'\\n]*)["']?\\s*$`, 'm');
  const m = block.match(re);
  return m ? m[1] : null;
}

function setBlock(content, id, block) {
  const [before, , after] = findBlock(content, id);
  let head = before;
  // Removing: also drop the blank separator line we put in front of the block.
  if (!block && head.endsWith('\n\n')) head = head.slice(0, -1);
  if (block && head && !head.endsWith('\n')) head += '\n';
  if (block && head.trim() !== '' && !head.endsWith('\n\n')) head += '\n';
  const out = head + (block || '') + after;
  return out.replace(/\n{3,}$/, '\n\n');
}

/**
 * Build an adapter for an env-var based tool.
 * opts: id, label, registry, bins, vars(mirror) -> [[NAME, value], ...], probe, detect?
 */
function envTool(opts) {
  const primary = (mirror) => opts.vars(mirror)[0][0];
  return {
    id: opts.id,
    label: opts.label || opts.id,
    registry: opts.registry,
    bins: opts.bins,
    platforms: ['linux', 'darwin'],
    detect: opts.detect,
    configFile: profilePath,
    readUrl(content) {
      const [, block] = findBlock(content, opts.id);
      const key = opts.vars({ url: 'x/', storageUrl: 'x/' })[0][0];
      const v = readVar(block, key);
      return v ? v.replace(/\/*$/, '/') : null;
    },
    writeUrl(content, mirror, ctx) {
      const block = mirror.official ? null : renderBlock(opts.id, opts.vars(mirror), shellKind(ctx) === 'fish');
      return setBlock(content || '', opts.id, block);
    },
    /** reset: put back only this tool's block as it was originally. */
    restore(current, original) {
      const [, origBlock] = findBlock(original, opts.id);
      const out = setBlock(current || '', opts.id, origBlock);
      return original == null && out.trim() === '' ? null : out;
    },
    envOverride(ctx) {
      const key = primary({ url: 'x/', storageUrl: 'x/' });
      return ctx.env[key] || null;
    },
    get envOverrideName() { return opts.vars({ url: 'x/', storageUrl: 'x/' })[0][0]; },
    probe: opts.probe,
    afterChange: (ctx) => [`Open a new terminal, or run: source ${profilePath(ctx)}`],
  };
}

const noSlash = (u) => String(u).replace(/\/+$/, '');

module.exports = { envTool, profilePath, shellKind, findBlock, renderBlock, setBlock, readVar, noSlash, exists: fs.existsSync };
