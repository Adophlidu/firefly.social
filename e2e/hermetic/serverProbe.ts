import path from 'node:path';

import { PROBE_DISPLAY_NAME, PROBE_UID_PREFIX } from './server-mock/fixtures.mjs';

/**
 * What the hermetic suite needs from the server under test, found out once per run by
 * `globalSetup.ts` and read by the specs through `takes.ts`.
 *
 * The signals are plain HTTP reads that do not depend on any Takes UI rendering: a route gated by
 * a flag calls `notFound()` when the flag is off. Next streams these pages, so the response is a
 * "soft" 404: HTTP 200 whose HTML carries the not-found error digest `NEXT_HTTP_ERROR_FALLBACK;404`
 * (a hard 404 status is accepted too). The digest comes from Next itself, so a renamed component or
 * a broken Takes list cannot fake it either way.
 */
export interface ServerProbe {
    baseURL: string;
    /** `NEXT_PUBLIC_TRADING_COMMENTS`: `/takes` renders instead of 404ing. */
    takes: boolean;
    /** `FEATURE_FLAGS.perpetuals`: `/perpetuals/BTC` renders instead of 404ing. */
    perps: boolean;
    /** `server-mock/register.mjs` is loaded: the fixture Firefly profile renders. */
    serverMock: boolean;
}

export const PROBE_ENV = 'FF_E2E_SERVER_PROBE';
/** Skip, instead of fail, the specs that need Takes when the server has them off. */
export const ALLOW_TAKES_DISABLED_ENV = 'FF_E2E_ALLOW_TAKES_DISABLED';
/** Skip, instead of fail, the specs that need the server mock when it is not loaded. */
export const ALLOW_NO_SERVER_MOCK_ENV = 'FF_E2E_ALLOW_NO_SERVER_MOCK';

const NOT_FOUND_DIGEST = 'NEXT_HTTP_ERROR_FALLBACK;404';
/** A route's first hit on `next dev` compiles it; the cold compiles seen locally took 10-70 s. */
const FIRST_HIT_TIMEOUT = 240_000;

export const SERVER_MOCK_PATH = path.resolve(__dirname, 'server-mock/register.mjs');

/** The command that starts a dev server the whole hermetic suite can run against. */
export function serverCommand(baseURL: string) {
    const port = new URL(baseURL).port || '3000';
    return [
        'cd apps/web &&',
        'NEXT_PUBLIC_TRADING_COMMENTS=enabled',
        'NEXT_PUBLIC_PERPS_FEATURES=enabled',
        `NODE_OPTIONS=--import=${SERVER_MOCK_PATH}`,
        'RECOVERY_PHRASE_PRIVATE_KEY=local-placeholder',
        `./node_modules/.bin/next dev -p ${port}`,
    ].join(' ');
}

async function readPage(baseURL: string, pathname: string) {
    const url = new URL(pathname, baseURL);
    let response: Response;
    try {
        response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(FIRST_HIT_TIMEOUT) });
    } catch (error) {
        throw new Error(
            `The hermetic suite cannot reach ${url} (${error instanceof Error ? error.message : error}). ` +
                `Start a server with:\n  ${serverCommand(baseURL)}`,
        );
    }
    const body = await response.text();
    if (response.status >= 500) {
        throw new Error(
            `${url} answered ${response.status}: the server under test is broken (missing env files?). ` +
                `First 300 characters:\n${body.slice(0, 300)}`,
        );
    }
    return { status: response.status, body };
}

async function renders(baseURL: string, pathname: string) {
    const { status, body } = await readPage(baseURL, pathname);
    return status !== 404 && !body.includes(NOT_FOUND_DIGEST);
}

export async function probeServer(baseURL: string): Promise<ServerProbe> {
    // One at a time: on a cold `next dev` each first hit compiles, and parallel compiles only slow each other.
    const takes = await renders(baseURL, '/takes');
    const perps = await renders(baseURL, '/perpetuals/BTC');
    // A uid no earlier run asked for: the page caches profiles, also across dev-server restarts.
    const profile = await readPage(baseURL, `/profile/firefly/${PROBE_UID_PREFIX}${Date.now()}`);
    // Such a uid exists only in the mock; the mock's display name proves the page used it.
    const serverMock = profile.body.includes(PROBE_DISPLAY_NAME) && !profile.body.includes(NOT_FOUND_DIGEST);
    return { baseURL, takes, perps, serverMock };
}

/** Why the probed server cannot run the Takes specs, or null when it can. */
export function takesProblem(probe: ServerProbe) {
    const missing = [
        probe.takes ? null : 'NEXT_PUBLIC_TRADING_COMMENTS=enabled (GET /takes is a 404)',
        probe.perps ? null : 'NEXT_PUBLIC_PERPS_FEATURES=enabled (GET /perpetuals/BTC is a 404)',
    ].filter(Boolean);
    if (!missing.length) return null;
    return (
        `The server under test (${probe.baseURL}) has Takes off; it needs ${missing.join(' and ')}.\n` +
        `Restart it with:\n  ${serverCommand(probe.baseURL)}\n` +
        `or set ${ALLOW_TAKES_DISABLED_ENV}=1 to skip the Takes specs instead.`
    );
}

/** Why the probed server cannot run the specs that need the server mock, or null when it can. */
export function serverMockProblem(probe: ServerProbe) {
    if (probe.serverMock) return null;
    return (
        `The server under test (${probe.baseURL}) does not load the hermetic server mock, so pages that ` +
        `fetch on the server (Firefly profile, Take detail, Polymarket event, token page) cannot be stubbed.\n` +
        `Restart it with:\n  ${serverCommand(probe.baseURL)}\n` +
        `or set ${ALLOW_NO_SERVER_MOCK_ENV}=1 to skip those specs instead.`
    );
}
