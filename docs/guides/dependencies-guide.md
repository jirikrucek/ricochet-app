# Dependencies Guide

How to carry out the [Dependencies Standard](../standards/dependencies-standard.md), which holds the stack and the dependency rules, and where their enforcement has gaps.

## Licenses

`npm run licenses:check` fails on a package in any tracked `package-lock.json` whose license `checks/licenses.ts` doesn't list as compatible, a package that declares none included. It reads the license each package declares, as the lockfile records it, not the package's files.

**The check fails**:

1. Read the license the package ships, in the exact version the lockfile names.
2. When it is incompatible, or you can't find one, use another package.
3. When it is compatible and the check can't tell from the lockfile, add `name@version` to `REVIEWED` in `checks/licenses.ts` with what you found.
4. When it is a compatible license the list doesn't have yet, add its SPDX id to the list.

## Install scripts

A dependency's install script runs on `npm ci` and `npm install` only when `allowScripts` in `package.json` approves it. `.npmrc` sets `strict-allow-scripts=true`, so an install that finds a script `allowScripts` doesn't cover fails with `ESTRICTALLOWSCRIPTS` before it runs the script.

**Approve a new script**:

1. Read the script's source, as the [Dependencies Standard](../standards/dependencies-standard.md#install-scripts) requires.
2. Run `npm install-scripts ls` to list the packages with scripts and their state.
3. Run `npm install-scripts approve <package>` for a script you trust, or `npm install-scripts deny <package>` for one you don't. Each command edits `allowScripts`.
4. Commit the `package.json` change as the standard says, and run `npm ci` again to prove it passes.

The approval names the exact version (`unrs-resolver@1.12.2`), so a version bump that keeps the script needs a new approval.

**OpenCode's own manifest**: the `opencode-review` job installs `.github/opencode/package.json` in a prefix outside the checkout, so the root `.npmrc` and `allowScripts` don't reach it. `.github/opencode/` has its own `.npmrc` with `strict-allow-scripts=true`, the job copies it with the manifest, and the manifest's `allowScripts` approves `@opencode/cli`'s exact version. Bumping `@opencode/cli` needs a new approval after you read the new version's install script.

**Release age**: every `npm install` and `npm update` in the repository, by hand, by an agent or in CI, takes a release only once it is 7 days old, because `.npmrc` sets `min-release-age=7`. An exact version younger than that fails with `ETARGET`. A global install (`-g`) doesn't read that file, and an npm older than 11.10 ignores the setting without a message ([Known gaps](#known-gaps)). `.github/opencode/.npmrc` sets it too, since npm doesn't read the root `.npmrc` there. `npm ci` installs what the lockfile names, whatever its age, and Dependabot's security updates skip the wait.

To take a younger release on purpose, such as a security fix, pass `--min-release-age-exclude=<package>` to that one install, so its other dependencies still wait. Repeat the flag for the packages released with it, such as `supabase` and `'@supabase/cli-*'`, and check that the lockfile still lists them: npm leaves out an optional dependency that is too young without an error. `npm update` also moves a locked version that is too young back to an older one, which can undo a fresh security fix: pass the same flag to keep it, and check the lockfile diff. `npx` downloads wait too and take only `--min-release-age=0`, which the [backup scripts](backup-guide.md) pass for the Supabase CLI version the lockfile pins, so a backup never waits.

`.github/dependabot.yml` makes the GitHub Actions updates wait 7 days too; the dev container's updates can't ([Known gaps](#known-gaps)). `update-dependencies.yml` also passes `--cooldown 7` to `ncu`, and `--cooldown 0` where it lists the updates it skipped, since `ncu` otherwise takes the wait from `.npmrc`. `update-openspec.yml` takes the newest OpenSpec release that is at least 7 days old, and says in its run summary when none is newer than the installed one. Both fail on an npm older than 11.10.

**npm version**: `strict-allow-scripts` needs npm 11.18 or newer; an older npm ignores it without a message, and its install runs every script. `engines.npm` in `package.json` says `>=11.18.0`, so an older npm prints an `EBADENGINE` warning. Node 24.21 and newer, which CI and the dev container install, ship npm 11.19 or newer. Before you rely on the check in a new environment, run `npm -v`.

**npm pin**: `packageManager` in `package.json` names the npm version the repo is built with, and `corepack enable npm` makes `npm` run it, in the dev container image and in the CI jobs the [Dependencies Standard](../standards/dependencies-standard.md#ci-jobs) names. The value has no `+sha512` hash, so Corepack trusts the registry's signature for that version; a hash would need a new value on every npm bump.

### Known gaps

Each gap is on purpose:

- The repo sets no `engine-strict`: the Claude Code cloud sessions run Node 22 with npm 10, and a failed `npm ci` there ends the session (`.github/claude/implement-prompt.md`). Those sessions install without the check and without the release-age wait, and print an `EBADENGINE` warning for `node` and for `npm`.
- The Vercel build doesn't use the pinned npm: it ignores `packageManager` unless Corepack is switched on there, and the repo doesn't switch it on. It runs the npm its Node ships.
- The Node version of the Vercel build comes from `engines.node` in `package.json` ([Deployment Guide](deployment-guide.md#node-version)), so it is Node 24. `npm ci` there enforces the check only on npm 11.18 or newer, which Node 24.21 and newer ship (see **npm version** above).
- The `opencode-review` job doesn't enable Corepack: it holds a secret and checks out the pull request's head, so it keeps the npm its Node ships.
- The dev container's `updateNpmClis` (`.devcontainer/devcontainer.json`) installs the latest `@openai/codex`, `@opencode/cli`, `@github/copilot` and `t3` at once on every start, with no release-age wait, so the maintainer's CLIs stay current. The week's wait of **Release age** doesn't apply here, though the CLIs run with the developer's logins and a compromised release would reach them at once. `t3` also downloads the program it launches from its GitHub release, and checks it only against the checksums of that same release.
- The dev container's two global installs of those CLIs, in `updateNpmClis` and `.devcontainer/Dockerfile`, pass `--allow-scripts=@opencode/cli`, which approves that package's install script in every version. Nobody reads the script first: the installs take the latest release, so there is no exact version to approve.
- The `cooldown` of the `docker` and `devcontainers` entries in `.github/dependabot.yml` has no effect: Dependabot skips a cooldown when it finds no release date, it reads an image's date from Docker Hub only, while the base image is on `mcr.microsoft.com`, and the docker-in-docker feature's manifest carries none. So their pull requests can propose a release on the day it ships: check its age before you merge one.
