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

**npm version**: `strict-allow-scripts` needs npm 11.18 or newer; an older npm ignores it without a message, and its install runs every script. `engines.npm` in `package.json` says `>=11.18.0`, so an older npm prints an `EBADENGINE` warning. Node 24.21 and newer, which CI and the dev container install, ship npm 11.19 or newer. Before you rely on the check in a new environment, run `npm -v`.

**npm pin**: `packageManager` in `package.json` names the npm version the repo is built with, and `corepack enable npm` makes `npm` run it, in the dev container image and in the CI jobs the [Dependencies Standard](../standards/dependencies-standard.md#ci-jobs) names. The value has no `+sha512` hash, so Corepack trusts the registry's signature for that version; a hash would need a new value on every npm bump.

### Known gaps

Each gap is on purpose:

- The repo sets no `engine-strict`: the Claude Code cloud sessions run Node 22 with npm 10, and a failed `npm ci` there ends the session (`.github/claude/implement-prompt.md`). Those sessions install without the check, and print an `EBADENGINE` warning for `node` and for `npm`.
- The Vercel build doesn't use the pinned npm: it ignores `packageManager` unless Corepack is switched on there, and the repo doesn't switch it on. It runs the npm its Node ships.
- The Node version of the Vercel build comes from `engines.node` in `package.json` ([Deployment Guide](deployment-guide.md#node-version)), so it is Node 24. `npm ci` there enforces the check only on npm 11.18 or newer, which Node 24.21 and newer ship (see **npm version** above).
- The `opencode-review` job doesn't enable Corepack: it holds a secret and checks out the pull request's head, so it keeps the npm its Node ships.
