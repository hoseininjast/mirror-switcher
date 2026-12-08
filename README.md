<p align="center">
  <img src="https://raw.githubusercontent.com/hoseininjast/mirror-switcher/main/docs/logo.svg" alt="mirror-switcher logo" width="112" height="112">
</p>

<h1 align="center">mirror-switcher</h1>

<p align="center">
  <b>One command to move 18 package managers (npm, pip, Go, Cargo, Gradle/Android, Flutter, Docker, apt and more) to mirrors that work from your network.</b><br>
  Built for developers in Iran, where the official registries are often slow, blocked or sanctioned.
</p>

<p align="center"><b>English</b> · <a href="README.fa.md">فارسی</a></p>

<p align="center">
  <a href="https://www.npmjs.com/package/mirror-switcher"><img alt="npm version" src="https://img.shields.io/npm/v/mirror-switcher?color=14b8a6&logo=npm&label=npm"></a>
  <a href="https://www.npmjs.com/package/mirror-switcher"><img alt="npm downloads" src="https://img.shields.io/npm/dm/mirror-switcher?color=0ea5e9&label=downloads"></a>
  <a href="https://github.com/hoseininjast/mirror-switcher/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/hoseininjast/mirror-switcher/ci.yml?branch=main&label=CI&logo=githubactions&logoColor=white"></a>
  <img alt="Node.js 18+" src="https://img.shields.io/node/v/mirror-switcher?color=339933&logo=nodedotjs&logoColor=white">
  <img alt="zero dependencies" src="https://img.shields.io/badge/dependencies-0-4f46e5">
  <img alt="no telemetry" src="https://img.shields.io/badge/telemetry-none-4f46e5">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/github/license/hoseininjast/mirror-switcher?color=6366f1"></a>
</p>

<p align="center">
  <img alt="npm" src="https://img.shields.io/badge/npm-CB3837?style=for-the-badge&logo=npm&logoColor=white">
  <img alt="Yarn" src="https://img.shields.io/badge/Yarn-2C8EBB?style=for-the-badge&logo=yarn&logoColor=white">
  <img alt="pnpm" src="https://img.shields.io/badge/pnpm-F69220?style=for-the-badge&logo=pnpm&logoColor=white">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-5FA04E?style=for-the-badge&logo=nodedotjs&logoColor=white">
  <img alt="pip" src="https://img.shields.io/badge/pip-3775A9?style=for-the-badge&logo=pypi&logoColor=white">
  <img alt="Hugging Face" src="https://img.shields.io/badge/Hugging_Face-FFD21E?style=for-the-badge&logo=huggingface&logoColor=black">
  <img alt="Composer" src="https://img.shields.io/badge/Composer-885630?style=for-the-badge&logo=composer&logoColor=white">
  <img alt="Go" src="https://img.shields.io/badge/Go-00ADD8?style=for-the-badge&logo=go&logoColor=white">
  <br>
  <img alt="Cargo" src="https://img.shields.io/badge/Cargo-000000?style=for-the-badge&logo=rust&logoColor=white">
  <img alt="RubyGems" src="https://img.shields.io/badge/RubyGems-E9573F?style=for-the-badge&logo=rubygems&logoColor=white">
  <img alt="NuGet" src="https://img.shields.io/badge/NuGet-004880?style=for-the-badge&logo=nuget&logoColor=white">
  <img alt="Maven" src="https://img.shields.io/badge/Maven-C71A36?style=for-the-badge&logo=apachemaven&logoColor=white">
  <img alt="Gradle / Android" src="https://img.shields.io/badge/Gradle_/_Android-02303A?style=for-the-badge&logo=gradle&logoColor=white">
  <img alt="Flutter" src="https://img.shields.io/badge/Flutter-02569B?style=for-the-badge&logo=flutter&logoColor=white">
  <br>
  <img alt="Docker" src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white">
  <img alt="Ubuntu" src="https://img.shields.io/badge/Ubuntu-E95420?style=for-the-badge&logo=ubuntu&logoColor=white">
  <img alt="Debian" src="https://img.shields.io/badge/Debian-A81D33?style=for-the-badge&logo=debian&logoColor=white">
  <img alt="Alpine" src="https://img.shields.io/badge/Alpine-0D597F?style=for-the-badge&logo=alpinelinux&logoColor=white">
