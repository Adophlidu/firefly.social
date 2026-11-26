import path from 'node:path';

import { defineConfig, devices } from '@playwright/test';

/**
 * Hermetic, CI-runnable e2e suite (Tier 1).
 *
 * Spawns a fresh Chromium and fakes login + wallet-connected state by seeding localStorage
 * (see e2e/hermetic/fixtures.ts) + route-stubbing the Firefly backend. No CDP, no real wallet,
 * no OAuth — reproducible in CI. Run: `pnpm test:e2e:ci`.
 *
 * The CDP-attached suite (`playwright.config.ts`, Tier 2) stays for the few flows that genuinely
 * need the real Privy wallet iframe / real OAuth — run those locally or nightly.
 *
 * Note: this suite spawns a browser, so CI must run `npx playwright install chromium` first
 * (the repo's `.npmrc` has `ignore-scripts=true`, so browsers are not auto-downloaded).
 *
 * The server contract. Whatever server the suite runs against needs:
 * - `NEXT_PUBLIC_TRADING_COMMENTS=enabled` and `NEXT_PUBLIC_PERPS_FEATURES=enabled` (the Takes specs);
 * - `NODE_OPTIONS=--import=<repo>/e2e/hermetic/server-mock/register.mjs`, the server-side fetch mock
 *   behind the specs of pages that load their data on the server (profile, Take detail, event, token).
 * The managed server below gets all three. `e2e/hermetic/globalSetup.ts` probes the server before
 * any test and fails the run with the exact command line when one is missing, which matters for a
 * server this config does not start: `FF_E2E_EXTERNAL_SERVER=1` (point at it with `FF_E2E_BASE_URL`
 * if not on :3000), or an already-running :3000 that `reuseExistingServer` picks up locally.
 * `FF_E2E_ALLOW_TAKES_DISABLED=1` / `FF_E2E_ALLOW_NO_SERVER_MOCK=1` skip the affected specs instead.
 * Start a matching server by hand with:
 *   cd apps/web && NEXT_PUBLIC_TRADING_COMMENTS=enabled NEXT_PUBLIC_PERPS_FEATURES=enabled \
 *     NODE_OPTIONS=--import=$PWD/../../e2e/hermetic/server-mock/register.mjs \
 *     RECOVERY_PHRASE_PRIVATE_KEY=local-placeholder ./node_modules/.bin/next dev -p 3180
 */
const useExternalServer = !!process.env.FF_E2E_EXTERNAL_SERVER;
const serverMock = path.resolve(__dirname, 'e2e/hermetic/server-mock/register.mjs');

export default defineConfig({
    testDir: './e2e/hermetic',
    testMatch: '**/*.spec.ts',
    globalSetup: './e2e/hermetic/globalSetup.ts',
    fullyParallel: true,
    workers: process.env.CI ? 2 : undefined,
    timeout: 60_000,
    expect: { timeout: 10_000 },
    reporter: [['list']],
    use: {
        baseURL: process.env.FF_E2E_BASE_URL ?? 'http://localhost:3000',
        screenshot: 'only-on-failure',
        trace: 'retain-on-failure',
        ...devices['Desktop Chrome'],
    },
    webServer: useExternalServer
        ? undefined
        : {
              command: 'pnpm --filter @dimensiondev/firefly-web dev',
              url: 'http://localhost:3000',
              reuseExistingServer: !process.env.CI,
              timeout: 180_000,
              env: {
                  NEXT_PUBLIC_TRADING_COMMENTS: 'enabled',
                  NEXT_PUBLIC_PERPS_FEATURES: 'enabled',
                  NODE_OPTIONS: [process.env.NODE_OPTIONS, `--import=${serverMock}`].filter(Boolean).join(' '),
              },
          },
});
