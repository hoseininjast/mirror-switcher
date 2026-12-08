'use strict';
const { TOOLS, getTool } = require('../tools');
const { detectTool } = require('../context');
const { mirrorsFor, nameForUrl } = require('../mirrors');
const { probeAll } = require('../probe');
const { readConfig } = require('../change');

class UserError extends Error {}

function requireTool(id) {
  const adapter = getTool(id);
  if (!adapter) {
    throw new UserError(`Unknown tool "${id}". Supported: ${TOOLS.map((t) => t.id).join(', ')}`);
  }
  return adapter;
}

function detectedTools(ctx) {
  return TOOLS.filter((t) => detectTool(t, ctx).installed);
}

/** Current registry as configured in the tool's user/system config file. */
function currentSetting(adapter, ctx) {
  const file = adapter.configFile(ctx);
  const { content, error } = readConfig(file);
  if (error) return { file, error };
  let url = null;
  try {
    url = adapter.readUrl(content, { ...ctx, file });
  } catch (err) {
    return { file, error: err.message };
  }
  const list = mirrorsFor(ctx.allMirrors, adapter, ctx);
  const official = list.find((m) => m.official);
  const envUrl = adapter.envOverride ? adapter.envOverride(ctx) : null;
  return {
    file,
    exists: content != null,
    url,
    name: url ? nameForUrl(list, url) : (official ? official.name : null),
    isDefault: !url,
    defaultUrl: official ? official.url : null,
    envOverride: envUrl ? { name: adapter.envOverrideName, url: envUrl } : null,
  };
}

/** Probe results are cached per registry (and distro) so npm/yarn/pnpm probe once. */
async function probeFor(adapter, ctx, cache = new Map()) {
  const key = `${adapter.registry}:${adapter.registry === 'apt' ? ctx.distro : ''}`;
  if (!cache.has(key)) {
    const list = mirrorsFor(ctx.allMirrors, adapter, ctx);
    cache.set(key, probeAll(list, adapter, ctx));
  }
  return cache.get(key);
}

module.exports = { UserError, requireTool, detectedTools, currentSetting, probeFor };