</p>

```sh
npx mirror-switcher auto
```

<p align="center">
  <img alt="mirror-switcher testing npm mirrors and switching to the fastest one" src="https://raw.githubusercontent.com/hoseininjast/mirror-switcher/main/docs/demo.svg" width="760">
</p>

<p align="center"><sub>Real results from a connection in Iran, December 2026.</sub></p>

## ✨ What it does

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

## 📦 Install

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

## 🚀 Usage

```text
mirror-switcher status                  show installed tools and their current registry
mirror-switcher test [tool]             probe every mirror and print a ranked table
mirror-switcher use <tool> [mirror]     switch a tool (fastest working mirror if none given)
mirror-switcher use <tool> default      switch back to the official registry
mirror-switcher auto                    run `use` for every detected tool
mirror-switcher reset [tool]            restore the config from before the first change
mirror-switcher list [tool]             list the mirrors in mirrors.json
```

Tools: `npm`, `yarn`, `pnpm`, `nvm` (Node.js downloads for nvm/fnm/n), `pip`, `huggingface`, `composer`, `go`, `cargo`, `gem`, `bundler`, `nuget`, `maven`, `gradle` (Android), `flutter`, `docker`, `apt`, `alpine`. Aliases work too: `golang`, `rust`, `ruby`, `dotnet`, `android`, `dart`, `hf`, `node`, `apk`.

| Option | Meaning |
| --- | --- |
| `-n`, `--dry-run` | Show which files would change and how. Writes nothing, not even backups. |
| `--timeout <ms>` | Probe timeout per mirror (default 5000). |
| `--mirrors <file>` | Use your own mirror list instead of the bundled `mirrors.json`. |
| `--json` | Machine-readable output for `status`, `test` and `list`. |

### 💡 Examples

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

Real output of `mirror-switcher test npm` from a connection in Iran (December 2026):

```text
npm: probing mirrors (timeout 5000 ms)...
#  Mirror            Result            HTTP  Latency  Listed as            URL
-  ----------------  ----------------  ----  -------  -------------------  ------------------------------------------------
1  liara             OK                200   599 ms   verified 2026-12-08  https://package-mirror.liara.ir/repository/npm/
2  chabokan          OK                200   778 ms   verified 2026-12-08  https://mirror2.chabokan.net/npm/
3  npmjs (official)  OK                200   948 ms   verified 2026-12-08  https://registry.npmjs.org/
4  runflare          OK                200   985 ms   verified 2026-12-08  https://mirror-npm.runflare.com/
5  kargadan          OK                200   1083 ms  verified 2026-12-08  https://mirror.kargadan.ir/repository/npm-group/
6  abrha             OK                200   1919 ms  verified 2026-12-08  https://mirror.abrha.net/repository/npm/
7  ito               FAIL: ENOTFOUND   -     -        unverified           https://archive.ito.gov.ir/npm/
8  pardisco          FAIL: ECONNRESET  -     -        unverified           https://mirrors.pardisco.co/npm/
```

_Your results depend on your network: run `test` yourself._

### 🔐 Docker and apt (root)

```text
$ mirror-switcher use docker liara

docker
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

## 🗂 Which files are changed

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
| alpine | `/etc/apk/repositories` | repository URLs |
| go | `go env GOENV` (`~/.config/go/env`, macOS `~/Library/Application Support/go/env`, Windows `%APPDATA%\go\env`) | `GOPROXY=…,direct` |
| cargo | `~/.cargo/config.toml` (or `$CARGO_HOME`) | `[source.crates-io] replace-with` |
| gem | `~/.gemrc` | `:sources:` |
| bundler | `~/.bundle/config` | `BUNDLE_MIRROR__HTTPS://RUBYGEMS__ORG/` |
| nuget | `~/.nuget/NuGet/NuGet.Config` · Windows `%APPDATA%\NuGet\NuGet.Config` | the `nuget.org` source |
| maven | `~/.m2/settings.xml` | a `<mirror>` for `central` |
| gradle | `~/.gradle/init.d/mirror-switcher.gradle` (or `$GRADLE_USER_HOME`) | init script, see below |
| flutter | your shell profile (`~/.bashrc`, `~/.zshrc`, `~/.bash_profile`, fish `conf.d`) | `PUB_HOSTED_URL`, `FLUTTER_STORAGE_BASE_URL` |
| huggingface | your shell profile | `HF_ENDPOINT` |
| nvm | your shell profile | `NVM_NODEJS_ORG_MIRROR`, `FNM_NODE_DIST_MIRROR`, `N_NODE_MIRROR` |

