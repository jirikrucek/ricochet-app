# Pinned to the digest of the tag's multi-platform index, which covers amd64 and arm64, so every build
# of a commit starts from the same image. Dependabot updates the digest (.github/dependabot.yml).
FROM mcr.microsoft.com/devcontainers/base:resolute@sha256:e15941f70f26542ef9b0ef4bb64f88b8ecdfe8c3372e730ab6e405792805e742

# GitHub CLI, Claude Code and Node.js come from their vendors' apt repositories, not dev container
# features, so the container can upgrade the CLIs with apt on every start (see postStartCommand in
# devcontainer.json). Claude Code uses the `latest` channel, which serves every release as soon as
# it ships. Node.js uses NodeSource's 24.x line, the major version CI uses (node-version in
# .github/workflows); a pin makes apt prefer it over Ubuntu's own nodejs package. The signing keys
# are downloaded over HTTPS and not pinned to a fingerprint, so a key rotation needs no change here.
#   GitHub CLI: https://github.com/cli/cli/blob/trunk/docs/install_linux.md
#   Claude Code: https://code.claude.com/docs/en/setup#install-with-linux-package-managers
#   Node.js: https://github.com/nodesource/distributions
# The same RUN installs what GitHub Copilot's Linux sandbox needs for network access: bubblewrap,
# slirp4netns (the sandbox's private network), util-linux (unshare, nsenter), iproute2 (ip) and
# iptables (iptables, ip6tables and their -restore variants). The rest of its requirements come
# from the container runtime, not packages: /dev/net/tun, the nf_conntrack kernel module and
# unprivileged user and network namespaces. The docker-in-docker feature runs the container
# privileged, which provides them. Codex's Linux sandbox uses bubblewrap too,
# and `npm run test:e2e` uses util-linux (unshare, setpriv), iproute2 and those namespaces
# (tests/support/ownNetwork.ts).
#   https://docs.github.com/en/copilot/concepts/about-cloud-and-local-sandboxes
RUN set -eux; \
    apt-get update; \
    apt-get install -y --no-install-recommends ca-certificates curl; \
    install -d -m 0755 /etc/apt/keyrings; \
    curl --proto '=https' --tlsv1.2 -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg \
        -o /etc/apt/keyrings/githubcli-archive-keyring.gpg; \
    curl --proto '=https' --tlsv1.2 -fsSL https://downloads.claude.ai/keys/claude-code.asc \
        -o /etc/apt/keyrings/claude-code.asc; \
    curl --proto '=https' --tlsv1.2 -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key \
        -o /etc/apt/keyrings/nodesource.asc; \
    chmod go+r /etc/apt/keyrings/githubcli-archive-keyring.gpg /etc/apt/keyrings/claude-code.asc \
        /etc/apt/keyrings/nodesource.asc; \
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" \
        > /etc/apt/sources.list.d/github-cli.list; \
    echo "deb [signed-by=/etc/apt/keyrings/claude-code.asc] https://downloads.claude.ai/claude-code/apt/latest latest main" \
        > /etc/apt/sources.list.d/claude-code.list; \
    echo "deb [signed-by=/etc/apt/keyrings/nodesource.asc] https://deb.nodesource.com/node_24.x nodistro main" \
        > /etc/apt/sources.list.d/nodesource.list; \
    printf 'Package: nodejs\nPin: origin deb.nodesource.com\nPin-Priority: 600\n' \
        > /etc/apt/preferences.d/nodesource; \
    apt-get update; \
    apt-get install -y --no-install-recommends gh claude-code nodejs \
        bubblewrap slirp4netns util-linux iproute2 iptables; \
    gh --version; \
    claude --version; \
    node --version; \
    rm -rf /var/lib/apt/lists/*

# Codex CLI, OpenCode CLI, GitHub Copilot CLI and T3 Code have no apt repository, so they come from
# npm: `@openai/codex`, `@opencode/cli` (OpenCode's 2.x package line), `@github/copilot` and `t3`.
# npm's global prefix is a folder the vscode user owns, so their own update commands and
# postStartCommand upgrade them without sudo. The
# folder is outside the home volume, which Docker fills from the image only once, so a rebuilt
# image's versions still reach an existing container. Their logins live in ~/.codex,
# ~/.local/share/opencode and ~/.copilot, inside the home volume. `t3` is only a launcher: a
# run downloads the T3 Code release of the launcher's own version into ~/.t3 when it isn't there
# yet. So it doesn't run here, where the download would land in the image's home folder, but in
# postStartCommand.
# --allow-scripts approves OpenCode's install script, which puts its program in place
# (docs/guides/dependencies-guide.md). Without the approval, the npm 11 that runs here still runs
# the script, but the npm 12 that postStartCommand runs skips it, which leaves an `opencode` that
# only prints an error.
#   Codex: https://github.com/openai/codex
#   OpenCode: https://opencode.ai/docs
#   GitHub Copilot CLI: https://docs.github.com/en/copilot/how-tos/set-up/install-copilot-cli
#   T3 Code: https://github.com/pingdotgg/t3code
ENV NPM_CONFIG_PREFIX=/usr/local/share/npm-global
ENV PATH=/usr/local/share/npm-global/bin:$PATH
RUN install -d -o vscode -g vscode "$NPM_CONFIG_PREFIX"
USER vscode
RUN set -eux; \
    npm install -g --no-fund --no-audit --loglevel=error --allow-scripts=@opencode/cli \
        @openai/codex@latest @opencode/cli@latest @github/copilot@latest t3@latest; \
    npm cache clean --force; \
    codex --version; \
    opencode --version; \
    copilot --version
USER root

# Corepack runs the npm that `packageManager` names inside a project (docs/guides/dependencies-guide.md).
# It comes after the global installs above, which run outside a project, where its shim would pick
# a different npm than the one Node.js ships.
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable npm
