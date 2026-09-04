#!/bin/bash

npm i -g pnpm@11.6.0

pnpm install

# Build packages (workers depend on @dimensiondev/enums and @dimensiondev/web3,
# so these must be built before the workers are bundled)
pnpm --filter @dimensiondev/enums build
pnpm --filter @dimensiondev/constants build
pnpm --filter @dimensiondev/types build
pnpm --filter @dimensiondev/md5 build
pnpm --filter @dimensiondev/utils build
pnpm --filter @dimensiondev/miniapps build
pnpm --filter @dimensiondev/envs build
pnpm --filter @dimensiondev/web3 build
pnpm --filter @dimensiondev/iframe-bridge build
pnpm --filter @dimensiondev/native-bridge build
pnpm --filter @dimensiondev/exception-tracker build
pnpm --filter @dimensiondev/auth build
pnpm --filter @dimensiondev/short-link build

# Build workers (depends on the packages built above)
pnpm --filter "@dimensiondev/workers-*" build

# Generate worker type declarations (required for TypeScript resolution in apps/web)
# workers-shared is compiled before other packages. this is a hack before we introduce proper TypeScript composite options.
pnpm --filter @dimensiondev/workers-shared types
pnpm --filter "@dimensiondev/workers-*" --filter "!@dimensiondev/workers-shared" types

pnpm --filter @dimensiondev/firefly-ui lingui:compile
pnpm --filter @dimensiondev/firefly-web lingui:compile
pnpm --filter @dimensiondev/firefly-wallet lingui:compile
pnpm --filter @dimensiondev/firefly-chat lingui:compile
pnpm --filter @dimensiondev/firefly-dm lingui:compile
