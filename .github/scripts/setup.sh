#!/bin/bash

# Fail on the first error: without this a broken package build was masked by
# whichever command happened to run last.
set -euo pipefail

# pnpm itself comes from pnpm/action-setup (version from packageManager).
# --frozen-lockfile keeps resolutionMode: time-based from rewriting the
# lockfile in CI; an out-of-date lockfile fails here instead of being
# silently re-resolved.
pnpm install --frozen-lockfile

# Build packages and workers through turbo rather than one pnpm --filter at a
# time. turbo orders them by the `build` -> `^build` dependency in turbo.json,
# and, more importantly, records every output in .turbo/cache. `pnpm run test`
# (turbo test, which depends on ^build) then reuses those builds instead of
# rebuilding every package from scratch a second time, and the CI workflow
# restores .turbo/cache from a previous run so unchanged packages skip the
# build entirely.
pnpm exec turbo run build --filter='./packages/*' --filter='./workers/*' --output-logs=new-only

# Generate worker type declarations (required for TypeScript resolution in apps/web)
# workers-shared is compiled before other packages. this is a hack before we introduce proper TypeScript composite options.
pnpm --filter @dimensiondev/workers-shared types
pnpm --filter "@dimensiondev/workers-*" --filter "!@dimensiondev/workers-shared" types

pnpm --filter @dimensiondev/firefly-ui lingui:compile
pnpm --filter @dimensiondev/firefly-web lingui:compile
pnpm --filter @dimensiondev/firefly-wallet lingui:compile
pnpm --filter @dimensiondev/firefly-chat lingui:compile
pnpm --filter @dimensiondev/firefly-dm lingui:compile
pnpm --filter @dimensiondev/firefly-hotpot lingui:compile

# apps/about imports its Panda CSS codegen output (gitignored) from src/styled-system.
pnpm --filter @dimensiondev/firefly-about codegen
