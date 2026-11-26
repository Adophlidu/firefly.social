import { chromium, type FullConfig } from '@playwright/test';

import { FIREFLY_STATE_KEY, fireflyStateValue } from './seedFireflySession';
import { LONG_EVENT_SLUG, PROFILE_WITH_LENS_UID, TAKE_POST_ID, TOKEN_COIN_ID } from './server-mock/fixtures.mjs';
import {
    ALLOW_NO_SERVER_MOCK_ENV,
    ALLOW_TAKES_DISABLED_ENV,
    probeServer,
    PROBE_ENV,
    serverMockProblem,
    takesProblem,
} from './serverProbe';

/**
 * Runs once before the hermetic suite, against whichever server it uses (managed, reused or
 * `FF_E2E_EXTERNAL_SERVER`):
 *
 * 1. Probes the server for the Takes flags and the server mock (see `serverProbe.ts`) and hands the
 *    result to the specs through `process.env`. A server without them fails the run here, before
 *    any test starts, with the command line that starts a correct one; the `FF_E2E_ALLOW_*` opt-outs
 *    turn that into skips of the affected specs.
 * 2. Warms up every route the specs open. On `next dev` a route's first hit compiles it (and its
 *    lazy chunks on first browser load), which took 10-70 s per route on a cold server and pushed
 *    the first test of a file past the 60 s test timeout. Set `FF_E2E_SKIP_WARMUP=1` to skip.
 */

/** Routes the specs open. Signed-in only routes get the session-hint cookie the proxy checks. */
const WARMUP_ROUTES = [
    '/takes',
    '/following/takes',
    '/following/trades',
    '/following/predictions',
    '/zh-Hans/following/trades',
    '/zh-Hant/following/trades',
    '/perpetuals/BTC',
    `/profile/firefly/${PROFILE_WITH_LENS_UID}/takes`,
    `/post/lens/${TAKE_POST_ID}`,
    `/polymarket/event/${LONG_EVENT_SLUG}`,
    `/token/cex/${TOKEN_COIN_ID}`,
    '/posts',
    '/signup',
];

async function warmUp(baseURL: string) {
    const browser = await chromium.launch();
    try {
        const context = await browser.newContext({ baseURL });
        // The state the specs run in: a seeded session plus the hint cookie the proxy reads. The cookie
        // alone (no session) can leave a signed-in-only route bouncing between pages.
        await context.addInitScript(([key, value]) => window.localStorage.setItem(key, value), [
            FIREFLY_STATE_KEY,
            fireflyStateValue(),
        ] as const);
        await context.addCookies([{ name: 'firefly_session_hint', value: '1', url: baseURL, sameSite: 'Lax' }]);
        // Compile only: nothing leaves the dev server.
        const origin = new URL(baseURL).origin;
        await context.route('**/*', (route) =>
            route.request().url().startsWith(origin) ? route.continue() : route.abort(),
        );
        const page = await context.newPage();
        for (const route of WARMUP_ROUTES) {
            const started = Date.now();
            try {
                await page.goto(route, { waitUntil: 'load', timeout: 120_000 });
                // Lazy chunks (the shared modals among them) compile on their first request.
                await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => undefined);
                console.log(`[hermetic warm-up] ${route} ${((Date.now() - started) / 1000).toFixed(1)} s`);
            } catch (error) {
                // A route that does not warm up still gets its first hit in the test, which then reports it.
                console.warn(`[hermetic warm-up] ${route} failed: ${error instanceof Error ? error.message : error}`);
            }
        }
    } finally {
        await browser.close();
    }
}

export default async function globalSetup(config: FullConfig) {
    const baseURL = config.projects[0]?.use.baseURL ?? 'http://localhost:3000';
    const probe = await probeServer(baseURL);
    process.env[PROBE_ENV] = JSON.stringify(probe);
    console.log(`[hermetic probe] ${JSON.stringify(probe)}`);

    const problems = [
        process.env[ALLOW_TAKES_DISABLED_ENV] ? null : takesProblem(probe),
        process.env[ALLOW_NO_SERVER_MOCK_ENV] ? null : serverMockProblem(probe),
    ].filter(Boolean);
    if (problems.length) throw new Error(problems.join('\n\n'));

    if (!process.env.FF_E2E_SKIP_WARMUP) await warmUp(baseURL);
}
