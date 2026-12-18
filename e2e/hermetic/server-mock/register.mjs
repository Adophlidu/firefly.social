/**
 * Hermetic server mock: answers the handful of backend reads the Next dev server makes for the
 * fixtures in `./fixtures.mjs` (Firefly profile, Take detail, long-slug Polymarket event), so specs
 * for server-rendered pages do not need real backend data. Browser route stubs cannot reach these
 * requests: they run in the Node process.
 *
 * Load it into the dev server with `NODE_OPTIONS=--import=<absolute path to this file>`;
 * `playwright.hermetic.config.ts` does that for the managed server. It wraps `globalThis.fetch`
 * before Next patches it, answers only requests that name a fixture id, and passes everything else
 * through, so the server behaves normally otherwise. No product code knows about it.
 */

import {
    lensThreadServerMock,
    nitterProfileResponse,
    nitterTweetStatusResponse,
    polymarketEventResponse,
    postStateResponse,
    PREDICTION_TAKE_POST_ID,
    predictionTakePost,
    profileInfoResponse,
    TAKE_POST_ID,
    takePost,
    tokenSearchResponse,
    walletStatusResponse,
} from './fixtures.mjs';

const FIREFLY_API = /^https:\/\/api(-dev)?\.firefly\.land$/;
const FIREFLY_WORKER = 'https://firefly.r2d2.to';
const NITTER_API = 'https://nitter.r2d2.to';
const LENS_API = 'https://api.lens.xyz';

const originalFetch = globalThis.fetch;

function requestUrl(input) {
    if (typeof input === 'string') return new URL(input);
    if (input instanceof URL) return input;
    return new URL(input.url);
}

async function requestBody(input, init) {
    if (typeof init?.body === 'string') return init.body;
    if (input instanceof Request) return input.clone().text();
    return '';
}

async function resolveMock(input, init) {
    let url;
    try {
        url = requestUrl(input);
    } catch {
        return null;
    }

    if (FIREFLY_API.test(url.origin)) {
        if (url.pathname === '/v2/wallet/profileinfo') {
            return profileInfoResponse(
                url.searchParams.get('uid'),
                url.searchParams.get('twitterHandle'),
                url.searchParams.get('walletAddress'),
                url.searchParams.get('lensHandle'),
            );
        }
        if (url.pathname === '/v2/wallet/status') {
            const body = await requestBody(input, init);
            try {
                return walletStatusResponse(JSON.parse(body).addresses);
            } catch {
                return null;
            }
        }
        if (url.pathname === '/v1/polymarket/event/detail')
            return polymarketEventResponse(url.searchParams.get('slug'));
        if (url.pathname === '/v1/logreport/getpoststate') return postStateResponse(url.searchParams.get('post_id'));
        return null;
    }

    if (url.origin === FIREFLY_WORKER && url.pathname === '/token/search') {
        return tokenSearchResponse(url.searchParams.get('coingecko_id'));
    }

    if (url.origin === NITTER_API) {
        const profileMatch = url.pathname.match(/^\/api\/([^/]+)\/profile$/);
        if (profileMatch) return nitterProfileResponse(profileMatch[1], url.searchParams.has('_'));
        const match = url.pathname.match(/^\/api\/[^/]+\/status\/(\d+)$/);
        if (match) return nitterTweetStatusResponse(match[1]);
        return null;
    }

    if (url.origin === LENS_API && url.pathname === '/graphql') {
        const body = await requestBody(input, init);
        const threadMock = lensThreadServerMock(body);
        if (threadMock) return threadMock;
        const fixture = body.includes(TAKE_POST_ID)
            ? takePost()
            : body.includes(PREDICTION_TAKE_POST_ID)
              ? predictionTakePost()
              : null;
        if (!fixture) return null;
        const { operationName } = JSON.parse(body);
        if (operationName === 'FireflyLensPost') return { data: { value: fixture } };
        if (operationName === 'FireflyLensPostReferences') {
            return { data: { postReferences: { items: [], pageInfo: { next: null, prev: null } } } };
        }
    }
    return null;
}

globalThis.fetch = async function hermeticServerFetch(input, init) {
    const mocked = await resolveMock(input, init);
    if (mocked) return Response.json(mocked);
    return originalFetch(input, init);
};
