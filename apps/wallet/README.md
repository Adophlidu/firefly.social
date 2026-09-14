# Firefly Wallet

The wallet, prediction-market betting and perps trading app of Firefly, embedded in the web app through an iframe and also served on its own.

## Stack

- TanStack Start (`@tanstack/react-start`) on Vite 7 with nitro; file routes in `src/routes/`, `src/routeTree.gen.ts` is generated
- Tailwind CSS with shadcn/ui primitives in `src/components/ui/` and shared components from `@dimensiondev/ui`
- jotai + TanStack Query for state; wagmi/viem (EVM), `@solana/kit` (Solana), Privy embedded wallets
- Lingui for i18n (`src/locales/`), Vitest for tests (`test/`)

## Getting started

From the repo root, after the setup in the root `README.md`:

```bash
pnpm --filter @dimensiondev/firefly-wallet dev     # http://localhost:3001
pnpm --filter @dimensiondev/firefly-wallet test
pnpm --filter @dimensiondev/firefly-wallet typecheck
pnpm --filter @dimensiondev/firefly-wallet lint
pnpm --filter @dimensiondev/firefly-wallet build   # vite build; `start` previews it
```

Conventions and the directory map are in `apps/wallet/AGENTS.md`; the product model is in `docs/domain.md`.
