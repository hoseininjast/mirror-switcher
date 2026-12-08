# mirror-switcher

**English** · [فارسی](README.fa.md)

Switch npm, yarn, pnpm, pip, composer, Docker and apt to package mirrors that
actually work from your network, with one command. It was built for developers
in Iran, where the official registries are often slow, blocked or sanctioned.

```sh
npx mirror-switcher auto
```

<!-- Demo GIF placeholder: record `mirror-switcher test npm` + `mirror-switcher auto`
     and save it as docs/demo.gif, then replace this comment with:
     ![mirror-switcher demo](docs/demo.gif) -->
> 🎬 _Demo GIF coming soon._

## What it does

- **Tests mirrors from your connection.** It sends one small request to each
  mirror and shows a ranked table: HTTP status, latency, and whether it timed out.
- **Switches tools.** It edits the right config file for each tool, on Linux,
  macOS and Windows (apt is Linux only).
- **Is safe to try.** It backs up every file before changing it, tells you which
  file it touches, shows the changed lines, and supports `--dry-run` on every
  command. `reset` puts the original config back.
- **Never fails because of sudo.** Docker and apt configs belong to root. Instead
  of failing, it prepares the new file and prints the exact `sudo` command to run.
- **No telemetry.** The only network requests are the mirror probes. It has no
  runtime dependencies.

## Install

Requires Node.js 18 or newer. There is nothing to install: run it with `npx`:

```sh
npx mirror-switcher status
```

Or install it globally:

```sh
npm install -g mirror-switcher
```

> If npmjs.org itself is unreachable, add a mirror just for this one command:
> `npx --registry=https://mirror-npm.runflare.com/ mirror-switcher auto`

## Usage

```text
mirror-switcher status                  show installed tools and their current registry
mirror-switcher test [tool]             probe every mirror and print a ranked table
mirror-switcher use <tool> [mirror]     switch a tool (fastest working mirror if none given)
mirror-switcher use <tool> default      switch back to the official registry
mirror-switcher auto                    run `use` for every detected tool
mirror-switcher reset [tool]            restore the config from before the first change
mirror-switcher list [tool]             list the mirrors in mirrors.json
```

Tools: `npm`, `yarn`, `pnpm`, `pip`, `composer`, `docker`, `apt`

| Option | Meaning |
| --- | --- |
| `-n`, `--dry-run` | Show which files would change and how. Writes nothing, not even backups. |
| `--timeout <ms>` | Probe timeout per mirror (default 5000). |
| `--mirrors <file>` | Use your own mirror list instead of the bundled `mirrors.json`. |
| `--json` | Machine-readable output for `status`, `test` and `list`. |

### Examples

```sh
# Which mirrors work right now, fastest first?
mirror-switcher test pip

# Switch npm to the fastest working mirror
mirror-switcher use npm

# Switch to a specific mirror
mirror-switcher use composer runflare

# See what `auto` would do without changing anything
mirror-switcher auto --dry-run

# Undo everything mirror-switcher changed
mirror-switcher reset
```

Example output of `mirror-switcher test npm`:

```text
npm: probing mirrors (timeout 5000 ms)...
#  Mirror            Result           HTTP  Latency  Listed as            URL
-  ----------------  ---------------  ----  -------  -------------------  ------------------------------------------------
1  runflare          OK               200   41 ms    unverified           https://mirror-npm.runflare.com/
2  liara             OK               200   63 ms    unverified           https://package-mirror.liara.ir/repository/npm/
3  npmjs (official)  OK               200   812 ms   verified 2026-12-08  https://registry.npmjs.org/
4  ito               FAIL: timeout    -     -        unverified           https://archive.ito.gov.ir/npm/
```

_(Illustrative output: your results depend on your network.)_

### Docker and apt (root)

```text
$ mirror-switcher use docker liara

docker
  Note: "liara" is not verified in mirrors.json yet. Please report whether it works.
  File: /etc/docker/daemon.json
    -   "log-level": "warn"
    +   "log-level": "warn",
    +   "registry-mirrors": [
    +     "https://docker-mirror.liara.ir"
    +   ]
  Backup: /home/you/.mirror-switcher/backups/docker/2026-12-08T13-40-31-586Z__daemon.json (original, used by `reset`)
  /etc/docker/daemon.json needs root. The new version is ready at:
    /home/you/.mirror-switcher/staged/docker__daemon.json
  Run this to apply it:
    sudo cp /home/you/.mirror-switcher/staged/docker__daemon.json /etc/docker/daemon.json
  Then apply it:
    sudo systemctl restart docker
```

Running it with `sudo` instead edits the file directly. For apt, only the main
Ubuntu/Debian archive is replaced. Security updates, `ports.ubuntu.com` and
third-party repositories (Docker, PPAs, …) are left alone.

## Which files are changed

| Tool | File | Setting |
| --- | --- | --- |
| npm | `~/.npmrc` (or `$NPM_CONFIG_USERCONFIG`) | `registry=` |
| yarn 1 | `~/.yarnrc` | `registry "…"` |
| yarn 2+ | `~/.yarnrc.yml` | `npmRegistryServer:` |
| pnpm | `~/.config/pnpm/rc` · macOS `~/Library/Preferences/pnpm/rc` · Windows `%LOCALAPPDATA%\pnpm\config\rc` | `registry=` |
| pip | `~/.config/pip/pip.conf` · macOS `~/Library/Application Support/pip/pip.conf` · Windows `%APPDATA%\pip\pip.ini` (or `$PIP_CONFIG_FILE`) | `[global] index-url` |
| composer | `$COMPOSER_HOME/config.json` (`~/.composer` or `~/.config/composer`, Windows `%APPDATA%\Composer`) | `repositories.packagist` |
| docker | Linux `/etc/docker/daemon.json` · Docker Desktop `~/.docker/daemon.json` | `registry-mirrors` |
| apt | `/etc/apt/sources.list.d/ubuntu.sources` / `debian.sources`, or `/etc/apt/sources.list` | archive URIs |

`status` warns you when an environment variable such as `PIP_INDEX_URL` or
`NPM_CONFIG_REGISTRY` overrides the file.

### Backups and reset

Before every change, the current file is copied to
`~/.mirror-switcher/backups/<tool>/` (set `MIRROR_SWITCHER_HOME` to use another
folder). The first backup for each tool is remembered as the *original*.
`mirror-switcher reset [tool]` restores it. If the file did not exist before,
reset deletes it.

## The mirror list

All mirrors live in [`mirrors.json`](mirrors.json), which anyone can edit.
Each entry has the tool, a short name, the URL, the maintainer, a link to the
page that documents it, and `verified` / `lastVerified`.

**About `verified`:** the first version of this list was compiled from provider
documentation and community lists, from a network outside Iran. Most Iranian
mirrors only answer from Iranian IP addresses, so none of them could be checked
and all are marked `"verified": false`. If you are in Iran, running
`node scripts/verify-mirrors.js --write` and sending a pull request is the most
useful contribution you can make. See [CONTRIBUTING.md](CONTRIBUTING.md).

Mirrors are run by third parties. A mirror can serve whatever it wants, so only
use providers you trust. npm, yarn and pnpm still check downloaded packages
against the integrity hashes in your lockfile. pip only does that when you
use `--require-hashes`.

## Contributing

New mirror, broken mirror, or a fix? See [CONTRIBUTING.md](CONTRIBUTING.md), or
open an issue with the *New mirror* or *Broken mirror* template.

```sh
npm install
npm test
npm run validate:mirrors
```

## License

[MIT](LICENSE)
