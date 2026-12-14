#!/bin/bash
set -euo pipefail

# npm 11 warns on pnpm's resolution-mode key. This repo sets resolutionMode in
# pnpm-workspace.yaml; a build-image or NPM_RC user npmrc still trips every npm call.
if [ -n "${VERCEL:-}" ] && [ -f "${HOME}/.npmrc" ] && grep -q -E '^[[:space:]]*resolution-mode[[:space:]]*=' "${HOME}/.npmrc"; then
    npmrc_filtered="$(mktemp)"
    grep -v -E '^[[:space:]]*resolution-mode[[:space:]]*=' "${HOME}/.npmrc" > "${npmrc_filtered}" || true
    mv "${npmrc_filtered}" "${HOME}/.npmrc"
fi

# Build packages (workers depend on @dimensiondev/enums and @dimensiondev/web3,
# so these must be built before the workers are bundled)
pnpm --filter @dimensiondev/enums build
pnpm --filter @dimensiondev/constants build
pnpm --filter @dimensiondev/types build
pnpm --filter @dimensiondev/md5 build
pnpm --filter @dimensiondev/utils build
pnpm --filter @dimensiondev/envs build
pnpm --filter @dimensiondev/web3 build
pnpm --filter @dimensiondev/iframe-bridge build
pnpm --filter @dimensiondev/native-bridge build
pnpm --filter @dimensiondev/exception-tracker build
pnpm --filter @dimensiondev/auth build
pnpm --filter @dimensiondev/short-link build
pnpm --filter @dimensiondev/hooks build
pnpm --filter @dimensiondev/perps build
pnpm --filter @dimensiondev/polymarket build
pnpm --filter @dimensiondev/renaiss build
pnpm --filter @dimensiondev/singleton-modal build

# Build workers (depends on the packages built above)
pnpm --filter "@dimensiondev/workers-*" build

# Generate worker type declarations (required for TypeScript resolution in apps/web)
# workers-shared is compiled before other packages. this is a hack before we introduce proper TypeScript composite options.
pnpm --filter @dimensiondev/workers-shared types
pnpm --filter "@dimensiondev/workers-*" --filter "!@dimensiondev/workers-shared" types

# Compile i18n (messages.ts is generated, not committed)
pnpm --filter @dimensiondev/firefly-wallet lingui:compile

# Build metadata (git commit, versions, etc.)
pnpm --filter @dimensiondev/firefly-wallet build:logs

# Vite / TanStack Start build
pnpm --filter @dimensiondev/firefly-wallet build
