# Contributing

Thanks for helping. The most valuable contributions are **mirror updates from
people inside Iran**, because most Iranian mirrors only answer requests from
Iranian IP addresses.

## Adding a mirror

1. **Find a source.** Every entry must link to a page that documents the exact
   URL: the provider's own docs (best), an official list such as
   [Launchpad's Ubuntu mirrors](https://launchpad.net/ubuntu/+archivemirrors),
   or a well-known community list. Do not guess URLs.
2. **Check that it works from your network:**

   ```sh
   # add the entry to mirrors.json first (with "verified": false), then:
   node bin/mirror-switcher.js test <tool>
   ```

   The probe each tool uses:

   | tool | request | counts as working |
   | --- | --- | --- |
   | npm (yarn, pnpm) | `GET <url>is-number` | 200 |
   | pip | `GET <url>pip/` | 200 |
   | composer | `GET <url>packages.json` | 200 |
   | go | `GET <url>github.com/google/uuid/@v/list` | 200 |
   | cargo | `GET <url>config.json` (sparse index) | 200 |
   | gem (bundler) | `GET <url>specs.4.8.gz` | 200 |
   | nuget | `GET <url>` (the v3 `index.json`) | 200 |
   | maven | `GET <url>junit/junit/4.13.2/junit-4.13.2.pom` | 200 |
   | gradle | `GET <url>androidx/annotation/annotation/1.7.0/annotation-1.7.0.pom` | 200 |
   | flutter | `GET <url>api/packages/http` | 200 |
   | huggingface | `GET <url>api/models/gpt2` | 200 |
   | node (nvm) | `GET <url>index.json` | 200 |
   | docker | `GET <url>v2/` | 200 or 401 |
   | apt | `GET <url>dists/<codename>/Release` | 200 |
   | alpine | `GET <url>latest-stable/main/x86_64/APKINDEX.tar.gz` | 200 |

3. **Add an entry** to [`mirrors.json`](mirrors.json). Keep entries grouped by tool:

   ```json
   {
     "tool": "npm",
     "name": "example",
     "url": "https://npm.example.ir/",
     "maintainer": "Example Hosting",
     "source": "https://example.ir/docs/npm-mirror",
     "verified": true,
     "lastVerified": "2026-12-08"
   }
   ```

   | field | rule |
   | --- | --- |
   | `tool` | `npm` (also used by yarn and pnpm), `pip`, `composer`, `go`, `cargo`, `gem` (also bundler), `nuget`, `maven`, `gradle`, `flutter`, `huggingface`, `node` (nvm/fnm/n), `docker`, `apt` or `alpine` |
   | `name` | lowercase letters, digits and `-`; unique per tool. Users type it: `mirror-switcher use npm example` |
   | `url` | exactly what goes into the tool's config, **ending with `/`**. pip: the `/simple/` index. nuget: the v3 service index ending in `index.json`. cargo: the sparse index root (without `sparse+`). gradle: a repository that serves Google Maven *and* Maven Central. docker: the registry root. apt/alpine: the archive root (the folder that contains `dists/` or `v3.xx/`) |
   | `storageUrl` | flutter only: `FLUTTER_STORAGE_BASE_URL`; `url` is `PUB_HOSTED_URL` |
   | `maintainer` | who runs it |
   | `source` | `https://` link that documents this URL |
   | `verified` | `true` only if **you** probed it and it worked |
   | `lastVerified` | date of that probe (`YYYY-MM-DD`), or `null` |
   | `distro` | apt only: `ubuntu` or `debian` |
   | `official` | only for the upstream default registry; do not add new ones |
   | `notes` | optional free text |

4. **Validate and test:**

   ```sh
   npm install
   npm run validate:mirrors
   npm test
   ```

   CI runs the same checks on every pull request. The [schema](mirrors.schema.json)
   rejects unknown fields, bad URLs, a missing `distro` for apt, duplicate names
   and dates in the future.

5. **Open a pull request.** Say where you tested from (city and ISP is enough;
   never post your IP) and paste the `test` output.

## Verifying the whole list

From an Iranian connection:

```sh
node scripts/verify-mirrors.js            # report only
node scripts/verify-mirrors.js --write    # also set verified/lastVerified for mirrors that answered
git diff mirrors.json                     # review before committing
```

The script never marks a mirror as failed, because a failure from one ISP does
not mean it is down for everyone. Report broken mirrors with the
**Broken mirror** issue template instead. A mirror that several people report
broken for more than a few weeks will be removed.

## Code changes

- Node.js 18+, CommonJS, **no runtime dependencies**. Discuss a new dependency
  in an issue before adding it.
- The only network code is `src/probe.js`. Do not add telemetry, update checks
  or any other network calls.
- Every file change goes through `applyChange` in `src/change.js`: it names the
  file, respects `--dry-run`, makes the backup and handles sudo.
- Tests use the built-in `node:test` runner: `npm test`. Tests must not touch
  the real home folder or the network (except `127.0.0.1`).
- Keep commits small and focused.

## Code of conduct

Be kind. Many contributors work on unreliable connections and under
restrictions; assume good faith.