`status` warns you when an environment variable such as `PIP_INDEX_URL` or
`NPM_CONFIG_REGISTRY` overrides the file.

### 📝 Notes per tool

- **Gradle / Android:** Gradle has no global registry setting, so mirror-switcher
  installs an init script that puts the mirror *in front of* the repositories your
  build declares. Your build files are not changed, and the original repositories
  stay as a fallback. It also works with `FAIL_ON_PROJECT_REPOS`. A Gradle mirror
  must serve Google's Maven repository as well as Maven Central; `test gradle`
  checks this by fetching an AndroidX artifact. The Gradle wrapper download
  (`distributionUrl` in `gradle-wrapper.properties`) is per project and is not
  changed.
- **Go:** `GOPROXY` is set to `<mirror>,direct`. If `go` then fails with checksum
  errors because `sum.golang.org` is blocked, use a mirror that proxies the
  checksum database, or run `go env -w GOSUMDB=off` *at your own risk*: it turns
  off a security check.
- **Flutter, Hugging Face, nvm:** these tools only read environment variables, so
  mirror-switcher writes a clearly marked block to your shell profile. Open a new
  terminal afterwards. `reset` removes only that block. On Windows, set the
  variables yourself, for example `setx PUB_HOSTED_URL "https://dart.devneeds.ir"`.
- **Docker:** `use docker` without a name writes the three fastest working
  mirrors, so Docker falls back to the next one if the first is down.
- **Alpine:** useful inside Dockerfiles. Run `mirror-switcher use alpine` as root, or
  print the change with `--dry-run` and copy it into your Dockerfile.

### 💾 Backups and reset

Before every change, the current file is copied to
`~/.mirror-switcher/backups/<tool>/` (set `MIRROR_SWITCHER_HOME` to use another
folder). The first backup for each tool is remembered as the *original*.
`mirror-switcher reset [tool]` restores it. If the file did not exist before,
reset deletes it.

## 🪞 The mirror list

All mirrors live in [`mirrors.json`](mirrors.json), which anyone can edit.
Each entry has the tool, a short name, the URL, the maintainer, a link to the
page that documents it, and `verified` / `lastVerified`.

**About `verified`:** an entry is `"verified": true` only when someone probed it
and it answered on `lastVerified`. The npm, pip, composer, Docker and apt
mirrors were checked from one connection in Iran on 2026-12-08: 39 of 56
answered. Mirrors added later (Go, Cargo, Gradle, Flutter, …) come from provider
docs and community guides and are not verified yet. Mirrors that fail are kept as
`"verified": false` with a note saying what failed, because a mirror that fails
on one ISP can work on another. Results from other cities and ISPs are very
welcome: run `node scripts/verify-mirrors.js` and open an issue or pull request.
See [CONTRIBUTING.md](CONTRIBUTING.md).

Mirrors are run by third parties. A mirror can serve whatever it wants, so only
use providers you trust. npm, yarn and pnpm still check downloaded packages
against the integrity hashes in your lockfile. pip only does that when you
use `--require-hashes`.

## 🤝 Contributing

New mirror, broken mirror, or a fix? See [CONTRIBUTING.md](CONTRIBUTING.md), or
open an issue with the *New mirror* or *Broken mirror* template.

```sh
npm install
npm test
npm run validate:mirrors
```

## 📄 License

[MIT](LICENSE)
