#!/bin/bash
set -euo pipefail

# npm 11 warns on pnpm's resolution-mode key. This repo sets resolutionMode in
# pnpm-workspace.yaml; a build-image or NPM_RC user npmrc still trips every npm call.
if [ -n "${VERCEL:-}" ] && [ -f "${HOME}/.npmrc" ] && grep -q -E '^[[:space:]]*resolution-mode[[:space:]]*=' "${HOME}/.npmrc"; then
    npmrc_filtered="$(mktemp)"
    grep -v -E '^[[:space:]]*resolution-mode[[:space:]]*=' "${HOME}/.npmrc" > "${npmrc_filtered}" || true
    mv "${npmrc_filtered}" "${HOME}/.npmrc"
fi

# Workspace packages that export dist/ must be built before Next resolves them.
# @dimensiondev/campaign and @dimensiondev/icons ship source and need no build step.
pnpm --filter @dimensiondev/enums build
pnpm --filter @dimensiondev/constants build
pnpm --filter @dimensiondev/utils build
pnpm --filter @dimensiondev/envs build
pnpm --filter @dimensiondev/hooks build
pnpm --filter @dimensiondev/native-bridge build
pnpm --filter @dimensiondev/iframe-bridge build
pnpm --filter @dimensiondev/exception-tracker build
pnpm --filter @dimensiondev/auth build

pnpm --filter @dimensiondev/firefly-campaigns build
