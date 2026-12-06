# Dependencies Guide

## Install scripts

A dependency's install script runs on `npm ci` and `npm install` only when `allowScripts` in `package.json` approves it. `.npmrc` sets `strict-allow-scripts=true`, so an install that finds a script `allowScripts` doesn't cover fails with `ESTRICTALLOWSCRIPTS` before it runs the script.

**Approve a new script**:

1. Read the script's source in the exact version that needs it.
2. Run `npm install-scripts ls` to list the packages with scripts and their state.
3. Run `npm install-scripts approve <package>` for a script you trust, or `npm install-scripts deny <package>` for one you don't. Each command edits `allowScripts`.
4. Commit the `package.json` change with the dependency that brought the script, and run `npm ci` again to prove it passes.

The approval names the exact version (`unrs-resolver@1.12.2`), so a version bump that keeps the script needs a new approval.

**npm version**: `strict-allow-scripts` needs npm 11.18 or newer; an older npm ignores it without a message, and its install runs every script. `engines.npm` in `package.json` says `>=11.18.0`, so an older npm prints an `EBADENGINE` warning. Node 24.21 and newer, which CI and the dev container install, ship npm 11.19 or newer. Before you rely on the check in a new environment, run `npm -v`.

Known gaps, each on purpose:

- The repo sets no `engine-strict`: the Claude Code cloud sessions run Node 22 with npm 10, and a failed `npm ci` there ends the session (`.github/claude/implement-prompt.md`). Those sessions install without the check.
- `packageManager` in `package.json` names the npm version the repo is built with, and `corepack enable npm` makes `npm` run it: in the dev container image and in the jobs that install the repo's dependencies. A new job that installs them does the same. The `opencode-review` job doesn't: it holds a secret and checks out the pull request's head, so it keeps the npm its Node ships. `actions/setup-node` reads the field only to turn on npm caching, so every step that must not cache sets `package-manager-cache: false`, and a new step does the same.
- The Node version of the Vercel build is a project setting, not a file in the repo. `npm ci` there enforces the check only on npm 11.18 or newer (Node 24); confirm the setting when you change it.
