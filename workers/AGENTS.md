# workers/

Cloudflare Workers behind firefly.social: 20 deployable workers (bsky, farcaster, lens, x, ens, link-preview, oembed, og, frame, gif, proxy-image, s3, sizeof, snap, snapshot, tco, token, ui, unifi-badge-level, iframe-blocker) plus two libraries, `shared` (`@dimensiondev/workers-shared`: constants, helpers, middlewares, schemas, types) and `client`. The root `AGENTS.md` rules apply; there is no React or Next.js here.

- Every worker is a Hono app served under `firefly.r2d2.to/<name>*`; apps call them through `@dimensiondev/workers-client`, one typed Hono RPC client per worker (type-only import of each worker's `AppType`, so no worker runtime is bundled). Adding an endpoint means updating the worker, its exported `AppType`, and the client if a new worker appears.
- Each deployable worker has a `wrangler.jsonc` (name, `main: ./src/index.ts`, KV/R2 bindings) and the scripts `dev`, `build`, `deploy`, `typecheck` (wrangler + TypeScript 7). `#/*` maps to `./src/*`.
- One worker: `pnpm --filter @dimensiondev/workers-<name> dev`. All: `pnpm workers:typecheck`, `pnpm workers:build`. Workers have no lint script, so `pnpm lint` skips them; `pnpm lint:ci` (what CI runs) covers `workers/**/*.ts` through its own block in `eslint.config.mjs`.
- Workers import built packages (`@dimensiondev/enums`, `web3`, ...). If an import does not resolve, run `pnpm packages:build`; CI builds every package through turbo in `.github/scripts/setup.sh`, so nothing needs registering there.
- Shared code goes in `workers/shared`, imported as `@dimensiondev/workers-shared`; don't copy helpers between workers.
- Deployment: `deploy-workers.yml` deploys every worker with a `deploy` script on push to `main` when `workers/**` changes, or a single worker via manual dispatch. `wrangler deploy` from a local machine is a production deploy; never run it unless the user asks.
- Bindings and secrets live in Cloudflare (`wrangler secret`), never in the repo.
