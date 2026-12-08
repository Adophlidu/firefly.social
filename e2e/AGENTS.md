# e2e/

Two Playwright tiers. Use Tier 1 unless the flow needs the real wallet or real OAuth.

## Tier 1: hermetic (runs in CI)

- `pnpm test:e2e:ci` → `playwright.hermetic.config.ts`, specs in `e2e/hermetic/*.spec.ts`.
- Spawns its own Chromium, seeds a logged-in and wallet-connected state through localStorage (`e2e/hermetic/fixtures.ts`, `seedFireflySession.ts`) and stubs the Firefly backend with route handlers. Deterministic, no secrets.
- Needs `npx playwright install chromium` once (install does not download browsers), `pnpm packages:build`, and the dev-server env files (`.env.local`, `apps/web/.env.local`; not in the repo). Without them the managed dev server never answers and Playwright times out after 180 s. Set `FF_E2E_EXTERNAL_SERVER=1` (and `FF_E2E_BASE_URL` if not :3000) to reuse a dev server you already started instead of the managed one.
- The server under test needs `NEXT_PUBLIC_TRADING_COMMENTS=enabled`, `NEXT_PUBLIC_PERPS_FEATURES=enabled` and `NODE_OPTIONS=--import=<repo>/e2e/hermetic/server-mock/register.mjs` (a fetch mock that serves fixture data to pages that load on the server: profile, post detail, event, token). The managed server gets them; for an external one, `globalSetup.ts` probes the server first and fails the run with the exact start command when one is missing (`FF_E2E_ALLOW_TAKES_DISABLED=1` / `FF_E2E_ALLOW_NO_SERVER_MOCK=1` skip the affected specs instead). It also warms up every route, so cold compiles do not eat the test timeout (`FF_E2E_SKIP_WARMUP=1` to skip).
- New regression tests go here. Import `test` and `expect` from `./fixtures`; follow the existing specs for the stubbing pattern. Assert that the surface under test is there; never `test.skip` because it is missing (gate on a server precondition with `requireTakes` / `requireServerMock` from `./takes` instead).

## Tier 2: CDP-attached (local only)

- `pnpm test:e2e` → `playwright.config.ts`, specs in `e2e/*.spec.ts` (the hermetic directory is excluded).
- `e2e/fixtures.ts` attaches to the user's running Chrome over `PLAYWRIGHT_CDP_ENDPOINT` (default `http://localhost:9222`), opens its own tab, and never calls `browser.close()`, which under CDP would close the user's whole Chrome. Start Chrome with `--remote-debugging-port=9222` first; the user must already be logged in there.
- Only for flows that need the real Privy wallet iframe or a real OAuth round-trip. Never run it in CI, and never automate a wallet signature: pause and ask the user to confirm the popup.

Hotpot has an isolated hermetic suite: `pnpm exec playwright test --config=playwright.hotpot.config.ts` starts apps/campaigns on :3008, seeds a fake session and mocks the host bridge + backend. Specs live in `e2e/hotpot/`; no real X actions or env files are needed.

Feed performance measurements (listeners, idle rAF, video bytes, RSC prefetch) live in `e2e/perf/`: `pnpm perf:measure` against a running apps/web, never in CI; see `e2e/perf/README.md`.

Both tiers above boot and target apps/web on :3000. There is no hermetic setup for apps/wallet, apps/dm or apps/chat yet: verify changes there with their vitest suites and, for UI flows, a Tier 2 walk, and say so in the report.

Relative imports are allowed in this directory; `e2e/**` is excluded from the ESLint `#/` rule.
