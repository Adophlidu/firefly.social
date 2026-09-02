#!/bin/bash
set -euo pipefail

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
