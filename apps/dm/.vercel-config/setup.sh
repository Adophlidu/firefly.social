#!/bin/bash
set -euo pipefail

# npm 11 warns on pnpm's resolution-mode key. This repo sets resolutionMode in
# pnpm-workspace.yaml; a build-image or NPM_RC user npmrc still trips every npm call.
if [ -n "${VERCEL:-}" ] && [ -f "${HOME}/.npmrc" ] && grep -q -E '^[[:space:]]*resolution-mode[[:space:]]*=' "${HOME}/.npmrc"; then
    npmrc_filtered="$(mktemp)"
    grep -v -E '^[[:space:]]*resolution-mode[[:space:]]*=' "${HOME}/.npmrc" > "${npmrc_filtered}" || true
    mv "${npmrc_filtered}" "${HOME}/.npmrc"
fi

# Build workspace packages that export dist/ (not source). Vite will fail
# to resolve @dimensiondev/enums, @dimensiondev/utils, and @dimensiondev/envs
# unless these are compiled first.
pnpm --filter @dimensiondev/enums build
pnpm --filter @dimensiondev/utils build
pnpm --filter @dimensiondev/envs build
pnpm --filter @dimensiondev/constants build
pnpm --filter @dimensiondev/hooks build
pnpm --filter @dimensiondev/native-bridge build
pnpm --filter @dimensiondev/auth build
pnpm --filter @dimensiondev/iframe-bridge build

# Vite build (lingui:compile runs first inside the package build script)
pnpm --filter @dimensiondev/firefly-dm build
