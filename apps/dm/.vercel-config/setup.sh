#!/bin/bash
set -euo pipefail

# Build workspace packages that export dist/ (not source). Vite will fail
# to resolve @dimensiondev/enums, @dimensiondev/utils, and @dimensiondev/envs
# unless these are compiled first.
pnpm --filter @dimensiondev/enums build
pnpm --filter @dimensiondev/utils build
pnpm --filter @dimensiondev/envs build

# Vite build (lingui:compile runs first inside the package build script)
pnpm --filter @dimensiondev/firefly-dm build
